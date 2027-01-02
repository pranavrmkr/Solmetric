# Development roadmap

## Implemented

- **Assessment** includes Indian location search, manual entry, map outlines, historical weather, hourly PV simulation, budget-constrained sizing, 25-year financing and sensitivity analysis.
- **Maintenance** includes daily HSU deposition, rainfall resets, partial artificial washes, 93 candidate intervals, five strategies, water constraints, sprinkler checks and three-day rain guidance.
- **Reporting** includes saved reports, PDF downloads, interactive charts, capacity comparisons, eight-city CSV analysis, optional independent comparisons and opt-in Google service adapters.

## Verification and limits

Browser tests cover a 390 px viewport. Household usability and physical-device accessibility checks remain open. Test bill conversion, explanation of reversals, extra-panel comparisons and private sharing with Tamil readers and keyboard users.

The release maintainer owns tariff and incentive review. Before publishing a rate, check the utility order, consumer category, billing period, export arrangement, effective date and scheme guidance. Record sources in the model notes, update boundary tests and regenerate study previews. Review the [Tamil Nadu assumptions](tariffs.md) before 31 March 2027. No live tariff feed is connected.

The local workflow used Chennai and the SQLite cache. The eight-city run used grid estimates from Open-Meteo. NASA POWER responded for Chennai. PVGIS redirected to a temporary unavailability page. Earth Engine and Google Solar require authorised projects and have not been verified against live accounts.

The model assumes evenly distributed demand and estimates energy charges. Tamil Nadu locations start with editable TNPDCL plans. Both rooftop incentives require explicit selection. Raw provider data may be revised. The model has not been calibrated against rooftop meters or local maintenance measurements.

## Next work

1. Compare TNPDCL estimates with actual bills and meter intervals. Verify tariff and export terms for additional providers before adding plans.
2. Compare predicted soiling and rainfall cleaning with logged output and field readings across the study sites. Measure actual equipment cost, labour, water hardness and recovery rates.
3. Validate credentialled coverage and attribution per deployment. Add panel packing, obstacles and setback checks, polygon intersection validation and survey-grade geometry.
4. Add user-controlled archive snapshots, repeatable price studies and uncertainty from measured distributions. Document privacy and retention controls before multi-user hosting.
