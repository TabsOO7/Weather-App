const OPENWEATHER_BASE_URL = 'https://api.openweathermap.org';
const REQUEST_TIMEOUT_MS = 8_000;

function sendJson(response, statusCode, body, cacheControl = 'no-store') {
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', cacheControl);
  return response.status(statusCode).json(body);
}

function getQuery(req) {
  if (req.query && typeof req.query === 'object') return req.query;
  const url = new URL(req.url ?? '/', 'http://localhost');
  return Object.fromEntries(url.searchParams.entries());
}

function locationLocalDate(unixSeconds, timezoneOffset) {
  const date = new Date((unixSeconds + timezoneOffset) * 1_000);
  return [date.getUTCFullYear(), String(date.getUTCMonth() + 1).padStart(2, '0'), String(date.getUTCDate()).padStart(2, '0')].join('-');
}

function countryName(code) {
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

async function fetchJson(url, apiKey) {
  const requestUrl = new URL(url);
  requestUrl.searchParams.set('appid', apiKey);
  const response = await fetch(requestUrl, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  if (!response.ok) return { ok: false, status: response.status };
  return { ok: true, data: await response.json() };
}

function providerFailure(results) {
  const statuses = results.filter((result) => !result.ok).map((result) => result.status);
  if (statuses.includes(401)) {
    return {
      status: 502,
      body: { error: 'WEATHER_PROVIDER_AUTH_FAILED', message: 'The weather provider rejected its API credentials.' },
    };
  }
  if (statuses.includes(429)) {
    return {
      status: 503,
      body: { error: 'WEATHER_PROVIDER_RATE_LIMITED', message: 'The weather provider is receiving too many requests. Please try again shortly.' },
    };
  }
  return {
    status: 503,
    body: { error: 'WEATHER_PROVIDER_UNAVAILABLE', message: 'Weather data is temporarily unavailable.' },
  };
}

function readLocation(req) {
  const query = getQuery(req);
  const requestedState = typeof query.state === 'string' ? query.state.trim() : '';
  if (requestedState.length > 80 || /[\u0000-\u001f]/.test(requestedState)) return null;
  const hasCoordinates = query.lat !== undefined || query.lon !== undefined;
  if (hasCoordinates) {
    const latitude = Number(query.lat);
    const longitude = Number(query.lon);
    const city = typeof query.name === 'string' ? query.name.trim() : '';
    const rawCountry = typeof query.country === 'string' ? query.country.trim().toUpperCase() : '';
    const state = typeof query.state === 'string' ? query.state.trim() : '';
    if (!city || city.length > 80 || !Number.isFinite(latitude) || latitude < -90 || latitude > 90
      || !Number.isFinite(longitude) || longitude < -180 || longitude > 180
      || !/^[A-Z]{2}$/.test(rawCountry)) return null;
    return { city, country: rawCountry, state, latitude, longitude };
  }

  const requestedCity = typeof query.city === 'string' ? query.city.trim() : '';
  const city = requestedCity || 'Ndola';
  const rawCountry = typeof query.country === 'string' ? query.country.trim().toUpperCase() : '';
  const country = rawCountry || (requestedCity ? '' : 'ZM');

  if (!city || city.length > 80 || /[\u0000-\u001f]/.test(city)) return null;
  if (country && !/^[A-Z]{2}$/.test(country)) return null;
  return requestedState ? { city, country, state: requestedState } : { city, country };
}

export default async function weatherHandler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendJson(res, 405, { error: 'METHOD_NOT_ALLOWED', message: 'Use a GET request.' });
  }

  const location = readLocation(req);
  if (!location) return sendJson(res, 400, { error: 'INVALID_LOCATION', message: 'Enter a valid city and optional two-letter country code.' });

  const apiKey = process.env.OPENWEATHER_API_KEY;
  if (!apiKey) return sendJson(res, 503, { error: 'WEATHER_SERVICE_NOT_CONFIGURED', message: 'Weather service is not configured.' });

  try {
    let match = location.latitude === undefined ? null : {
      name: location.city,
      country: location.country,
      state: location.state || undefined,
      lat: location.latitude,
      lon: location.longitude,
    };

    if (!match) {
      const geocodingUrl = new URL('/geo/1.0/direct', OPENWEATHER_BASE_URL);
      const queryParts = [location.city, location.state, location.country].filter(Boolean);
      geocodingUrl.searchParams.set('q', queryParts.join(','));
      geocodingUrl.searchParams.set('limit', '5');
      const geocoding = await fetchJson(geocodingUrl, apiKey);
      if (!geocoding.ok) {
        if (geocoding.status === 404) return sendJson(res, 404, { error: 'CITY_NOT_FOUND', message: 'No matching city was found.' });
        const failure = providerFailure([geocoding]);
        return sendJson(res, failure.status, failure.body);
      }

      let matches = Array.isArray(geocoding.data)
        ? geocoding.data.filter((entry) => Number.isFinite(entry.lat) && Number.isFinite(entry.lon) && entry.name && entry.country)
        : [];
      if (location.state) {
        const requestedState = location.state.toLocaleLowerCase();
        matches = matches.filter((entry) => entry.state?.toLocaleLowerCase() === requestedState);
      }
      if (!matches.length) return sendJson(res, 404, { error: 'CITY_NOT_FOUND', message: 'No matching city was found.' });
      if (!location.state && matches.length > 1) {
        const normalizedCity = location.city.toLocaleLowerCase().replace(/\s+/g, ' ');
        const exactMatches = matches.filter((entry) => entry.name.toLocaleLowerCase().replace(/\s+/g, ' ') === normalizedCity);
        if (exactMatches.length === 1) matches = exactMatches;
        else if (exactMatches.length > 1) matches = exactMatches;
      }
      if (matches.length > 1) {
        return sendJson(res, 409, {
          error: 'AMBIGUOUS_CITY',
          message: 'Several locations match that city. Choose one to continue.',
          locations: matches.map((entry) => ({
            name: entry.name,
            countryCode: entry.country,
            country: countryName(entry.country),
            state: entry.state ?? null,
            latitude: entry.lat,
            longitude: entry.lon,
          })),
        });
      }
      [match] = matches;
    }

    const currentUrl = new URL('/data/2.5/weather', OPENWEATHER_BASE_URL);
    const forecastUrl = new URL('/data/2.5/forecast', OPENWEATHER_BASE_URL);
    for (const url of [currentUrl, forecastUrl]) {
      url.searchParams.set('lat', String(match.lat));
      url.searchParams.set('lon', String(match.lon));
      url.searchParams.set('units', 'metric');
    }

    const [currentResult, forecastResult] = await Promise.all([
      fetchJson(currentUrl, apiKey),
      fetchJson(forecastUrl, apiKey),
    ]);
    if (!currentResult.ok || !forecastResult.ok) {
      const failure = providerFailure([currentResult, forecastResult]);
      return sendJson(res, failure.status, failure.body);
    }

    const current = currentResult.data;
    const forecast = forecastResult.data;
    if (!Number.isFinite(current.dt)
      || !Number.isFinite(current.main?.temp)
      || !Array.isArray(current.weather)
      || !current.weather[0]
      || !Array.isArray(forecast.list)
      || !forecast.city) {
      return sendJson(res, 502, { error: 'INVALID_WEATHER_RESPONSE', message: 'The weather provider returned an invalid response.' });
    }

    const timezoneOffset = Number.isFinite(forecast.city.timezone)
      ? forecast.city.timezone
      : Number.isFinite(current.timezone) ? current.timezone : 0;
    const localDate = locationLocalDate(current.dt, timezoneOffset);
    const todayForecast = forecast.list.filter((entry) => (
      Number.isFinite(entry.dt)
      && locationLocalDate(entry.dt, timezoneOffset) === localDate
    ));
    const todayLows = todayForecast.map((entry) => entry.main?.temp_min).filter(Number.isFinite);
    const todayHighs = todayForecast.map((entry) => entry.main?.temp_max).filter(Number.isFinite);

    const payload = {
      location: {
        name: match.name,
        countryCode: match.country,
        country: countryName(match.country),
        state: match.state ?? null,
        latitude: match.lat,
        longitude: match.lon,
        timezoneOffset,
      },
      current: {
        observedAt: current.dt,
        temperature: current.main.temp,
        feelsLike: current.main.feels_like,
        description: current.weather[0]?.description ?? '',
        icon: current.weather[0]?.icon ?? '',
        windSpeed: current.wind?.speed ?? null,
        humidity: current.main.humidity ?? null,
        visibility: current.visibility ?? null,
        sunrise: current.sys?.sunrise ?? null,
        sunset: current.sys?.sunset ?? null,
      },
      fetchedAt: Math.floor(Date.now() / 1_000),
      today: {
        localDate,
        high: todayHighs.length ? Math.max(...todayHighs) : null,
        low: todayLows.length ? Math.min(...todayLows) : null,
      },
      forecast: forecast.list.map((entry) => ({
        time: entry.dt,
        temperature: entry.main?.temp ?? null,
        tempMin: entry.main?.temp_min ?? null,
        tempMax: entry.main?.temp_max ?? null,
        description: entry.weather?.[0]?.description ?? '',
        icon: entry.weather?.[0]?.icon ?? '',
        windSpeed: entry.wind?.speed ?? null,
        precipitationProbability: entry.pop ?? 0,
      })),
    };

    return sendJson(res, 200, payload, 'public, s-maxage=300, stale-while-revalidate=600');
  } catch (error) {
    if (error?.name === 'TimeoutError') {
      return sendJson(res, 504, { error: 'WEATHER_PROVIDER_TIMEOUT', message: 'The weather provider did not respond in time.' });
    }
    return sendJson(res, 503, { error: 'WEATHER_PROVIDER_UNAVAILABLE', message: 'Weather data is temporarily unavailable.' });
  }
}

export { locationLocalDate, readLocation };
