# Weatherly

A responsive React and Vite weather dashboard powered by OpenWeather. The app opens on Ndola, Zambia, supports city searches with a choice list for ambiguous names, and displays live current conditions, the next eight three-hour forecast entries, five local forecast dates starting today, and weather for Lusaka, London, and New York.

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

- `api/weather.js` — server-side geocoding, ambiguous-location choices, current conditions, and five-day forecast requests with local-day highs and lows.
- `src/WeatherApp.jsx` — page state, default Ndola weather, city searches, and additional-city loading.
- `src/components/` — reusable header, search, current conditions, forecasts, city cards, and section title components.
- `src/lib/weatherFormatting.js` — local-time, unit-conversion, and forecast grouping helpers.
- `src/styles.css` — global visual system and responsive desktop/mobile layouts.
- `src/main.jsx` — React entry point.
- `vite.config.js` — Vite setup and local middleware for the server-side weather function.
- `index.html` — Vite document shell and page metadata.

The API endpoint uses OpenWeather's Geocoding, Current Weather, and 5 Day / 3 Hour Forecast APIs. Forecast timestamps are shifted using the selected location's timezone offset before being formatted or grouped, so device timezone does not affect displayed dates. The hourly panel sorts upcoming forecast records and shows the next eight, including entries after midnight when necessary. Daily rows group the 3-hour samples into five distinct local calendar dates beginning today; each day's high and low are the maximum and minimum sample temperatures. The displayed condition is the most frequent description that day, with the earliest occurrence breaking ties. A day with fewer than eight samples is marked partial. Today's estimated high and low use only today's forecast sample temperatures; current-moment `temp_min` and `temp_max` are not used. Missing daily extremes display as unavailable. A city search with several matches asks the user to choose a geocoded location before loading its weather.
