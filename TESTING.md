# Testing record

Last recorded automated run: 29 November 2026 (local environment). These UI tests use controlled API fixtures and verify application behavior without calling OpenWeather.

| Test case | Expected result | Actual result | Status |
|---|---|---|---|
| Default location | Shows Ndola and requests current/forecast data | Covered by `loads Ndola current conditions and live forecasts by default` | PASS |
| Loading state | Announces loading and displays an indicator | Covered by `announces a loading state while the default weather request is pending` | PASS |
| City search | Replaces selected location with the search result | Covered by `submits a city search and replaces the selected location with its live result` | PASS |
| Empty search | Does not issue a weather request | Covered by `does not request weather when the search field is empty` | PASS |
| Ambiguous city | Offers geocoded location choices | Covered by `requires a choice when geocoding returns multiple same-name cities` | PASS |
| Unknown city | Shows an error and clears prior city weather | Covered by `does not keep the previous city visible after an unknown-city search fails` | PASS |
| Provider failure and retry | Displays the failure and allows retry | Covered by `shows provider errors and retries the selected city on request` | PASS |
| Hourly forecast | Shows next eight chronological available entries across midnight | Covered by `selects the next eight forecast points in chronological order across midnight` and dashboard test | PASS |
| Five-day forecast | Displays five distinct dates beginning today | Covered by forecast grouping and dashboard test | PASS |
| Daily condition and extrema | Uses frequent condition and forecast sample temperatures | Covered by `groups five dates starting today, uses the most frequent condition, and derives daily extrema from samples` | PASS |
| Unavailable high/low | Displays unavailable where today's samples are absent | Covered by `shows unavailable daily extrema instead of inventing forecast values` | PASS |
| Celsius/Fahrenheit | Converts 0°C to 32°F and 100°C to 212°F; labels units correctly | Covered by formatting tests | PASS |
| Unit change requests | Changing units does not refetch weather | Covered by `does not request new weather when switching temperature units` | PASS |
| Timezone formatting | Uses selected city offset for current and forecast labels | Covered by current and forecast timezone formatting tests | PASS |
| Production build | Vite creates the production bundle | `npm run build` completed successfully | PASS |
| Live OpenWeather integration | Real API data is returned with a valid key | No `.env.local` key is configured; live provider call not run | NOT RUN |
| Mobile and desktop browser layout | No horizontal overflow at representative viewport sizes | No browser executable is available in this environment; automated viewport inspection not run | NOT RUN |
| Screenshots | Genuine desktop/mobile screenshots are saved and linked | Browser capture has not been performed | NOT RUN |
| Deployed application | Public site and production API work outside local environment | Deployment has not been configured or verified | NOT RUN |
| Public bundle secret scan | No OpenWeather key is in generated frontend files | Key is server-only by implementation; no local key existed during build. Manual bundle scan still needed after credential setup | NOT RUN |

Command results for the latest code before this document change:

```text
npm test -- --reporter=dot
Test Files  3 passed (3)
Tests       25 passed (25)

npm run build
Vite production build completed successfully
```

Run the automated suite and production build again after making application changes. Record actual results here; do not mark the live-provider, viewport, screenshot, or deployment checks passed until performed.

| Local app shell | Vite serves the React document | `http://127.0.0.1:5173/` returned HTTP 200 and included the React root element | PASS |
| Missing API key | API returns an understandable configuration error | Local `/api/weather?city=Ndola` returned HTTP 503 with `WEATHER_SERVICE_NOT_CONFIGURED`; no weather values were fabricated | PASS |
