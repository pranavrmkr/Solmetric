# HTTP API

Run FastAPI from the repository root. The [OpenAPI schema](http://127.0.0.1:8000/openapi.json) specifies all validation bounds and defaults. No accounts are needed for local use.

| Request | Response |
| --- | --- |
| GET /api/health | Process readiness only |
| GET /api/search?q=600001 | Indian location matches with name, lat and lon. Submit explicitly, never autocomplete |
| POST /api/assess | Solar, cleaning and financial report from the request below |
| POST /api/quotes | Two fixed-size proposals for one household, with cleaning, financing, support, payback and NPV |
| POST /api/compare | Same input. Independent NASA POWER and PVGIS comparisons, each nullable during outages |
| GET /api/geography | Flags for configured Google providers |
| POST /api/geography | Exact lat and lon only. Returns available site context with no-store. Absent means disabled, null means unavailable |

## Tamil Nadu search

Use `GET /api/search?q=Pollachi%2C%20TN` to look up a place by its English spelling. For repeated names, include the district as in `Sivagiri, Erode, Tamil Nadu`. Confirm the pin. Local matches with an explicit state bypass Nominatim. Other queries request up to five Nominatim matches before falling back to the local directory on empty results or an outage. PIN codes and street addresses depend on the external service.

## Minimal assessment

```sh
curl -X POST http://127.0.0.1:8000/api/assess -H 'Content-Type: application/json' -d '{"lat":13.0827,"lon":80.2707,"area":50,"usage":400}'
```

`area` is usable m². `usage` is monthly kWh, or INR per month with `mode` set to `bill`. The geographical bounds are a coarse India bounding box. Confirm the site on the map. A zero budget means uncapped. The client and server use the same field names. Percentages use 0–100 units. A loan of 50 means half the net investment.

## Tamil Nadu billing

For a home, add `"provider":"TNPDCL","slabs":true,"metering":"net","sanctioned_load":4` to the body. Load is in kW and zero means unknown. Commercial LT V uses `"property":"Commercial","metering":"feed_in"`. Homes may also select feed-in. API clients that omit the plan retain flat pricing and `"metering":"custom"`. Use monthly energy charges alone for bill inversion. Enter kWh when the bill is zero or falls between bands.

The form sends `subsidy: true` only after affirmative application, connection and vendor answers. The API treats this flag as the caller’s eligibility assumption. Use `special_category: true` for eligible regions outside TNPDCL. Individual homes can add `tn_subsidy` with TNPDCL net metering and central assistance. For a PM Surya Ghar loan scenario set `scheme_loan: true` and `loan: 0`. This replaces manual financing with the modelled bank terms for designs through 3 kWp and cash above that size.

For a housing society use `"property":"Housing society","slabs":false,"metering":"custom"` with common meter prices. With central assistance provide `society_homes` and the combined capacity of residents’ panels in `resident_kw`. See [conditions and pricing](tariffs.md).

Reports and quotes split `centralSupport` and `stateSupport`. Each financial case reports first-year `network` in rupees and `lapsed` in kWh. The `billSavings` total includes export credits and deducts network fees. Unchanged fixed charges are excluded.

## Output

- The UI sends monthly `usage` after dividing by the selected number of months. Inactive values, rate-source text and meter intervals never enter the model. Search matches may include a separate `locality` for sharing.
- `sensitivity` uses a second self-use assumption at the selected size. `bestKw` and `bestNpv` describe the best option across all sizes under that assumption. `withoutSubsidy` holds the same size and cleaning plan fixed when support is enabled.
- Each scenario includes first-year energy charges before solar, remaining energy charges, export credit and loan payment. Each alternative includes investment, equity and simple payback.

For `/api/quotes`, send an object with `profile` equal to the assessment body and `quotes` containing exactly two objects such as `{"kw":4,"total":240000,"maintenance":2400}`. Total is the written price including tax before support. Annual maintenance excludes cleaning. Both offers must fit the roof. Offers over budget remain visible. Prices and upkeep use the standard per-kWp bounds. Results preserve input order.

- `kw` is DC kWp. `monthly` lists year-one AC kWh from January through December. `climate.sun` lists horizontal peak sun hours. `grid` and `air` describe the returned centres and interpolated hours.
- `financial` holds the expected case. `annual` and `cumulative` start at year zero with negative equity. `scenarios` contains sensitivity projections. `alternatives` lists the best eligible maintenance method for each capacity.
- `cleaning` includes candidate intervals, annual litres, rupee costs and recovered kWh relative to rain alone. `delta` is incremental NPV. `dust` contains daily transmission losses in percent. `forecast` uses Indian local dates and rain in mm.
- Missing PM produces null air and empty dust and strategy lists. Treat generation as unadjusted in that case. A null payback or IRR means the model found no value in its search range. A missing forecast disables weather advice.

Invalid inputs or no affordable panel return HTTP 422. Unavailable historical weather or search returns 503. Retry network errors later. No fabricated readings are substituted.
