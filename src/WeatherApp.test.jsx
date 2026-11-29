import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import WeatherApp from './WeatherApp.jsx';

const currentTime = Math.floor(Date.UTC(2026, 10, 25, 7, 5) / 1_000);

function makeWeather(city) {
  const countryByCity = { Ndola: ['ZM', 'Zambia'], Tokyo: ['JP', 'Japan'], 'New York': ['US', 'United States'], London: ['GB', 'United Kingdom'] };
  const [countryCode, country] = countryByCity[city] ?? ['XX', 'Unknown'];
  const timezoneOffset = city === 'Ndola' ? 7_200 : 32_400;
  return {
    location: { name: city, countryCode, country, state: city === 'Ndola' ? 'Copperbelt' : null, timezoneOffset },
    current: { observedAt: currentTime, temperature: 18, feelsLike: 17, description: 'broken clouds', icon: '04d', windSpeed: 2.1, humidity: 62, visibility: 10_000 },
    today: { localDate: '2026-11-25', high: 24, low: 13 },
    forecast: [
      { time: currentTime + 3_600, temperature: 19, description: 'clouds', icon: '04d', windSpeed: 2, precipitationProbability: 0.1 },
      { time: currentTime + 10_800, temperature: 22, description: 'clear sky', icon: '01d', windSpeed: 1.7, precipitationProbability: 0 },
      { time: currentTime + 86_400, temperature: 20, description: 'clear sky', icon: '01d', windSpeed: 1.4, precipitationProbability: 0 },
    ],
  };
}

function mockFetch() {
  vi.stubGlobal('fetch', vi.fn(async (input) => {
    const url = new URL(input, 'http://localhost');
    const city = url.searchParams.get('city') || 'Ndola';
    return { ok: true, json: async () => makeWeather(city) };
  }));
}

afterEach(() => vi.unstubAllGlobals());

describe('WeatherApp', () => {
  it('loads Ndola current conditions and live forecasts by default', async () => {
    mockFetch();
    render(<WeatherApp />);

    expect(await screen.findByRole('heading', { name: 'Ndola' })).toBeInTheDocument();
    expect(document.querySelector('.temperature')?.textContent).toBe('18°C');
    expect(document.querySelector('.high-low')?.textContent).toContain('24°C');
    expect(await screen.findByText('2.1 m/s')).toBeInTheDocument();
    expect(document.querySelector('.date-line')?.textContent).toContain('9:05 AM');
  });

  it('converts live values when the temperature unit changes', async () => {
    mockFetch();
    render(<WeatherApp />);

    await screen.findByRole('heading', { name: 'Ndola' });
    fireEvent.click(screen.getByRole('button', { name: '°F' }));

    expect(document.querySelector('.temperature')?.textContent).toBe('64°F');
    expect(await screen.findByText('4.7 mph')).toBeInTheDocument();
  });

  it('submits a city search and replaces the selected location with its live result', async () => {
    mockFetch();
    render(<WeatherApp />);

    const input = screen.getByRole('textbox', { name: 'Search for a city' });
    fireEvent.change(input, { target: { value: 'Tokyo' } });
    fireEvent.click(screen.getByRole('button', { name: 'Search city' }));

    expect(await screen.findByRole('heading', { name: 'Tokyo', level: 1 })).toBeInTheDocument();
    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalledWith('/api/weather?city=Tokyo', expect.any(Object)));
  });

  it('shows provider errors and retries the selected city on request', async () => {
    const ndolaRequests = { count: 0 };
    vi.stubGlobal('fetch', vi.fn(async (input) => {
      const url = new URL(input, 'http://localhost');
      const city = url.searchParams.get('city') || 'Ndola';
      if (city === 'Ndola' && ndolaRequests.count++ === 0) {
        return { ok: false, json: async () => ({ message: 'Weather data is temporarily unavailable.' }) };
      }
      return { ok: true, json: async () => makeWeather(city) };
    }));
    render(<WeatherApp />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Weather data is temporarily unavailable.');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: 'Ndola' })).toBeInTheDocument();
    expect(ndolaRequests.count).toBe(2);
  });
});
