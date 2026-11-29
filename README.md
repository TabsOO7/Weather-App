# Weatherly

A responsive weather dashboard built for the Web Development practical assignment. It opens on Ndola, Zambia and uses OpenWeather data for current conditions, forecasts, search results, and summaries for Lusaka, London, and New York.

## Student details

- Student name: **[Enter your name]**
- Student ID: **[Enter your student ID]**

## Features

- Current conditions, local clock, wind speed, and today's forecast-sample high and low.
- The next eight available three-hour forecast samples, including samples after midnight.
- Five distinct local forecast dates beginning today, with partial-day labels.
- City search using geocoding; when a query has multiple matches, select the country/region result.
- Three additional city summaries: Lusaka (Zambia), London (United Kingdom), and New York (United States).
- Celsius/Fahrenheit display conversion without another weather request.
- Loading, retry, unavailable-data, and API/network error states.
- Keyboard-operable controls and responsive desktop/mobile layout.

## Technology

React, JavaScript, Vite, CSS, OpenWeather Geocoding API, Current Weather API, and 5 Day / 3 Hour Forecast API. The API integration is a server-side Vercel function; no database, login, or client-side API key is used.

## Run locally

Requirements: Node.js and npm.

```sh
npm install
```

Copy `.env.example` to `.env.local` and set a valid OpenWeather API key in `.env.local`:

```text
OPENWEATHER_API_KEY=your_key_here
```

Keep the key in this ignored local file and never commit it. Vite loads it only into the local server process; `api/weather.js` reads it on the server. For Vercel, configure the same variable in the project's server environment settings. Frontend variables are public, so the key is deliberately not prefixed with `VITE_`.

Start the local development server:

```sh
npm run dev
```

Run checks and build the production frontend:

```sh
npm test
npm run build
```

## Forecast and timezone method

The server resolves the default or searched location into coordinates, then requests current weather and the five-day/three-hour forecast. The function returns the location timezone offset supplied by OpenWeather. Forecast Unix timestamps are shifted by that offset for local clock formatting and calendar-date grouping; grouping does not depend on the computer's timezone.

Hourly forecast entries are sorted by timestamp, filtered to future samples, and the next eight available records are shown. The five-day view groups forecast samples by local calendar date and displays the first five dates starting today. Each day's high and low are the maximum and minimum of its available forecast `main.temp` samples. The displayed condition is the most frequent condition description; ties use the earliest occurrence. Days with fewer than eight three-hour records are marked partial. Today's high and low use today's forecast samples only. The current-weather endpoint's `temp_min` and `temp_max` are intentionally not treated as the day's forecast extremes. If no sample exists for today, the UI shows â€œUnavailableâ€.

Temperature values are retained in Celsius from the API and converted for display (`F = C Ã— 9/5 + 32`). Changing units does not trigger another request. Wind is returned in metres per second and displayed with `m/s`.

## Project structure

- `api/weather.js` â€” server-side OpenWeather requests, validation, response normalization, and errors.
- `src/WeatherApp.jsx` â€” selected location, search, units, loading/errors, and city summaries.
- `src/components/` â€” reusable weather, forecast, search, and location-choice UI.
- `src/lib/weatherFormatting.js` â€” conversions, timezone-aware labels, and forecast helpers.
- `src/styles.css`, `src/responsive.css`, and component CSS â€” visual system and responsive styling.
- `vite.config.js` â€” Vite setup and local middleware that invokes the same server handler.
- `.env.example` â€” required environment variable name only; it contains no credential.

## Testing

Vitest and React Testing Library cover forecast selection/grouping, unit conversion, default city, eight hourly items, five daily rows, search, ambiguous and unknown locations, stale-data clearing, retry, unavailable extremes, and accessible loading state. See [TESTING.md](TESTING.md) for the latest recorded results. These automated checks use controlled fixtures; they do not substitute for a live OpenWeather or deployed-site check.

## Screenshots

Screenshots of the real running application will be stored under `docs/screenshots/` and linked here after browser capture. No screenshot has been added yet.

## Known limitations

- Live API behavior requires a valid OpenWeather API key and network access.
- OpenWeather forecast coverage is limited to the provider's returned three-hour samples; partial local days are explicitly labelled.
- API access, quotas, and available data depend on the provider account and plan.
- The project is not yet confirmed deployed. Live URL: **[Pending deployment]**.

## Attribution and AI assistance

Weather data and weather icon codes are provided by OpenWeather. The interface uses Unicode weather symbols and CSS; no third-party image assets are currently bundled. AI assistance was used during implementation and documentation; the student should review and understand the code before submission and disclose assistance according to university rules.

## Repository and deployment

- GitHub repository: https://github.com/TabsOO7/Weather-App
- Live application: **[Pending deployment]**
