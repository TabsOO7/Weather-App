import WeatherIcon from './WeatherIcon.jsx';
import SectionTitle from './SectionTitle.jsx';
import { formatLocationDateLabel, formatLocationHour, formatTemperature, selectUpcomingForecast } from '../lib/weatherFormatting.js';

export default function HourlyForecast({ weather, unit }) {
  const forecast = weather
    ? selectUpcomingForecast(weather.forecast, weather.current.observedAt)
    : [];

  return (
    <section className="panel hourly-panel">
      <SectionTitle title="Next 24 hours" subtitle="Hourly forecast" action="Next 24h  ˅" />
      {forecast.length ? <div className="hourly-list">
        {forecast.map((item) => <div className="hour-item" key={item.time}>
          <span className="hour-time">{formatLocationHour(item.time, weather.location.timezoneOffset)}</span>
          {formatLocationDateLabel(item.time, weather.location.timezoneOffset) !== weather.today.localDate && <span className="hour-date">{formatLocationDateLabel(item.time, weather.location.timezoneOffset)}</span>}
          <WeatherIcon type={item.icon} />
          <strong>{formatTemperature(item.temperature, unit)}°</strong><span className="hour-condition">{item.description}</span><span className="rain-chance">☂ {Math.round(item.precipitationProbability * 100)}%</span>
        </div>)}
      </div> : <p className="forecast-empty">Live forecast data will appear here when available.</p>}
    </section>
  );
}
