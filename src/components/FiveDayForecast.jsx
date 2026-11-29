import WeatherIcon from './WeatherIcon.jsx';
import SectionTitle from './SectionTitle.jsx';
import { formatTemperature, groupForecastByLocalDay } from '../lib/weatherFormatting.js';

export default function FiveDayForecast({ weather, unit }) {
  const days = weather
    ? groupForecastByLocalDay(weather.forecast, weather.location.timezoneOffset, weather.today.localDate)
    : [];

  return (
    <section className="panel five-day-panel">
      <SectionTitle title="5-day forecast" subtitle="Today and the next four days" action="⌑" />
      <div className="day-list">
        {days.map((day) => <div className="day-row" key={day.date}>
          <div className="day-name"><strong>{day.day}</strong><span>{day.dateLabel}{day.isPartial ? ' · Partial' : ''}</span></div>
          <WeatherIcon type={day.icon} /><span className="day-condition">{day.description}</span>
          <div className="day-range"><strong>{Number.isFinite(day.high) ? `${formatTemperature(day.high, unit)}°` : 'Unavailable'}</strong><span>{Number.isFinite(day.low) ? `${formatTemperature(day.low, unit)}°` : 'Unavailable'}</span></div>
        </div>)}
        {!days.length && <p className="forecast-empty">Live forecast data will appear here when available.</p>}
      </div>
    </section>
  );
}
