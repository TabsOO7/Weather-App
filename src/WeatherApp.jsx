import { useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import SearchBar from './components/SearchBar.jsx';
import CurrentWeather from './components/CurrentWeather.jsx';
import HourlyForecast from './components/HourlyForecast.jsx';
import FiveDayForecast from './components/FiveDayForecast.jsx';
import CitySummaries from './components/CitySummaries.jsx';

export default function WeatherApp() {
  const [unit, setUnit] = useState('C');
  const [weather, setWeather] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [locationQuery, setLocationQuery] = useState({ city: 'Ndola', country: 'ZM' });

  useEffect(() => {
    const controller = new AbortController();

    async function loadDefaultWeather() {
      try {
        const query = new URLSearchParams(locationQuery);
        const response = await fetch(`/api/weather?${query}`, { signal: controller.signal });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Live weather is unavailable.');
        setWeather(result);
        setStatus('ready');
      } catch (requestError) {
        if (requestError.name === 'AbortError') return;
        setError(requestError.message || 'Live weather is unavailable.');
        setStatus('error');
      }
    }

    loadDefaultWeather();
    return () => controller.abort();
  }, [locationQuery]);

  function searchCity(city) {
    setWeather(null);
    setError('');
    setStatus('loading');
    setLocationQuery({ city });
  }

  return (
    <div className="app-shell" id="top">
      <Header unit={unit} onUnitChange={setUnit} dataStatus={status === 'ready' ? 'Live conditions' : status === 'loading' ? 'Loading weather' : 'Live data unavailable'} />
      <main className="dashboard">
        <div className="welcome-row"><div><p className="eyebrow">WEATHER DASHBOARD</p><h1>Good morning, Alex <span>✦</span></h1><p className="welcome-copy">{weather ? `Live weather for ${weather.location.name}, ${weather.location.country}.` : 'Search a city to view live weather.'}</p></div><SearchBar onSearch={searchCity} /></div>
        <CurrentWeather weather={weather} unit={unit} status={status} error={error} />
        <div className="forecast-grid"><HourlyForecast weather={weather} unit={unit} /><FiveDayForecast weather={weather} unit={unit} /></div>
        <CitySummaries unit={unit} />
        <footer>Weatherly <span>·</span> Current conditions and forecast panels use live data; other-city cards remain sample data.</footer>
      </main>
    </div>
  );
}
