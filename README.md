# Solmetric

Solmetric is a rooftop solar feasibility planner for Indian households and small businesses, starting with Tamil Nadu. Enter a location, usable roof area and consumption. Compare system sizes and cleaning plans, inspect a 25-year projection, save reports in the browser or download a PDF.

[Desktop homepage](documentation/homepage.jpg) · [Mobile homepage](documentation/homepage-mobile.jpg) · [Mobile size comparison](documentation/size-comparison.png) · [Example Chennai report](documentation/report.png) calculated with 42 m² of usable roof, 350 kWh monthly consumption and default cost assumptions.

**Check your electricity plan and installation quote.** Tamil Nadu assessments start with [FY 2026–27 TNPDCL rates and solar billing](documentation/tariffs.md). Confirm your category, sanctioned load and metering agreement. Central and state assistance are separate opt-ins. This research tool cannot certify roof suitability, subsidy eligibility or future savings.

## Local setup

Use Python 3.12, Node.js 24 and npm. Start from the repository root. The default setup uses SQLite and public non-commercial weather endpoints. Internet access is needed on the first assessment and for map tiles.

```powershell
python -m venv .venv
.venv/Scripts/python -m pip install -r backend/requirements.txt
npm ci --prefix frontend
.venv/Scripts/python -m uvicorn backend.main:app --reload --reload-dir backend --no-access-log
```

In another terminal at the repository root, run the following.

```sh
npm --prefix frontend run dev -- --host 127.0.0.1 --strictPort
```

On macOS or Linux substitute `.venv/bin/python` for `.venv/Scripts/python`. Open [the assessment](http://127.0.0.1:5173/) or [the API explorer](http://127.0.0.1:8000/docs). The Vite server proxies `/api` to FastAPI on port 8000.

1. Start at `/` with a city or PIN code, use device location, or select **Choose on map**. The [assessment](http://127.0.0.1:5173/assessment) also accepts streets and coordinate pairs. The initial marker defaults to Chennai city centre. Tap the map or drag the pin to refine it.
2. Draw the roof or enter usable area in m² or ft². If you know the whole terrace size, choose **Total area and share** and enter the percentage available after obstructions. The panel count is a space limit. The assessment also checks budget and connection limits.
3. Set budget, panel direction and water constraints. Select one or two months and enter total units or energy charges without taxes and fixed charges. Check the monthly conversion, rates and export arrangement. To include PM Surya Ghar assistance, answer the optional application, connection and vendor questions. Housing societies should select **Housing society** and use their common meter bill.
4. Run the assessment. Switch **Electricity in year one** between monthly, two-month and yearly figures to compare charges and see how output splits between on-site use and exports. The dashed line in **Finances** marks simple payback when reached. Compare daytime use, production scenarios, nearby sizes and two installer offers. Check **Before you decide** for year-one cash flows. Saved reports retain precise location and inputs in local browser storage. Delete them on shared devices.

**Sharing and privacy.** Preview the location before downloading. The PDF uses locality or city when available, otherwise it withholds location. Enable precise coordinates for a single export. Street addresses, quote text and meter data stay out of the PDF. Recalculate older reports to see new comparisons.

**Optional interval data.** Upload a CSV with header `timestamp,kWh` and complete local days at 15, 30 or 60 minute intervals, starting at midnight. A row such as `2025-01-01 00:00,0.25` represents consumption during the interval starting at midnight. The browser summarises demand from 08:00 to 17:00 without uploading the file or changing assumed self-use.

## Tamil Nadu coverage

Choose **Tamil Nadu districts** on the homepage or map to start at any of the 38 district headquarters. Search in Tamil or English, including names like `திருச்சி`, `Trichy` and `Tuticorin`. Kanyakumari town and Kanyakumari district (Nagercoil) have separate starting points.

For towns and villages, enter an English name with the state, such as `Pollachi, TN`. Add a district to distinguish similar names, for example `Sivagiri, Erode, Tamil Nadu`. The [local directory](documentation/models.md) covers 39,997 place records. If a name is missing, use GPS, coordinates or the map. Scroll over the map to zoom toward your pointer, pinch on touchscreens or use the zoom buttons. Move the marker to the actual roof before calculating.

## Storage and providers

Copy `.env.example` to `.env` only when customising providers or storage. Keep it out of version control. See [data sources and limitations](documentation/models.md) before public or commercial use.

For a new PostgreSQL installation, set a unique URL-safe `POSTGRES_PASSWORD` in `.env`. Set `DATABASE_URL` to `postgresql://solmetric:<password>@127.0.0.1:5432/solmetric` using the same password. Run `docker compose up -d db` and restart FastAPI. The first database startup runs [the PostGIS migration](database/001_cache.sql). Without a URL the cache lives at `.local/weather.sqlite`.

For an existing volume, keep your original `DATABASE_URL` and set `POSTGRES_USER` and `POSTGRES_DB` in `.env` to the existing role and database. To apply the migration manually, run `psql -d <database> -f database/001_cache.sql` with permission to create the extension.

Optional Google checks appear under Solar potential only if configured. Use a restricted server-side `GOOGLE_SOLAR_KEY` with Solar API enabled. For Earth Engine, install `backend/earth-requirements.txt` with pip, configure Google Application Default Credentials for a registered project and set `EARTH_ENGINE_PROJECT`. The check sends an exact pin only when requested. Enable billing or paid providers only after checking your own terms, quotas and cost limits.

## Development checks

```powershell
.venv/Scripts/ruff check backend tests
.venv/Scripts/ruff format --check backend tests
.venv/Scripts/python -m pytest -q
npm --prefix frontend run lint
npm --prefix frontend test
npm --prefix frontend run build
npm --prefix frontend run e2e
```

The build runs strict TypeScript checks and produces `frontend/dist`. The browser suite starts the built preview on port 4173 and needs FastAPI, Chrome and weather access. It uses a fresh browser profile. The PostGIS integration test runs only with `TEST_DATABASE_URL` pointing to a disposable database. GitHub Actions provides one. Format changes with Ruff and Prettier. Use lowercase commit subjects without punctuation.

## Research and code layout

The homepage offers samples for 38 Tamil Nadu district headquarters and six other cities. Each uses a 42 m² roof and 350 kWh/month. Select **Choose my roof** to start at the example city with your own inputs. Tamil Nadu examples use domestic rates and net metering. Other cities use an illustrative ₹8/kWh tariff. Eight study cities use saved previews. Other previews run the assessment API on selection and reuse that report when opened. After changing models, run `.venv/Scripts/python -m backend.examples` to regenerate the eight previews in `frontend/src/examples.json` from hourly histories. Review the diff and rebuild. The static host must serve `index.html` for both `/` and `/assessment`.

Run `.venv/Scripts/python -m backend.research documentation/study.json > cities.csv` to compare Chennai, Delhi, Jaipur, Mumbai, Bengaluru, Ahmedabad, Kochi and Coimbatore with common assumptions. The script spaces out city requests. Save the configuration, provider versions, execution date and code revision with results. A fixed tariff isolates climate effects and does not represent each city's utility.

| Path | Responsibility |
| --- | --- |
| `frontend/src` | React wizard, Leaflet map, Recharts dashboard and PDF export |
| `backend` | FastAPI, source adapters, pvlib, dust removal, economics and ranking |
| `database` | PostGIS cache schema |
| `tests`, `frontend/e2e` | Python tests and browser workflow tests. Vitest tests live beside the frontend code |
| `documentation` | [API](documentation/api.md), [methodology](documentation/models.md), [roadmap](documentation/roadmap.md) and study inputs |

For deployment serve the built frontend and proxy `/api` on the same HTTPS origin. Restrict request rates and concurrent simulations. Disable query logging, review provider licences, and configure appropriate authentication before exposing paid integrations.
