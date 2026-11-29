import assert from 'node:assert/strict';
import test from 'node:test';
import { formatLocationDateTime, formatLocationHour, formatTemperature, formatTemperatureWithUnit, formatWindSpeed, groupForecastByLocalDay, selectUpcomingForecast } from './weatherFormatting.js';

test('formats Celsius and Fahrenheit from live Celsius values', () => {
  assert.equal(formatTemperature(18.4, 'C'), '18');
  assert.equal(formatTemperature(18.4, 'F'), '65');
  assert.equal(formatTemperature(null, 'C'), '—');
  assert.equal(formatTemperatureWithUnit(18.4, 'F'), '65°F');
  assert.equal(formatTemperatureWithUnit(null, 'C'), '—');
});

test('labels wind speed with metric or imperial units', () => {
  assert.equal(formatWindSpeed(2.25, 'C'), '2.3 m/s');
  assert.equal(formatWindSpeed(2.25, 'F'), '5.0 mph');
  assert.equal(formatWindSpeed(null, 'C'), '—');
});

test('formats the observation timestamp using the selected city offset', () => {
  const timestamp = Math.floor(Date.UTC(2026, 10, 25, 7, 5) / 1_000);
  assert.deepEqual(formatLocationDateTime(timestamp, 7_200), {
    date: 'Wednesday, November 25',
    time: '9:05 AM',
  });
});

test('formats forecast times in the selected city timezone', () => {
  const timestamp = Math.floor(Date.UTC(2026, 10, 25, 7, 0) / 1_000);
  assert.equal(formatLocationHour(timestamp, 7_200), '9 AM');
});

test('selects only forecast points in the upcoming 24 hours and sorts them', () => {
  const items = [
    { time: 100_000 + 86_400 },
    { time: 100_000 + 10_800 },
    { time: 100_000 },
    { time: 100_000 - 10_800 },
    { time: 100_000 + 3_600 },
  ];
  assert.deepEqual(selectUpcomingForecast(items, 100_000), [items[4], items[1], items[0]]);
});

test('groups three-hour values by local date and derives daily extrema from forecast temperatures', () => {
  const timezoneOffset = 7_200;
  const localTime = (day, hour) => Math.floor((Date.UTC(2026, 10, day, hour) - timezoneOffset * 1_000) / 1_000);
  const records = [
    { time: localTime(25, 18), temperature: 18, description: 'today', icon: '01d' },
    { time: localTime(26, 9), temperature: 10, temp_min: -80, temp_max: 80, description: 'cloudy', icon: '04d' },
    { time: localTime(26, 12), temperature: 19, description: 'overcast clouds', icon: '04d' },
    { time: localTime(26, 15), temperature: 22, temp_min: -70, temp_max: 70, description: 'clear sky', icon: '01d' },
    { time: localTime(27, 12), temperature: 16, description: 'light rain', icon: '10d' },
  ];

  assert.deepEqual(groupForecastByLocalDay(records, timezoneOffset, '2026-11-25'), [
    { date: '2026-11-26', day: 'Thu', dateLabel: 'Nov 26', high: 22, low: 10, description: 'overcast clouds', icon: '04d' },
    { date: '2026-11-27', day: 'Fri', dateLabel: 'Nov 27', high: 16, low: 16, description: 'light rain', icon: '10d' },
  ]);
});
