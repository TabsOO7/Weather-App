import { describe, expect, it } from 'vitest';
import { formatLocationDateTime, formatLocationHour, formatTemperature, formatTemperatureWithUnit, formatWindSpeed, groupForecastByLocalDay, selectUpcomingForecast } from './weatherFormatting.js';

describe('weather formatting', () => {
  it('formats Celsius and Fahrenheit from live Celsius values', () => {
    expect(formatTemperature(18.4, 'C')).toBe('18');
    expect(formatTemperature(18.4, 'F')).toBe('65');
    expect(formatTemperature(null, 'C')).toBe('—');
    expect(formatTemperatureWithUnit(18.4, 'F')).toBe('65°F');
    expect(formatTemperatureWithUnit(null, 'C')).toBe('—');
  });

  it('labels wind speed with metric or imperial units', () => {
    expect(formatWindSpeed(2.25, 'C')).toBe('2.3 m/s');
    expect(formatWindSpeed(2.25, 'F')).toBe('5.0 mph');
    expect(formatWindSpeed(null, 'C')).toBe('—');
  });

  it('formats the observation timestamp using the selected city offset', () => {
    const timestamp = Math.floor(Date.UTC(2026, 10, 25, 7, 5) / 1_000);
    expect(formatLocationDateTime(timestamp, 7_200)).toEqual({ date: 'Wednesday, November 25', time: '9:05 AM' });
  });

  it('formats forecast times in the selected city timezone', () => {
    const timestamp = Math.floor(Date.UTC(2026, 10, 25, 7, 0) / 1_000);
    expect(formatLocationHour(timestamp, 7_200)).toBe('9 AM');
  });

  it('selects only forecast points in the upcoming 24 hours and sorts them', () => {
    const items = [
      { time: 100_000 + 86_400 },
      { time: 100_000 + 10_800 },
      { time: 100_000 },
      { time: 100_000 - 10_800 },
      { time: 100_000 + 3_600 },
    ];
    expect(selectUpcomingForecast(items, 100_000)).toEqual([items[4], items[1], items[0]]);
  });

  it('groups three-hour values by local date and derives daily extrema from forecast temperatures', () => {
    const timezoneOffset = 7_200;
    const localTime = (day, hour) => Math.floor((Date.UTC(2026, 10, day, hour) - timezoneOffset * 1_000) / 1_000);
    const records = [
      { time: localTime(25, 18), temperature: 18, description: 'today', icon: '01d' },
      { time: localTime(26, 9), temperature: 10, temp_min: -80, temp_max: 80, description: 'cloudy', icon: '04d' },
      { time: localTime(26, 12), temperature: 19, description: 'overcast clouds', icon: '04d' },
      { time: localTime(26, 15), temperature: 22, temp_min: -70, temp_max: 70, description: 'clear sky', icon: '01d' },
      { time: localTime(27, 12), temperature: 16, description: 'light rain', icon: '10d' },
    ];

    expect(groupForecastByLocalDay(records, timezoneOffset, '2026-11-25')).toEqual([
      { date: '2026-11-26', day: 'Thu', dateLabel: 'Nov 26', high: 22, low: 10, description: 'overcast clouds', icon: '04d' },
      { date: '2026-11-27', day: 'Fri', dateLabel: 'Nov 27', high: 16, low: 16, description: 'light rain', icon: '10d' },
    ]);
  });
});
