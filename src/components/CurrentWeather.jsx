import WeatherIcon from './WeatherIcon.jsx';
import './currentWeather.css';
import { formatLocationDateTime, formatTemperature, formatTemperatureWithUnit, formatWindSpeed } from '../lib/weatherFormatting.js';

export default function CurrentWeather({ weather, unit, status, error, onRetry }) {
  if (!weather) {
    return (
      <section className="current-card current-status" aria-live="polite">
        <span className="eyebrow">CURRENT WEATHER</span>
        <p role={status === 'loading' ? 'status' : 'alert'}>{status === 'loading' ? 'Loading live weather…' : error || 'Live weather is unavailable.'}</p>
        {status === 'error' && <button className="retry-button" type="button" onClick={onRetry}>Try again</button>}
      </section>
    );
  }

  const { location, current, today } = weather;
  const localDateTime = formatLocationDateTime(current.observedAt, location.timezoneOffset);
  return (
    <section className="current-card" aria-labelledby="current-title">
      <div className="current-topline"><span className="eyebrow">CURRENT WEATHER</span><span className="updated"><span /> Live observation</span></div>
      <div className="current-main">
        <div className="place-block">
          <div className="location"><span aria-hidden="true">⌖</span><h1 id="current-title">{location.name}</h1></div>
          <p className="country">{location.state ? `${location.state}, ` : ''}{location.country}</p>
          <p className="date-line">{localDateTime.date} <span>·</span> {localDateTime.time}</p>
        </div>
        <div className="temperature-block"><WeatherIcon type={current.icon} className="hero-icon"/><div><div className="temperature">{formatTemperature(current.temperature, unit)}<span>{Number.isFinite(current.temperature) ? `°${unit}` : ''}</span></div><p>{current.description}</p></div></div>
      </div>
      <div className="current-bottom">
        <div className="feels-like"><span>Feels like</span><strong>{formatTemperatureWithUnit(current.feelsLike, unit)}</strong></div>
        <div className="high-low"><span>H:<b>{formatTemperatureWithUnit(today.high, unit)}</b></span><span>L:<b>{formatTemperatureWithUnit(today.low, unit)}</b></span></div>
        <div className="metric-list">
          <div><span className="metric-icon">◌</span><span>Humidity</span><strong>{current.humidity ?? '—'}{current.humidity == null ? '' : '%'}</strong></div>
          <div><span className="metric-icon">≋</span><span>Wind</span><strong>{formatWindSpeed(current.windSpeed, unit)}</strong></div>
          <div><span className="metric-icon">◉</span><span>Visibility</span><strong>{current.visibility == null ? '—' : `${(current.visibility / 1_000).toFixed(0)} km`}</strong></div>
        </div>
      </div>
    </section>
  );
}
