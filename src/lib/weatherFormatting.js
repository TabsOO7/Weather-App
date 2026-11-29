export function formatTemperature(celsius, unit) {
  if (!Number.isFinite(celsius)) return '—';
  const value = unit === 'F' ? (celsius * 9) / 5 + 32 : celsius;
  return String(Math.round(value));
}

export function formatTemperatureWithUnit(celsius, unit) {
  const value = formatTemperature(celsius, unit);
  return value === '—' ? value : `${value}°${unit}`;
}

export function formatWindSpeed(metersPerSecond, unit) {
  if (!Number.isFinite(metersPerSecond)) return '—';
  if (unit === 'F') return `${(metersPerSecond * 2.23694).toFixed(1)} mph`;
  return `${metersPerSecond.toFixed(1)} m/s`;
}

export function formatLocationDateTime(unixSeconds, timezoneOffset) {
  if (!Number.isFinite(unixSeconds) || !Number.isFinite(timezoneOffset)) {
    return { date: '—', time: '—' };
  }

  const locationTime = new Date((unixSeconds + timezoneOffset) * 1_000);
  const options = { timeZone: 'UTC' };
  return {
    date: new Intl.DateTimeFormat('en-US', {
      ...options,
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    }).format(locationTime),
    time: new Intl.DateTimeFormat('en-US', {
      ...options,
      hour: 'numeric',
      minute: '2-digit',
    }).format(locationTime),
  };
}

export function formatLocationHour(unixSeconds, timezoneOffset) {
  if (!Number.isFinite(unixSeconds) || !Number.isFinite(timezoneOffset)) return '—';
  const locationTime = new Date((unixSeconds + timezoneOffset) * 1_000);
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    hour: 'numeric',
  }).format(locationTime);
}

export function selectUpcomingForecast(entries, currentTime, horizonHours = 24) {
  const horizon = currentTime + horizonHours * 3_600;
  return entries
    .filter((entry) => Number.isFinite(entry.time) && entry.time > currentTime && entry.time <= horizon)
    .sort((left, right) => left.time - right.time);
}
