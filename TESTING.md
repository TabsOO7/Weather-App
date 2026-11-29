# Testing record

Recorded 29 November 2026. Automated tests use controlled fixtures. Live API and browser checks are recorded separately.

| Test case | Expected result | Actual result | Status |
|---|---|---|---|
| Default location | Requests Ndola, Zambia | Covered by dashboard test and verified against live API | PASS |
| Loading state | Announces loading and shows an indicator | Covered by accessibility test | PASS |
| Search and ambiguity | Replaces city or offers choices when needed | Covered by search tests; Chrome search for London displayed geocoded choices | PASS |
| Unknown city and retry | Clears stale data, shows an error, and offers retry | Covered by application tests; Chrome rendered the unknown-city error and retry button | PASS |
| Hourly forecast | Shows next eight chronological available records across midnight | Covered by forecast and dashboard tests | PASS |
| Midnight date label | Shows the selected city's date on forecast entries after midnight | Formatting and dashboard tests verify the local date label | PASS |
| Five-day forecast | Shows five local dates starting today | Covered by forecast aggregation and dashboard tests | PASS |
| Daily condition/extrema | Uses most frequent condition and forecast-entry `temp_min`/`temp_max` | Covered by forecast aggregation test with deliberately different `temp` values; local API response inspected | PASS |
| Missing today's extrema | Shows Unavailable rather than invented values | Covered by missing-extrema UI test | PASS |
| Celsius/Fahrenheit | Includes 0 C = 32 F and 100 C = 212 F | Covered by unit tests; browser switch displayed 86 F without a new weather request | PASS |
| City timezone | Uses the selected city's offset | Covered by formatting tests; live responses include city timezone offsets | PASS |
| Last successful update | Shows update time in selected city local time | Backend returns `fetchedAt`; dashboard test verifies local footer time | PASS |
| Unit/API error handling | Sanitizes provider failures and rate limits | Covered by endpoint tests for auth failure, rate limiting, timeout, and network errors | PASS |
| Local live API | Returns real data for all four required cities | With host system CA enabled, Ndola, Lusaka, London, and New York (New York State) returned current data and 40 forecast records | PASS |
| Public site and API | Accessible without Vercel sign-in and serves the final live data schema | Earlier production revision returned HTTP 200 and 40 records for all four cities. Vercel reports the latest build completed, but direct requests to recheck the new `fetchedAt` and forecast min/max fields timed out from this environment | PARTIAL |
| Mobile page overflow | No horizontal page overflow at mobile width | Chrome DevTools measured 390 px viewport, 375 px document scroll width; hourly forecast scrolls within its panel | PASS |
| Screenshots | Genuine desktop, mobile, unit, search, and error evidence | Captured under `docs/screenshots/` | PASS |
| Automated suite | All tests pass | `npm test -- --reporter=dot`: 3 files, 31 tests passed | PASS |
| Production build | Vite creates production assets | `npm run build` succeeded on 29 November 2026 | PASS |
| Vercel configuration | Build settings are valid | `vercel.json` parses and defines Vite build command/output directory | PASS |
| Key absent from bundle | Exact local key is not in frontend assets | Exact-value scan found no match; key variable name and `appid` query are also absent | PASS |
| Key absent from repository | Local key is not committed | Scanned 143 Git blobs; no exact-value match. `.env.local` is ignored and untracked | PASS |

The browser screenshots are genuine local application captures using live weather responses. The unit, search, and error captures show the interface state at the time of capture.
