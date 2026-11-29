# Weatherly

A responsive React and Vite weather dashboard powered by OpenWeather. The app opens on Ndola, Zambia, supports city searches, and displays live current conditions, the upcoming 24 hours, a five-day forecast, and weather for New York, London, and Tokyo.

## Run locally

```sh
npm install
```

Copy `.env.example` to `.env.local` and set `OPENWEATHER_API_KEY` in `.env.local`. Keep the real key in this local, git-ignored file; do not commit it or expose it in client code. The same key must be set as a server-side environment variable in the Vercel project for a deployed app.

Run locally with:

```sh
npm run dev
```

Run the automated checks with `npm test` and create a production build with `npm run build`.

The OpenWeather key is only read by `api/weather.js`. Vite's development middleware invokes that same handler locally, while Vercel serves it as a serverless function after deployment.

## Project structure

- `api/weather.js` — server-side geocoding, current conditions, and five-day forecast requests with local-day highs and lows.
- `src/WeatherApp.jsx` — page state, default Ndola weather, city searches, and additional-city loading.
- `src/components/` — reusable header, search, current conditions, forecasts, city cards, and section title components.
- `src/lib/weatherFormatting.js` — local-time, unit-conversion, and forecast grouping helpers.
- `src/styles.css` — global visual system and responsive desktop/mobile layouts.
- `src/main.jsx` — React entry point.
- `vite.config.js` — Vite setup and local middleware for the server-side weather function.
- `index.html` — Vite document shell and page metadata.

The API endpoint uses OpenWeather's Geocoding, Current Weather, and 5 Day / 3 Hour Forecast APIs. Today's estimated high and low are derived from the forecast temperatures for the location's local calendar date; the provider's current-moment `temp_min` and `temp_max` values are not used as daily extrema.
