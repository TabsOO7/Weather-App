import { afterEach, describe, expect, it, vi } from 'vitest';
import weatherHandler, { readLocation } from './weather.js';

const originalApiKey = process.env.OPENWEATHER_API_KEY;

afterEach(() => {
  if (originalApiKey === undefined) delete process.env.OPENWEATHER_API_KEY;
  else process.env.OPENWEATHER_API_KEY = originalApiKey;
  vi.unstubAllGlobals();
});

function createResponse() {
  return {
    headers: {},
    statusCode: null,
    body: null,
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

function localForecastTime(hour, dayOffset = 0, timezoneOffset = 7_200) {
  const localNow = new Date(Date.now() + timezoneOffset * 1_000);
  const localDateAtHour = Date.UTC(
    localNow.getUTCFullYear(),
    localNow.getUTCMonth(),
    localNow.getUTCDate() + dayOffset,
    hour,
  );
  return Math.floor((localDateAtHour - timezoneOffset * 1_000) / 1_000);
}

describe('weather endpoint', () => {
  it('rejects non-GET requests before contacting OpenWeather', async () => {
    process.env.OPENWEATHER_API_KEY = 'test-key';
    vi.stubGlobal('fetch', () => { throw new Error('Fetch should not run for a non-GET request'); });
    const response = createResponse();

    await weatherHandler({ method: 'POST', query: {} }, response);

    expect(response.statusCode).toBe(405);
    expect(response.headers.allow).toBe('GET');
    expect(response.body.error).toBe('METHOD_NOT_ALLOWED');
  });

  it('reports missing configuration without revealing credentials', async () => {
    delete process.env.OPENWEATHER_API_KEY;
    const response = createResponse();

    await weatherHandler({ method: 'GET', query: {} }, response);

    expect(response.statusCode).toBe(503);
    expect(response.body.error).toBe('WEATHER_SERVICE_NOT_CONFIGURED');
    expect(JSON.stringify(response.body)).not.toContain('test-key');
  });

  it('uses Ndola, Zambia by default and accepts a trimmed city search', () => {
    expect(readLocation({ query: {} })).toEqual({ city: 'Ndola', country: 'ZM' });
    expect(readLocation({ query: { city: '  Tokyo  ' } })).toEqual({ city: 'Tokyo', country: '' });
    expect(readLocation({ query: { city: 'New York', state: 'New York', country: 'US' } })).toEqual({ city: 'New York', country: 'US', state: 'New York' });
    expect(readLocation({ query: { city: 'London', state: 'x'.repeat(81) } })).toBeNull();
    expect(readLocation({ query: { city: 'A'.repeat(81) } })).toBeNull();
    expect(readLocation({ query: { lat: '-12.97', lon: '28.64', name: 'Ndola', country: 'ZM' } })).toMatchObject({ latitude: -12.97, longitude: 28.64 });
    expect(readLocation({ query: { lat: '91', lon: '28.64', name: 'Invalid', country: 'ZM' } })).toBeNull();
  });

  it('returns a city-not-found response when geocoding returns no matches', async () => {
    process.env.OPENWEATHER_API_KEY = 'test-key';
    vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => [] }));
    const response = createResponse();

    await weatherHandler({ method: 'GET', query: { city: 'No such city' } }, response);

    expect(response.statusCode).toBe(404);
    expect(response.body.error).toBe('CITY_NOT_FOUND');
  });

  it('returns selectable choices instead of guessing when geocoding is ambiguous', async () => {
    process.env.OPENWEATHER_API_KEY = 'test-key';
    const urls = [];
    vi.stubGlobal('fetch', async (input) => {
      urls.push(new URL(input));
      return {
        ok: true,
        json: async () => [
          { name: 'Springfield', state: 'Illinois', country: 'US', lat: 39.8, lon: -89.6 },
          { name: 'Springfield', state: 'Missouri', country: 'US', lat: 37.2, lon: -93.3 },
        ],
      };
    });
    const response = createResponse();

    await weatherHandler({ method: 'GET', query: { city: 'Springfield' } }, response);

    expect(response.statusCode).toBe(409);
    expect(response.body.error).toBe('AMBIGUOUS_CITY');
    expect(response.body.locations.map((location) => location.state)).toEqual(['Illinois', 'Missouri']);
    expect(urls).toHaveLength(1);
    expect(urls[0].searchParams.get('limit')).toBe('5');
  });

  it('selects one exact city match over a less exact same-country result', async () => {
    process.env.OPENWEATHER_API_KEY = 'test-key';
    const currentTime = Math.floor(Date.now() / 1_000);
    vi.stubGlobal('fetch', async (input) => {
      const url = new URL(input);
      if (url.pathname.includes('/geo/')) {
        return { ok: true, json: async () => [
          { name: 'London', state: 'England', country: 'GB', lat: 51.5, lon: -0.12 },
          { name: 'City of London', state: 'England', country: 'GB', lat: 51.51, lon: -0.09 },
        ] };
      }
      const body = url.pathname.endsWith('/weather')
        ? { dt: currentTime, main: { temp: 18 }, weather: [{ description: 'cloudy', icon: '04d' }] }
        : { city: { timezone: 0 }, list: [] };
      return { ok: true, json: async () => body };
    });
    const response = createResponse();

    await weatherHandler({ method: 'GET', query: { city: 'London', country: 'GB' } }, response);

    expect(response.statusCode).toBe(200);
    expect(response.body.location.name).toBe('London');
  });

  it('uses the requested state to resolve repeated exact city names', async () => {
    process.env.OPENWEATHER_API_KEY = 'test-key';
    const currentTime = Math.floor(Date.now() / 1_000);
    let geocodingQuery;
    vi.stubGlobal('fetch', async (input) => {
      const url = new URL(input);
      if (url.pathname.includes('/geo/')) {
        geocodingQuery = url.searchParams.get('q');
        return { ok: true, json: async () => [
          { name: 'New York', state: 'New York', country: 'US', lat: 40.7, lon: -74 },
          { name: 'New York', state: 'Texas', country: 'US', lat: 32.1, lon: -95.7 },
        ] };
      }
      const body = url.pathname.endsWith('/weather')
        ? { dt: currentTime, main: { temp: 18 }, weather: [{ description: 'cloudy', icon: '04d' }] }
        : { city: { timezone: -14_400 }, list: [] };
      return { ok: true, json: async () => body };
    });
    const response = createResponse();

    await weatherHandler({ method: 'GET', query: { city: 'New York', state: 'New York', country: 'US' } }, response);

    expect(response.statusCode).toBe(200);
    expect(response.body.location.state).toBe('New York');
    expect(geocodingQuery).toBe('New York,New York,US');
  });

  it('uses selected coordinates without geocoding the city a second time', async () => {
    process.env.OPENWEATHER_API_KEY = 'test-key';
    const urls = [];
    const observedAt = Math.floor(Date.now() / 1_000);
    vi.stubGlobal('fetch', async (input) => {
      const url = new URL(input);
      urls.push(url);
      const data = url.pathname.endsWith('/weather')
        ? { dt: observedAt, timezone: -21_600, main: { temp: 17 }, weather: [{ description: 'clear sky', icon: '01d' }] }
        : { city: { timezone: -21_600 }, list: [] };
      return { ok: true, json: async () => data };
    });
    const response = createResponse();

    await weatherHandler({ method: 'GET', query: { lat: '39.8', lon: '-89.6', name: 'Springfield', state: 'Illinois', country: 'US' } }, response);

    expect(response.statusCode).toBe(200);
    expect(response.body.location.name).toBe('Springfield');
    expect(response.body.location.latitude).toBe(39.8);
    expect(urls).toHaveLength(2);
    expect(urls.every((url) => !url.pathname.includes('/geo/'))).toBe(true);
  });

  it('returns a sanitized timeout response without leaking provider details', async () => {
    process.env.OPENWEATHER_API_KEY = 'test-key';
    vi.stubGlobal('fetch', async () => { throw Object.assign(new Error('test-key socket details'), { name: 'TimeoutError' }); });
    const response = createResponse();

    await weatherHandler({ method: 'GET', query: {} }, response);

    expect(response.statusCode).toBe(504);
    expect(response.body.error).toBe('WEATHER_PROVIDER_TIMEOUT');
    expect(JSON.stringify(response.body)).not.toContain('test-key');
    expect(JSON.stringify(response.body)).not.toContain('socket details');
  });

  it('maps network failures to a generic temporary error', async () => {
    process.env.OPENWEATHER_API_KEY = 'test-key';
    vi.stubGlobal('fetch', async () => { throw new Error('ECONNRESET: test-key'); });
    const response = createResponse();

    await weatherHandler({ method: 'GET', query: {} }, response);

    expect(response.statusCode).toBe(503);
    expect(response.body.error).toBe('WEATHER_PROVIDER_UNAVAILABLE');
    expect(JSON.stringify(response.body)).not.toContain('ECONNRESET');
  });

  it('reports rejected provider credentials without exposing the key', async () => {
    process.env.OPENWEATHER_API_KEY = 'private-test-key';
    vi.stubGlobal('fetch', async () => ({ ok: false, status: 401 }));
    const response = createResponse();

    await weatherHandler({ method: 'GET', query: {} }, response);

    expect(response.statusCode).toBe(502);
    expect(response.body.error).toBe('WEATHER_PROVIDER_AUTH_FAILED');
    expect(JSON.stringify(response.body)).not.toContain('private-test-key');
  });

  it('reports provider rate limiting distinctly and safely', async () => {
    process.env.OPENWEATHER_API_KEY = 'private-test-key';
    vi.stubGlobal('fetch', async (input) => {
      const url = new URL(input);
      if (url.pathname.includes('/geo/')) {
        return { ok: true, json: async () => [{ name: 'Ndola', country: 'ZM', lat: -12.97, lon: 28.64 }] };
      }
      return { ok: false, status: 429 };
    });
    const response = createResponse();

    await weatherHandler({ method: 'GET', query: {} }, response);

    expect(response.statusCode).toBe(503);
    expect(response.body.error).toBe('WEATHER_PROVIDER_RATE_LIMITED');
    expect(JSON.stringify(response.body)).not.toContain('private-test-key');
  });

  it('geocodes Ndola, derives daily extrema from forecast min/max, and timestamps the successful fetch', async () => {
    process.env.OPENWEATHER_API_KEY = 'test-key';
    const urls = [];
    const offset = 7_200;
    const currentTime = Math.floor(Date.now() / 1_000);
    const currentWeather = {
      dt: currentTime,
      timezone: offset,
      main: { temp: 18, feels_like: 17, temp_min: -80, temp_max: 90, humidity: 62 },
      weather: [{ description: 'broken clouds', icon: '04d' }],
      wind: { speed: 2.1 },
      sys: { sunrise: currentTime - 5_000, sunset: currentTime + 20_000 },
      visibility: 10_000,
    };
    const forecast = {
      city: { name: 'Ndola', country: 'ZM', timezone: offset },
      list: [
        { dt: localForecastTime(9), main: { temp: 13, temp_min: 11, temp_max: 16 }, weather: [{ description: 'clouds', icon: '04d' }], wind: { speed: 1 }, pop: 0.1 },
        { dt: localForecastTime(15), main: { temp: 24, temp_min: 22, temp_max: 26 }, weather: [{ description: 'clear sky', icon: '01d' }], wind: { speed: 2 }, pop: 0 },
        { dt: localForecastTime(12, 1), main: { temp: 19, temp_min: 17, temp_max: 21 }, weather: [{ description: 'clear sky', icon: '01d' }], wind: { speed: 2 }, pop: 0 },
      ],
    };

    vi.stubGlobal('fetch', async (input) => {
      const url = new URL(input);
      urls.push(url);
      const payload = url.pathname.includes('/geo/')
        ? [{ name: 'Ndola', country: 'ZM', state: 'Copperbelt', lat: -12.97, lon: 28.64 }]
        : (url.pathname.endsWith('/weather') ? currentWeather : forecast);
      return { ok: true, json: async () => payload };
    });
    const response = createResponse();

    await weatherHandler({ method: 'GET', query: {} }, response);

    expect(response.statusCode).toBe(200);
    expect(urls).toHaveLength(3);
    expect(urls[0].searchParams.get('q')).toBe('Ndola,ZM');
    expect(urls.every((url) => url.searchParams.get('appid') === 'test-key')).toBe(true);
    expect(response.body.location.name).toBe('Ndola');
    expect(response.body.location.country).toBe('Zambia');
    expect(response.body.today.high).toBe(26);
    expect(response.body.today.low).toBe(11);
    expect(response.body.current.temperature).toBe(18);
    expect(response.body.current.windSpeed).toBe(2.1);
    expect(response.body.forecast).toHaveLength(3);
    expect(response.body.forecast[0]).toMatchObject({ tempMin: 11, tempMax: 16 });
    expect(response.body.fetchedAt).toBeGreaterThan(0);
    expect(response.body.current.temperature).not.toBe(response.body.today.high);
  });
});
