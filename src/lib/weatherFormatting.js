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

export function formatLocationDateLabel(unixSeconds, timezoneOffset) {
  if (!Number.isFinite(unixSeconds) || !Number.isFinite(timezoneOffset)) return '—';
  const locationTime = new Date((unixSeconds + timezoneOffset) * 1_000);
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
  }).format(locationTime);
}

export function selectUpcomingForecast(entries, currentTime, count = 8) {
  return entries
    .filter((entry) => Number.isFinite(entry.time) && entry.time > currentTime)
    .sort((left, right) => left.time - right.time)
    .slice(0, count);
}

export function groupForecastByLocalDay(entries, timezoneOffset, todayLocalDate) {
  const groups = new Map();

  for (const entry of entries) {
    if (!Number.isFinite(entry.time)) continue;
    const localTime = new Date((entry.time + timezoneOffset) * 1_000);
    const localDate = [
      localTime.getUTCFullYear(),
      String(localTime.getUTCMonth() + 1).padStart(2, '0'),
      String(localTime.getUTCDate()).padStart(2, '0'),
    ].join('-');
    if (!groups.has(localDate)) groups.set(localDate, []);
    groups.get(localDate).push({ ...entry, localHour: localTime.getUTCHours() });
  }

  return [...groups.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .slice(0, 5)
    .map(([date, unsortedItems]) => {
      const items = unsortedItems.sort((left, right) => left.time - right.time);
      const conditionCounts = new Map();
      for (const item of items) {
        const condition = item.description?.trim() || 'Unavailable';
        const normalizedCondition = condition.toLocaleLowerCase('en-US');
        const conditionGroup = conditionCounts.get(normalizedCondition) ?? { condition, count: 0, icons: new Map() };
        conditionGroup.count += 1;
        if (item.icon) conditionGroup.icons.set(item.icon, (conditionGroup.icons.get(item.icon) ?? 0) + 1);
        conditionCounts.set(normalizedCondition, conditionGroup);
      }
      const representative = [...conditionCounts.values()].reduce((best, condition) => (
        condition.count > best.count ? condition : best
      ));
      const icon = [...representative.icons.entries()].sort((left, right) => right[1] - left[1])[0]?.[0] ?? '';
      const [year, month, day] = date.split('-').map(Number);
      const localDate = new Date(Date.UTC(year, month - 1, day));
      const highs = items.map((item) => item.tempMax).filter(Number.isFinite);
      const lows = items.map((item) => item.tempMin).filter(Number.isFinite);
      return {
        date,
        day: date === todayLocalDate ? 'Today' : new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(localDate),
        dateLabel: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(localDate),
        high: highs.length ? Math.max(...highs) : null,
        low: lows.length ? Math.min(...lows) : null,
        description: representative.condition,
        icon,
        isPartial: items.length < 8,
      };
    });
}
