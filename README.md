# Weatherly

A responsive React weather dashboard for the Web Development practical assignment. The default location is Ndola, Zambia. Weather data is requested through a server-side OpenWeather function.

## Student details

- Student name: **[Enter your name]**
- Student ID: **[Enter your student ID]**

## Features

- Current conditions, local observation time, wind speed, and today's forecast-sample high and low.
- The next eight available three-hour forecast entries, including entries after midnight.
- Five distinct local forecast dates beginning today, with partial-coverage labels.
- City search with geocoding and a selection list for ambiguous matches.
- Current-weather summaries for Lusaka, London, and New York.
- Celsius/Fahrenheit display conversion without refetching data.
- Loading, retry, missing-data, and provider error states.
- Responsive layouts and keyboard-operable controls.

## Technology

React, JavaScript, Vite, CSS, OpenWeather Geocoding API, Current Weather API, and 5 Day / 3 Hour Forecast API. Weather requests are handled by `api/weather.js`. The project has no database or login system.

## Local setup

Requirements: Node.js and npm.

```sh
npm install
```

Copy `.env.example` to `.env.local` and configure `OPENWEATHER_API_KEY` in that ignored local file. Do not commit the key. Vite loads it into the local server process; `api/weather.js` reads it server-side. The key is not exposed through a `VITE_` variable.

```sh
npm run dev
```

Run tests and make a production build:

```sh
npm test
npm run build
```

`vite.config.js` connects the local `/api/weather` route to the same handler used by the Vercel function. `vercel.json` selects the Vite framework, build command, and `dist` output directory.

## Forecast aggregation and timezones

The server geocodes the requested location, then loads current weather and five-day/three-hour forecast data. It returns the selected city's timezone offset. Forecast timestamps are shifted by that offset before clock formatting and local calendar-day grouping, so the device timezone does not determine forecast dates.

Hourly forecast records are sorted chronologically, future records are selected, and the next eight available records are displayed. Daily records are grouped by local calendar date; the first five dates beginning today are shown. Daily highs and lows are the maximum and minimum available forecast `main.temp` samples. The representative condition is the most frequent description for the day; the earliest occurrence breaks ties. A date with fewer than eight samples is marked partial. Today's high and low use today's forecast samples only. Current-weather `temp_min` and `temp_max` are not used as daily extremes. If today's forecast samples are missing, the interface shows `Unavailable`.

Temperatures are stored in Celsius and converted for display using `F = C * 9/5 + 32`. Unit changes do not fetch weather again. Wind speed is supplied and displayed in metres per second (`m/s`).

## Project structure

- `api/weather.js` - server-side OpenWeather requests, input validation, normalized data, and errors.
- `src/WeatherApp.jsx` - selected location, city search, units, loading/error state, and city summaries.
- `src/components/` - reusable current weather, forecast, search, and location-choice components.
- `src/lib/weatherFormatting.js` - temperature conversion, timezone labels, and forecast aggregation.
- `src/styles.css`, `src/responsive.css`, and component CSS - visual system and responsive layout.
- `vite.config.js` - Vite configuration and local server-function adapter.
- `vercel.json` - Vercel build settings.
- `.env.example` - environment variable name only; no credential.

## Testing and known limitations

See [TESTING.md](TESTING.md) for actual automated and manual check results. The automated suite uses fixtures; live API checks are recorded separately. The deployment URL responds publicly and the Ndola and Lusaka API routes return live data. London and New York in the deployed revision still require a city-resolution update. Browser-based viewport checks and genuine screenshots have not been completed.

## Screenshots

Captured from the running local application with live weather data:

![Desktop dashboard](docs/screenshots/desktop.png)

![Mobile dashboard](docs/screenshots/mobile.png)

![Fahrenheit unit selected on mobile](docs/screenshots/fahrenheit-mobile.png)

![Ambiguous city search choices](docs/screenshots/city-search-choices.png)

![Unknown city error and retry state](docs/screenshots/error-mobile.png)

## Attribution and AI assistance

Weather data and weather icon codes are provided by OpenWeather. The interface uses Unicode symbols and CSS; no third-party image assets are bundled. AI assistance was used during implementation and documentation. Review the code and follow university rules for disclosing AI assistance.

## Repository and deployment

- GitHub: https://github.com/TabsOO7/Weather-App
- Vercel deployment URL supplied for verification: https://weather-app-seven-eosin-14.vercel.app/
- Deployment status: **Public page verified; Ndola and Lusaka live API verified; London/New York geocoding fix is being deployed.**
