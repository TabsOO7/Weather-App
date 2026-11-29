import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import weatherHandler, { readLocation } from './weather.js';

const originalApiKey = process.env.OPENWEATHER_API_KEY;
const originalFetch = globalThis.fetch;

afterEach(() => {
  if (originalApiKey === undefined) delete process.env.OPENWEATHER_API_KEY;
  else process.env.OPENWEATHER_API_KEY = originalApiKey;
  globalThis.fetch = originalFetch;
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

test('rejects non-GET requests before contacting OpenWeather', async () => {
  process.env.OPENWEATHER_API_KEY = 'test-key';
  globalThis.fetch = () => assert.fail('Fetch should not run for a non-GET request');
  const response = createResponse();

  await weatherHandler({ method: 'POST', query: {} }, response);

  assert.equal(response.statusCode, 405);
  assert.equal(response.headers.allow, 'GET');
  assert.equal(response.body.error, 'METHOD_NOT_ALLOWED');
});

test('reports missing configuration without revealing credentials', async () => {
  delete process.env.OPENWEATHER_API_KEY;
  const response = createResponse();

  await weatherHandler({ method: 'GET', query: {} }, response);

  assert.equal(response.statusCode, 503);
  assert.equal(response.body.error, 'WEATHER_SERVICE_NOT_CONFIGURED');
  assert.equal(JSON.stringify(response.body).includes('test-key'), false);
});

test('uses Ndola, Zambia by default and accepts a trimmed city search', () => {
  assert.deepEqual(readLocation({ query: {} }), { city: 'Ndola', country: 'ZM' });
  assert.deepEqual(readLocation({ query: { city: '  Tokyo  ' } }), { city: 'Tokyo', country: '' });
  assert.equal(readLocation({ query: { city: 'A'.repeat(81) } }), null);
});

test('geocodes Ndola and derives today high and low from local forecast slots', async () => {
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
      { dt: localForecastTime(9), main: { temp: 13, temp_min: -70, temp_max: 80 }, weather: [{ description: 'clouds', icon: '04d' }], wind: { speed: 1 }, pop: 0.1 },
      { dt: localForecastTime(15), main: { temp: 24, temp_min: -60, temp_max: 70 }, weather: [{ description: 'clear sky', icon: '01d' }], wind: { speed: 2 }, pop: 0 },
      { dt: localForecastTime(12, 1), main: { temp: 19, temp_min: -50, temp_max: 60 }, weather: [{ description: 'clear sky', icon: '01d' }], wind: { speed: 2 }, pop: 0 },
    ],
  };

  globalThis.fetch = async (input) => {
    const url = new URL(input);
    urls.push(url);
    const payload = url.pathname.includes('/geo/')
      ? [{ name: 'Ndola', country: 'ZM', state: 'Copperbelt', lat: -12.97, lon: 28.64 }]
      : (url.pathname.endsWith('/weather') ? currentWeather : forecast);
    return { ok: true, json: async () => payload };
  };
  const response = createResponse();

  await weatherHandler({ method: 'GET', query: {} }, response);

  assert.equal(response.statusCode, 200);
  assert.equal(urls.length, 3);
  assert.equal(urls[0].searchParams.get('q'), 'Ndola,ZM');
  assert.ok(urls.every((url) => url.searchParams.get('appid') === 'test-key'));
  assert.equal(response.body.location.name, 'Ndola');
  assert.equal(response.body.location.country, 'Zambia');
  assert.equal(response.body.today.high, 24);
  assert.equal(response.body.today.low, 13);
  assert.equal(response.body.current.temperature, 18);
  assert.equal(response.body.current.windSpeed, 2.1);
  assert.equal(response.body.forecast.length, 3);
  assert.equal(response.body.current.temperature === response.body.today.high, false);
});
