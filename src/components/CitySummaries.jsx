import WeatherIcon from './WeatherIcon.jsx';
import SectionTitle from './SectionTitle.jsx';
import { formatTemperature } from '../lib/weatherFormatting.js';

export default function CitySummaries({ cities, status, unit }) {
  return (
    <section className="cities-section">
      <SectionTitle title="Around the world" subtitle="Weather in other cities" action="View all  ↗" />
      <div className="city-grid">
        {cities.map(({ location, current, today }) => <article className="city-card" key={`${location.name}-${location.countryCode}`}>
          <div className="city-card-top"><div><h3>{location.name}</h3><p>{location.country}</p></div><WeatherIcon type={current.icon} /></div>
          <div className="city-card-bottom"><div><strong>{formatTemperature(current.temperature, unit)}°</strong><span>{current.description}</span></div><div className="city-high-low"><span>H: {formatTemperature(today.high, unit)}°</span><span>L: {formatTemperature(today.low, unit)}°</span></div></div>
        </article>)}
      </div>
      {!cities.length && <p className="forecast-empty">{status === 'loading' ? 'Loading live city weather…' : 'Live weather for other cities is unavailable.'}</p>}
      {cities.length > 0 && status === 'partial' && <p className="forecast-empty" role="status">Some city weather is temporarily unavailable.</p>}
    </section>
  );
}
