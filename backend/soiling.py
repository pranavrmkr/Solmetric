"""Daily HSU deposition with partial removal by maintenance."""

import numpy as np
from pvlib.soiling import hsu
from scipy.special import erf

# Method, removal fraction, litres per kWp per event, annual service, equipment
METHODS = [
    "Rain only",
    "Scheduled wash",
    "Weather-based wash",
    "Sprinklers",
    "Dry robot",
]
INTERVALS = np.r_[1:91, 120, 180, 365]


def strategies(p, w, pm):
    if pm is None:
        return (
            None,
            np.ones((1, len(w) // 24)),
            np.array([0.0]),
            np.array([0]),
            np.array([0]),
        )
    air, meta = pm
    daily = air.resample("D").mean()
    rain = w.rain.resample("D").sum()
    fine = daily.pm2_5.clip(lower=0) * 1e-6
    coarse = daily.pm10.clip(lower=0) * 1e-6
    baseline = hsu(
        rain, p.rain_threshold, p.tilt, fine, coarse, rain_accum_period="24h"
    )
    # The unmodified pvlib model resets on rain. Track the same deposited mass
    # separately for partial artificial cleaning, which pvlib does not expose.
    deposit = (
        86400
        * np.cos(np.radians(p.tilt))
        * (0.0009 * fine + 0.004 * np.maximum(coarse - fine, 0))
    )
    wet = rain.to_numpy() >= p.rain_threshold
    methods = np.repeat(np.arange(1, 5), len(INTERVALS))
    intervals = np.tile(INTERVALS, 4)
    efficiency = np.array([0, 0.95, 0.95, 0.8, 0.9])[methods]
    mass = np.zeros(len(intervals))
    age = np.zeros_like(mass)
    counts = np.zeros_like(mass)
    history = np.empty((len(mass), len(wet)))
    dry = longest = 0
    for day, dust in enumerate(deposit):
        age += 1
        dry += 1
        mass += dust
        if wet[day]:
            dry = 0
            mass.fill(0)
            age[methods == 2] = 0
        longest = max(longest, dry)
        due = age >= intervals
        if wet[day : day + 3].any():
            due[methods == 2] = False
        mass[due] *= 1 - efficiency[due]
        counts[due] += 1
        age[due] = 0
        history[:, day] = mass
    ratios = 1 - 0.3437 * erf(0.17 * history**0.8473)
    info = dict(
        **meta,
        pm25=daily.pm2_5.mean(),
        pm10=daily.pm10.mean(),
        dust=daily.dust.mean(),
        dry=longest,
        washes=int(wet.sum()),
        extrapolated=bool((baseline < 0.6875).any()),
    )
    return (
        info,
        np.vstack([baseline.to_numpy(), ratios]),
        np.r_[0, counts / 3],
        np.r_[0, methods],
        np.r_[0, intervals],
    )


def costs(p, methods, counts, kw):
    setup = np.array([0, 0, 0, p.sprinkler, 60000.0])[methods, None]
    water = np.array([0, 12, 12, 8, 0])[methods, None] * counts[:, None] * kw
    fixed = np.array([0, 0, 0, 600.0, 3000.0])[methods, None]
    operating = (
        np.array([0, p.cleaning, p.cleaning, 2.0, 1.0])[methods, None] * counts[:, None]
        + water * p.water_cost / 1000
    )
    return setup, water, fixed, operating


def permitted(p, method):
    if method == 3:
        return p.water == "Available" and p.hardness == "Soft" and p.approved
    return method not in (1, 2) or p.water != "Unavailable"
