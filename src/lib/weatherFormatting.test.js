import assert from 'node:assert/strict';
import test from 'node:test';
import { formatLocationDateTime, formatTemperature, formatTemperatureWithUnit, formatWindSpeed } from './weatherFormatting.js';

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
