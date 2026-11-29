import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import WeatherApp from './WeatherApp.jsx';

const currentTime = Math.floor(Date.UTC(2026, 10, 25, 7, 5) / 1_000);

function makeWeather(city) {
  const countryByCity = { Ndola: ['ZM', 'Zambia'], Lusaka: ['ZM', 'Zambia'], Tokyo: ['JP', 'Japan'], Springfield: ['US', 'United States'], 'New York': ['US', 'United States'], London: ['GB', 'United Kingdom'] };
  const [countryCode, country] = countryByCity[city] ?? ['XX', 'Unknown'];
  const timezoneOffset = city === 'Ndola' ? 7_200 : 32_400;
  return {
    location: { name: city, countryCode, country, state: city === 'Ndola' ? 'Copperbelt' : null, timezoneOffset },
    fetchedAt: currentTime,
    current: { observedAt: currentTime, temperature: 18, feelsLike: 17, description: 'broken clouds', icon: '04d', windSpeed: 2.1, humidity: 62, visibility: 10_000 },
    today: { localDate: '2026-11-25', high: 24, low: 13 },
    forecast: Array.from({ length: 40 }, (_, index) => ({
      time: currentTime + (index + 1) * 10_800,
      temperature: 19 + (index % 6),
      tempMin: 15 + (index % 6),
      tempMax: 24 + (index % 6),
      description: ['clouds', 'clear sky', 'clouds', 'light rain'][index % 4],
      icon: ['04d', '01d', '04d', '10d'][index % 4],
      windSpeed: 2 - index / 100,
      precipitationProbability: index % 4 === 3 ? 0.2 : 0,
    })),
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
    expect(document.querySelectorAll('.hour-item')).toHaveLength(8);
    expect([...document.querySelectorAll('.hour-date')].map((node) => node.textContent)).toContain('Nov 26');
    expect(document.querySelectorAll('.day-row')).toHaveLength(5);
    expect(document.querySelector('.day-list')?.textContent).toContain('Today');
    expect(document.querySelector('footer')?.textContent).toContain('Last successful update: 9:05 AM local time');
  });

  it('announces a loading state while the default weather request is pending', async () => {
    let resolveDefault;
    vi.stubGlobal('fetch', vi.fn((input) => {
      const url = new URL(input, 'http://localhost');
      const city = url.searchParams.get('city') || 'Ndola';
      if (city === 'Ndola') {
        return new Promise((resolve) => { resolveDefault = resolve; });
      }
      return Promise.resolve({ ok: true, json: async () => makeWeather(city) });
    }));
    render(<WeatherApp />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading live weather');
    expect(document.querySelector('.loading-indicator')).toBeInTheDocument();
    resolveDefault({ ok: true, json: async () => makeWeather('Ndola') });
    expect(await screen.findByRole('heading', { name: 'Ndola' })).toBeInTheDocument();
  });

  it('converts live values when the temperature unit changes', async () => {
    mockFetch();
    render(<WeatherApp />);

    await screen.findByRole('heading', { name: 'Ndola' });
    fireEvent.click(screen.getByRole('button', { name: '°F' }));

    expect(document.querySelector('.temperature')?.textContent).toBe('64°F');
    expect(await screen.findByText('4.7 mph')).toBeInTheDocument();
    expect(document.querySelector('.high-low')?.textContent).toContain('75°F');
    expect(document.querySelector('.high-low')?.textContent).toContain('55°F');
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

  it('does not request weather when the search field is empty', async () => {
    mockFetch();
    render(<WeatherApp />);

    await screen.findByRole('heading', { name: 'Ndola' });
    await screen.findByRole('heading', { name: 'Lusaka', level: 3 });
    const requestCount = globalThis.fetch.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: 'Search city' }));

    expect(globalThis.fetch).toHaveBeenCalledTimes(requestCount);
    expect(screen.getByRole('heading', { name: 'Ndola' })).toBeInTheDocument();
  });

  it('requires a choice when geocoding returns multiple same-name cities', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input) => {
      const url = new URL(input, 'http://localhost');
      const city = url.searchParams.get('city') || 'Ndola';
      if (city === 'Springfield') {
        return {
          status: 409,
          ok: false,
          json: async () => ({
            message: 'Several locations match that city. Choose one to continue.',
            locations: [
              { name: 'Springfield', countryCode: 'US', country: 'United States', state: 'Illinois', latitude: 39.8, longitude: -89.6 },
              { name: 'Springfield', countryCode: 'US', country: 'United States', state: 'Missouri', latitude: 37.2, longitude: -93.3 },
            ],
          }),
        };
      }
      const selectedCity = url.searchParams.get('name') || city;
      return { ok: true, json: async () => makeWeather(selectedCity) };
    }));
    render(<WeatherApp />);

    await screen.findByRole('heading', { name: 'Ndola' });
    fireEvent.change(screen.getByRole('textbox', { name: 'Search for a city' }), { target: { value: 'Springfield' } });
    fireEvent.click(screen.getByRole('button', { name: 'Search city' }));

    fireEvent.click(await screen.findByRole('button', { name: /Springfield.*Illinois/ }));

    expect(await screen.findByRole('heading', { name: 'Springfield', level: 1 })).toBeInTheDocument();
    expect(globalThis.fetch).toHaveBeenCalledWith(expect.stringContaining('lat=39.8'), expect.any(Object));
  });

  it('does not keep the previous city visible after an unknown-city search fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input) => {
      const url = new URL(input, 'http://localhost');
      const city = url.searchParams.get('city') || 'Ndola';
      if (city === 'Atlantis') return { ok: false, json: async () => ({ message: 'No matching city was found.' }) };
      return { ok: true, json: async () => makeWeather(city) };
    }));
    render(<WeatherApp />);

    await screen.findByRole('heading', { name: 'Ndola' });
    fireEvent.change(screen.getByRole('textbox', { name: 'Search for a city' }), { target: { value: 'Atlantis' } });
    fireEvent.click(screen.getByRole('button', { name: 'Search city' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No matching city was found.');
    expect(screen.queryByRole('heading', { name: 'Ndola', level: 1 })).not.toBeInTheDocument();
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

  it('shows unavailable daily extrema instead of inventing forecast values', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input) => {
      const url = new URL(input, 'http://localhost');
      const result = makeWeather(url.searchParams.get('city') || 'Ndola');
      result.today = { ...result.today, high: null, low: null };
      return { ok: true, json: async () => result };
    }));
    render(<WeatherApp />);

    await screen.findByRole('heading', { name: 'Ndola' });

    expect(document.querySelector('.high-low')?.textContent).toContain('Unavailable');
  });

  it('does not request new weather when switching temperature units', async () => {
    mockFetch();
    render(<WeatherApp />);

    await screen.findByRole('heading', { name: 'Ndola' });
    await screen.findByRole('heading', { name: 'Lusaka', level: 3 });
    const requestCount = globalThis.fetch.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: '°F' }));

    expect(globalThis.fetch).toHaveBeenCalledTimes(requestCount);
  });
});
