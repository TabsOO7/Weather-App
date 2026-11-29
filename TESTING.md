# Testing record

Recorded 29 November 2026. Automated application tests use controlled API fixtures; they do not call OpenWeather.

| Test case | Expected result | Actual result | Status |
|---|---|---|---|
| Default location | Requests and displays Ndola weather | Covered by the default dashboard test | PASS |
| Loading state | Announces loading and shows an indicator | Covered by the loading accessibility test | PASS |
| City search | Replaces the selected location | Covered by the search test | PASS |
| Empty search | Does not issue a request | Covered by the empty-search test | PASS |
| Ambiguous city | Offers geocoded choices | Covered by the ambiguous-search test | PASS |
| Unknown city | Shows an error and clears previous weather | Covered by the unknown-city test | PASS |
| Provider error and retry | Shows an understandable error and permits retry | Covered by the retry test | PASS |
| Hourly forecast | Shows the next eight available records in chronological order, including across midnight | Covered by forecast helper and dashboard tests | PASS |
| Five-day forecast | Shows five local dates starting today | Covered by forecast helper and dashboard tests | PASS |
| Daily representative condition and extrema | Uses the frequent condition and forecast sample temperatures | Covered by the forecast aggregation test | PASS |
| Missing today's extrema | Shows Unavailable instead of fabricated values | Covered by the missing-extrema UI test | PASS |
| Temperature conversion | Includes 0 C = 32 F and 100 C = 212 F | Covered by unit formatting tests | PASS |
| Unit switch | Updates display without another request | Covered by the unit-switch test | PASS |
| Timezone formatting | Uses the selected city's offset | Covered by time formatting tests | PASS |
| Vercel production configuration | Vercel build settings are valid JSON and Vite build succeeds | `vercel.json` parsed; production build succeeded | PASS |
| App shell | Local Vite serves the React document | Previously returned HTTP 200 with the root element | PASS |
| Automated suite | All automated checks pass | `npm test -- --reporter=dot`: 3 files, 25 tests passed | PASS |
| Production build | Vite creates frontend assets | `npm run build` succeeded on 29 November 2026 | PASS |
| Live OpenWeather API | Returns real Ndola data | Configured local request returned `WEATHER_PROVIDER_UNAVAILABLE`; direct provider request failed before an HTTP status was received | FAIL / UNVERIFIED |
| Desktop/mobile overflow | No horizontal overflow at target viewports | Browser viewport inspection is not available in this environment | NOT RUN |
| Genuine screenshots | Desktop and mobile screenshots are saved | No browser screenshot has been captured | NOT RUN |
| Public deployment | Page and weather API are usable without Vercel sign-in | Prior check redirected to Vercel SSO; later checks timed out before an HTTP status | NOT VERIFIED |
| Secret absent from built bundle | Exact local key is not in built assets | Exact-value scan found no match; variable name and provider app-id query were also absent | PASS |
| Secret absent from Git | Local key is not in repository history | Scanned 143 Git blobs; no exact-value match. `.env.local` is ignored and untracked | PASS |

The live API and deployment checks must be repeated when outbound provider connectivity and public deployment access are available. Do not treat fixture-based tests as proof of live API behavior.
