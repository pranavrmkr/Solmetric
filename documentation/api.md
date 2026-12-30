# HTTP API

Run FastAPI from the repository root. The [OpenAPI schema](http://127.0.0.1:8000/openapi.json) specifies all validation bounds and defaults. No accounts are needed for local use.

| Request | Response |
| --- | --- |
| GET /api/health | Process readiness only |
| GET /api/search?q=600001 | Indian location matches with name, lat and lon. Submit explicitly, never autocomplete |
| POST /api/assess | Solar, cleaning and financial report from the request below |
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

## Output

- `kw` is DC kWp. `monthly` lists year-one AC kWh from January through December. `climate.sun` lists horizontal peak sun hours. `grid` and `air` describe the returned centres and interpolated hours.
- `financial` holds the expected case. `annual` and `cumulative` start at year zero with negative equity. `scenarios` contains sensitivity projections. `alternatives` lists the best eligible maintenance method for each capacity.
- `cleaning` includes candidate intervals, annual litres, rupee costs and recovered kWh relative to rain alone. `delta` is incremental NPV. `dust` contains daily transmission losses in percent. `forecast` uses Indian local dates and rain in mm.
- Missing PM produces null air and empty dust and strategy lists. Treat generation as unadjusted in that case. A null payback or IRR means the model found no value in its search range. A missing forecast disables weather advice.

Invalid inputs or no affordable panel return HTTP 422. Unavailable historical weather or search returns 503. Retry network errors later. No fabricated readings are substituted.
