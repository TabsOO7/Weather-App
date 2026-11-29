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

export function groupForecastByLocalDay(entries, timezoneOffset, todayLocalDate) {
  const groups = new Map();

  for (const entry of entries) {
    if (!Number.isFinite(entry.time) || !Number.isFinite(entry.temperature)) continue;
    const localTime = new Date((entry.time + timezoneOffset) * 1_000);
    const localDate = [
      localTime.getUTCFullYear(),
      String(localTime.getUTCMonth() + 1).padStart(2, '0'),
      String(localTime.getUTCDate()).padStart(2, '0'),
    ].join('-');
    if (localDate === todayLocalDate) continue;

    if (!groups.has(localDate)) groups.set(localDate, []);
    groups.get(localDate).push({ ...entry, localHour: localTime.getUTCHours() });
  }

  return [...groups.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .slice(0, 5)
    .map(([date, items]) => {
      const representative = items.reduce((best, item) => (
        Math.abs(item.localHour - 12) < Math.abs(best.localHour - 12) ? item : best
      ));
      const [year, month, day] = date.split('-').map(Number);
      const localDate = new Date(Date.UTC(year, month - 1, day));
      return {
        date,
        day: new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(localDate),
        dateLabel: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(localDate),
        high: Math.max(...items.map((item) => item.temperature)),
        low: Math.min(...items.map((item) => item.temperature)),
        description: representative.description,
        icon: representative.icon,
      };
    });
}
