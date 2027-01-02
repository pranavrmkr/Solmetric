# Calculation method and data provenance

All outputs are estimates. Prices, roof geometry, orientation, consumption, local activity and water inputs are entered values or editable assumptions. No panel sensors or household meters are connected. The fixed study period is 1 January 2023 through 31 December 2025, covering 26,304 hourly records in India.

## Comparing decisions

The year-one comparison divides annual estimates by 12 for a typical month or by 6 for a typical two-month bill. The PDF uses the input billing period. Individual bills can vary by season. The amount with solar equals baseline energy charges minus bill savings, including export credits and network fees once. A negative amount represents a modelled net credit. Fixed charges, taxes, maintenance and financing are outside this comparison. Daily yield uses a 365-day reference year and the selected system's DC capacity. Displayed values are rounded independently.

Self-use is the assumed share of generation consumed directly, capped by billing-cycle demand for TNPDCL settlement or annual demand for custom exports. Demand covered is that consumed energy divided by annual demand. Neither establishes hourly overlap. The second case tests 40% when the base exceeds 40%, otherwise 70%. These are illustrative stress cases. For each size, the model reselects the highest-NPV eligible cleaning plan. A change in cleaning can change generation at fixed capacity. A reversal occurs when only one case has a positive best NPV. Production scenarios separately vary yield with size, self-use assumption and cleaning held fixed.

Investment includes equipment and assumed support. Simple payback interpolates the first break-even point in each option’s undiscounted annual equity flows. The no-support case recalculates debt and cash flow at the same size and maintenance plan. Energy savings equal baseline energy charges less remaining charges. Adding export credit and deducting network fees, upkeep, cleaning and debt payments gives first-year net cash flow. Unknown fixed charges and taxes are excluded.

Quotes use the same household and grid data. The model divides the tax-inclusive offer price and yearly upkeep by capacity, then evaluates that exact size. Equipment details, warranties and exclusions are a completeness checklist, with no monetary adjustments. The installer ranking compares expected NPV only. A higher NPV can still be negative.

## Inputs and access

- The [Tamil Nadu district list](https://lokbhavan.tn.gov.in/districts-of-tamil-nadu/) and [state portal](https://tamilnadu.s3waas.gov.in/) identify districts, headquarters and Tamil names. The selector centres the map on a town. Chennai and Coimbatore retain the original study points. Estimates use the selected coordinates, never a district average.
- Town points and the local directory are adapted from [GeoNames](https://www.geonames.org/export/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). To refresh, download [IN.zip](https://download.geonames.org/export/dump/IN.zip) and run `python -m backend.places path/to/IN.zip`. The importer filters populated places in Tamil Nadu with a recognised district, excludes abandoned settlements, standardises district labels and sorts by population. Coordinates and names may be incomplete or outdated. Confirm the actual building on the map.

- [Open-Meteo historical API](https://open-meteo.com/en/docs/historical-weather-api) supplies global ERA5 reanalysis at about 0.25°. [Air quality](https://open-meteo.com/en/docs/air-quality-api) uses CAMS global forecasts at approximately 45 km for India. [Forecast](https://open-meteo.com/en/docs) supplies three daily rain totals. Weather, air and forecast data are attributed to Open-Meteo and CAMS under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We aggregate and transform the data. The [free service](https://open-meteo.com/en/pricing) is limited to non-commercial use, 600 calls/minute and 10,000/day. Long histories count as multiple calls. Use the appropriate customer plan or self-host for production.
- The API rounds grid requests to 0.01°. Cache lifetimes are 90 days for historical and cross-check data, 14 days for search, one hour for forecasts. Exact hourly timestamps must match. Up to six consecutive internal missing values are linearly interpolated, with at most 1% incomplete hours overall. Larger gaps disable the affected calculation. If weather fails, no report is produced. Optional comparisons never replace the main calculation.
- [NASA POWER](https://power.larc.nasa.gov/docs/services/api/temporal/daily/) provides public global daily radiation and temperature for an independent mean. At least 1,090 complete days are required. [European Commission PVGIS](https://joint-research-centre.ec.europa.eu/photovoltaic-geographical-information-system-pvgis/using-pvgis-5/api-non-interactive-service_en) compares annual kWh from 1 kWp with 14% generic losses where covered. PVGIS azimuth uses south as zero. Its dataset, horizon and years may differ. Requests are on demand and cached. Respect NASA usage guidance and the PVGIS limit of 30 requests/second per IP.
- [OpenStreetMap Nominatim](https://operations.osmfoundation.org/policies/nominatim/) is used for deliberate, low-volume searches only, with an identifying user agent, country restriction, cache and 1.05-second spacing in one process. Use a dedicated endpoint for multiple workers. Avoid personal information. Observe the [tile policy](https://operations.osmfoundation.org/policies/tiles/), [OSM attribution](https://www.openstreetmap.org/copyright) and [Esri account, attribution and imagery terms](https://developers.arcgis.com/terms/attribution/) for your deployment. Verify rights for area measurement and public distribution. No offline tile harvesting.
- Optional [Google Solar Building Insights](https://developers.google.com/maps/documentation/solar/reference/rest/v1/buildingInsights/findClosest) describes the nearest available roof and the largest segment's exposure distribution. It cannot identify every roof. No Google output is cached or exported. Review [Solar policies](https://developers.google.com/maps/documentation/solar/policies) and [India pricing](https://developers.google.com/maps/billing-and-pricing/pricing-india). Earth Engine uses [ESA WorldCover 2021](https://developers.google.com/earth-engine/datasets/catalog/ESA_WorldCover_v200) class 50 share and good-quality [MODIS NDVI](https://developers.google.com/earth-engine/datasets/catalog/MODIS_061_MOD13Q1) at scale 0.0001 within 500 m. Project registration, [tier limits](https://developers.google.com/earth-engine/guides/noncommercial_tiers) and authorised credentials apply. These are contextual checks only.

## Roof and generation

The optional whole-roof entry multiplies the total in square metres by the available percentage divided by 100. Only the resulting usable area is sent to the model. The area preview counts whole 500 W panels before budget and connection limits. A new map outline replaces this entry so the percentage is never applied twice.

The polygon uses the shoelace formula after converting longitude to radians times Earth radius times cosine of latitude, and latitude to radians times Earth radius. Only simple, small polygons are appropriate. Imagery alignment, tilt and clearance affect usable area. Allow 3 m² per 0.5 kWp panel including spacing.

1. Sum hourly horizontal shortwave radiation in W/m² divided by 1,000. The daily mean is kWh/m²/day. Monthly horizontal peak sun hours are monthly kWh/m² divided by the reference 1 kW/m², averaged over three years.
2. [pvlib](https://pvlib-python.readthedocs.io/en/stable/) computes sun position at each interval midpoint. Transpose direct normal, diffuse horizontal and global horizontal radiation to the selected plane with isotropic sky diffuse and ground reflection. Use Faiman module temperature as a cell temperature proxy with reported 10 m wind. This approximation may understate rooftop heat.
3. Per kWp, PVWatts DC power in W is plane irradiance times `1 - 0.0035 × (temperature - 25)`. Apply 8% other electrical losses and the user shading fraction once, then PVWatts inverter conversion at nominal 96% efficiency. Daily AC energy is the sum of hourly kW times one hour. Clouds and atmospheric attenuation are already present in radiation data.
4. Apply the surface transmission ratio once to daily AC energy. Sum days and divide by three for annual yield. Avoided emissions equal generation times the entered grid factor, default 0.7 kg CO₂/kWh. This illustrative displacement estimate excludes lifecycle emissions and curtailment.

## Dust, rain and maintenance

The baseline uses [pvlib HSU](https://pvlib-python.readthedocs.io/en/stable/reference/generated/pvlib.soiling.hsu.html) from [Coello and Boyle](https://doi.org/10.1109/JPHOTOV.2019.2919628). Daily mean PM concentrations are converted from µg/m³ to g/m³. Deposition in g/m² is

```text
86400 × cos(tilt) × (0.0009 × PM2.5 + 0.004 × max(PM10 - PM2.5, 0))
transmission = 1 - 0.3437 × erf(0.17 × accumulated_mass^0.8473)
```

Rain at or above the daily threshold (default 5 mm) resets mass. The maximum run below that threshold is reported. Partial cleaning removes the assumed mass fraction before that day's output. Rain-only transmission below 0.6875 flags extrapolation. Ambient dust, road activity, humidity and construction are context only. Their correlation with particulate matter makes additional uncalibrated multipliers risky.

| Strategy | Removed mass | L/kWp per wash | Setup INR | Annual service INR | Per event INR |
| --- | ---: | ---: | ---: | ---: | ---: |
| Manual or weather-based | 95% | 12 | 0 | 0 | 200 editable |
| Sprinklers | 80% | 8 | 12,000 editable | 600 | 2 |
| Dry robot | 90% | 0 | 60,000 | 3,000 | 1 |

These are illustrative engineering and cost assumptions. Water costs an additional entered INR/kL. Scheduled methods use calendar intervals. Weather-based manual cleaning resets age after sufficient rain and defers if a wash is expected that day or within two days. This historical replay has perfect rain foresight and can overstate savings. The live forecast is advice only. Unknown or hard water, limited supply or missing manufacturer clearance excludes sprinklers. Unavailable water excludes manual washes too.

Enumerate 1–90, 120, 180 and 365 days for each active strategy, plus rain alone. Compute annual recovered kWh and bill value against rain alone for the same size. Equipment simple payback divides setup by positive incremental first-year net savings. Installation and service costs are assumptions, with no equipment replacement or separate energy draw beyond entered operating costs.

## Financial model

Test every 0.5 kWp up to the smallest of 100 kWp, roof space and gross budget including equipment. Maximise equity NPV across eligible combinations. Non-positive best NPV triggers a warning. Base prices are editable, including INR 60,000/kWp installed, INR 600/kWp annual non-cleaning upkeep and INR 8,000/kWp inverter replacement in year 12.

Tamil Nadu locations start with TNPDCL domestic net metering or commercial net feed-in. Follow the [billing and assistance rules](tariffs.md) for dates, assumptions, examples and official sources. The generic profile uses a flat INR 8/kWh, 70% direct use and zero export credit. Older saved results retain their original assumptions until recalculated.

For year t from 1 to 25, multiply year-one yield by `(1 - degradation)^(t-1)`. Escalate avoided import charges at the entered growth rate. Add export credit and deduct network fees at constant rates. Custom export contracts use average monthly imports and a flat price for remaining generation, without banking or network fees.

Subtract annual service, operating costs, inverter replacement and equal annual loan payments. Payment on principal P is `P × r / (1 - (1+r)^-n)` or P/n at zero interest. Year zero is negative equity after subsidy and loan. NPV discounts cash at the user rate. IRR solves zero NPV between -90% and 10,000% if bracketed. Non-conventional flows can have multiple roots. Payback interpolates the first nominal or discounted break-even. ROI divides lifetime net cash by initial equity. LCOE divides net installed cost plus discounted operating and replacement costs by discounted kWh, excluding financing to avoid double counting. Sensitivities rerun fixed-design cash flows at 90%, 100% and 110% production. They are not statistical confidence intervals.
