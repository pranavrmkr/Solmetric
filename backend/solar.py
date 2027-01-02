"""Hourly PVWatts AC yield per kWp at the midpoint of each radiation interval."""

import numpy as np
import pandas as pd
import pvlib as pv


def model(p, w):
    mid = w.index - pd.Timedelta(minutes=30)
    sun = pv.solarposition.get_solarposition(mid, p.lat, p.lon)
    poa = pv.irradiance.get_total_irradiance(
        p.tilt,
        p.azimuth,
        sun.apparent_zenith.values,
        sun.azimuth.values,
        w.direct_normal_irradiance.values,
        w.shortwave_radiation.values,
        w.diffuse_radiation.values,
    )["poa_global"]
    temp = pv.temperature.faiman(poa, w.temperature_2m.values, w.wind_speed_10m.values)
    dc = pv.pvsystem.pvwatts_dc(poa, temp, 1000, -0.0035)
    ac = pv.inverter.pvwatts(dc * 0.92 * (1 - p.shade / 100), 1000) / 1000
    daily = pd.Series(ac, index=w.index).resample("D").sum()
    # End-of-interval weather timestamps, local time. Used for TN feed-in.
    evening = np.where((mid.hour >= 18) & (mid.hour < 21), ac, 0.0)
    daily.attrs["evening"] = (
        pd.Series(evening, index=w.index).resample("D").sum().to_numpy()
    )
    if not np.isfinite(ac).all() or daily.sum() <= 0:
        raise ValueError("Invalid solar irradiance")
    ghi = w.shortwave_radiation / 1000
    return daily, dict(
        ghi=ghi.sum() / len(daily),
        poa=poa.sum() / 1000 / len(daily),
        thermal=100 * (1 - dc.sum() / poa.sum()),
        shade=p.shade,
        sun=ghi.groupby(w.index.month).sum().div(3).tolist(),
        temp=w.temperature_2m.mean(),
        rain=w.rain.sum() / 3,
        humidity=w.relative_humidity_2m.mean(),
        cloud=w.cloud_cover.mean(),
        wind=w.wind_speed_10m.mean(),
        years=daily.groupby(daily.index.year).sum().tolist(),
    )
