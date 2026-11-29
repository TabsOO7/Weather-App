import { describe, expect, it } from 'vitest';
import { formatLocationDateLabel, formatLocationDateTime, formatLocationHour, formatTemperature, formatTemperatureWithUnit, formatWindSpeed, groupForecastByLocalDay, selectUpcomingForecast } from './weatherFormatting.js';

describe('weather formatting', () => {
  it('formats Celsius and Fahrenheit from live Celsius values', () => {
    expect(formatTemperature(18.4, 'C')).toBe('18');
    expect(formatTemperature(18.4, 'F')).toBe('65');
    expect(formatTemperature(0, 'F')).toBe('32');
    expect(formatTemperature(100, 'F')).toBe('212');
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

  it('labels the selected city date when hourly forecasts cross midnight', () => {
    const timestamp = Math.floor(Date.UTC(2026, 10, 25, 23, 0) / 1_000);
    expect(formatLocationDateLabel(timestamp, 7_200)).toBe('Nov 26');
    expect(formatLocationDateLabel(timestamp, -14_400)).toBe('Nov 25');
  });

  it('selects the next eight forecast points in chronological order across midnight', () => {
    const timezoneOffset = 7_200;
    const localTime = (day, hour) => Math.floor((Date.UTC(2026, 10, day, hour) - timezoneOffset * 1_000) / 1_000);
    const currentTime = localTime(25, 20);
    const items = [
      ...Array.from({ length: 10 }, (_, index) => ({ time: currentTime + (index + 1) * 10_800 })).reverse(),
      { time: currentTime },
      { time: currentTime - 10_800 },
    ];
    const selected = selectUpcomingForecast(items, currentTime);
    expect(selected).toHaveLength(8);
    expect(selected.map((item) => item.time)).toEqual(Array.from({ length: 8 }, (_, index) => currentTime + (index + 1) * 10_800));
    expect(new Date((selected[1].time + timezoneOffset) * 1_000).getUTCDate()).toBe(26);
  });

  it('groups five dates starting today, uses the most frequent condition, and aggregates forecast min/max fields', () => {
    const timezoneOffset = 7_200;
    const localTime = (day, hour) => Math.floor((Date.UTC(2026, 10, day, hour) - timezoneOffset * 1_000) / 1_000);
    const records = [
      { time: localTime(25, 18), temperature: 18, tempMin: 16, tempMax: 20, description: 'today', icon: '01d' },
      { time: localTime(26, 9), temperature: 10, tempMin: 8, tempMax: 13, description: 'cloudy', icon: '04d' },
      { time: localTime(26, 12), temperature: 19, tempMin: 17, tempMax: 22, description: 'overcast clouds', icon: '04d' },
      { time: localTime(26, 15), temperature: 22, tempMin: 20, tempMax: 25, description: 'cloudy', icon: '04d' },
      { time: localTime(27, 12), temperature: 16, tempMin: 14, tempMax: 18, description: 'light rain', icon: '10d' },
      ...Array.from({ length: 8 }, (_, index) => ({ time: localTime(28, index * 3), temperature: 10 + index, tempMin: 8 + index, tempMax: 12 + index, description: 'cloudy', icon: '04d' })),
      { time: localTime(29, 12), temperature: 9, tempMin: 7, tempMax: 11, description: 'clear sky', icon: '01d' },
    ];

    expect(groupForecastByLocalDay(records, timezoneOffset, '2026-11-25')).toEqual([
      { date: '2026-11-25', day: 'Today', dateLabel: 'Nov 25', high: 20, low: 16, description: 'today', icon: '01d', isPartial: true },
      { date: '2026-11-26', day: 'Thu', dateLabel: 'Nov 26', high: 25, low: 8, description: 'cloudy', icon: '04d', isPartial: true },
      { date: '2026-11-27', day: 'Fri', dateLabel: 'Nov 27', high: 18, low: 14, description: 'light rain', icon: '10d', isPartial: true },
      { date: '2026-11-28', day: 'Sat', dateLabel: 'Nov 28', high: 19, low: 8, description: 'cloudy', icon: '04d', isPartial: false },
      { date: '2026-11-29', day: 'Sun', dateLabel: 'Nov 29', high: 11, low: 7, description: 'clear sky', icon: '01d', isPartial: true },
    ]);
  });

  it('keeps missing daily forecast extrema unavailable', () => {
    const time = Math.floor(Date.UTC(2026, 10, 25, 12) / 1_000);
    const [day] = groupForecastByLocalDay([
      { time, temperature: 18, description: 'clouds', icon: '04d' },
    ], 0, '2026-11-25');

    expect(day.high).toBeNull();
    expect(day.low).toBeNull();
  });
});
