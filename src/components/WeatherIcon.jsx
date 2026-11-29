import './weatherIcon.css';

const iconSymbols = {
  sun: '☀️',
  cloud: '☁️',
  'sun-cloud': '🌤️',
  rain: '🌦️',
};

export default function WeatherIcon({ type = 'sun-cloud', className = '' }) {
  if (/^\d{2}[dn]$/.test(type)) {
    return <img className={`weather-icon weather-icon--remote ${className}`} src={`https://openweathermap.org/img/wn/${type}@2x.png`} alt="" />;
  }

  return <span className={`weather-icon ${className}`} aria-label={type.replace('-', ' ')} role="img">{iconSymbols[type] ?? iconSymbols['sun-cloud']}</span>;
}
