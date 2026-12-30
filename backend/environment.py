import os
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from zoneinfo import ZoneInfo

import httpx
import numpy as np
import pandas as pd

from . import places
from .cache import cached

START, END = "2023-01-01", "2025-12-31"
TZ = "Asia/Kolkata"
WEATHER = "shortwave_radiation,direct_normal_irradiance,diffuse_radiation,temperature_2m,rain,relative_humidity_2m,cloud_cover,wind_speed_10m"
AIR = "pm2_5,pm10,dust"
HEADERS = {"User-Agent": "Solmetric/1.0 (https://github.com/pranavrmkr/Solmetric)"}
_lock = threading.Lock()
_last = 0.0


def search_match(item):
    address = item.get("address", {})
    area = address.get("suburb") or address.get("neighbourhood")
    city = (
        address.get("city")
        or address.get("town")
        or address.get("village")
        or address.get("state_district")
    )
    locality = ", ".join(dict.fromkeys(part for part in [area, city] if part))
    return dict(
        lat=float(item["lat"]),
        lon=float(item["lon"]),
        name=item["display_name"],
        locality=locality,
    )


def search(query):
    local = [] if query.isdigit() else places.lookup(query)
    # Keep India-wide ranking for ambiguous searches without a state.
    if local and places.STATE.search(query):
        return local

    def fetch():
        global _last
        with _lock:
            time.sleep(max(0, 1.05 - (time.monotonic() - _last)))
            _last = time.monotonic()
            res = (
                httpx.get(
                    os.getenv(
                        "NOMINATIM_URL", "https://nominatim.openstreetmap.org/search"
                    ),
                    params={
                        "q": query,
                        "format": "jsonv2",
                        "addressdetails": 1,
                        "countrycodes": "in",
                        "limit": 5,
                        "accept-language": "en",
                    },
                    headers=HEADERS,
                    timeout=10,
                )
                .raise_for_status()
                .json()
            )
            return [search_match(i) for i in res]

    try:
        return (
            cached(
                "search", {"query": query.lower(), "locality": True}, 86400 * 14, fetch
            )
            or local
        )
    except (httpx.HTTPError, ValueError, KeyError):
        if local:
            return local
        raise


def request(url, params, ttl=86400 * 90):
    def fetch():
        key = os.getenv("OPEN_METEO_KEY")
        endpoint = url
        args = params.copy()
        if key and "open-meteo.com" in url:
            endpoint = url.replace("https://", "https://customer-")
            args["apikey"] = key
        return (
            httpx.get(endpoint, params=args, headers=HEADERS, timeout=28)
            .raise_for_status()
            .json()
        )

    return cached(url, params, ttl, fetch)


def coords(site):
    return dict(latitude=round(site.lat, 2), longitude=round(site.lon, 2))


def history(site, air=False):
    fields = AIR if air else WEATHER
    url = (
        "https://air-quality-api.open-meteo.com/v1/air-quality"
        if air
        else "https://archive-api.open-meteo.com/v1/archive"
    )
    extra = {} if air else dict(models="era5", wind_speed_unit="ms")
    result = request(
        url,
        dict(
            **coords(site),
            start_date=START,
            end_date=END,
            hourly=fields,
            timezone=TZ,
            **extra,
        ),
    )
    frame = pd.DataFrame(result["hourly"]).set_index("time")[fields.split(",")]
    frame.index = pd.to_datetime(frame.index).tz_localize(TZ)
    expected = pd.date_range(START, END + " 23:00", freq="h", tz=TZ)
    if not frame.index.equals(expected):
        raise ValueError("Incomplete dates")
    gaps = int(frame.isna().any(axis=1).sum())
    if gaps:
        frame = frame.interpolate(limit=6, limit_area="inside")
    if not np.isfinite(frame.values).all() or gaps > len(frame) * 0.01:
        raise ValueError("Incomplete hourly values")
    return frame, dict(
        grid=[result["latitude"], result["longitude"]], interpolated=gaps
    )


def forecast(site):
    today = datetime.now(ZoneInfo(TZ)).date().isoformat()
    data = request(
        "https://api.open-meteo.com/v1/forecast",
        dict(
            **coords(site),
            timezone=TZ,
            start_date=today,
            end_date=(pd.Timestamp(today) + pd.Timedelta(days=2)).date().isoformat(),
            daily="rain_sum",
        ),
        3600,
    )["daily"]
    return [
        dict(day=d, mm=float(mm))
        for d, mm in zip(data["time"], data["rain_sum"], strict=True)
    ]


def optional(fn, *args):
    try:
        return fn(*args)
    except (httpx.HTTPError, ValueError, TypeError, KeyError, IndexError):
        return None


def collect(site):
    with ThreadPoolExecutor(3) as pool:
        pm = pool.submit(optional, history, site, True)
        rain = pool.submit(optional, forecast, site)
        weather, meta = history(site)
        return weather, meta, pm.result(), rain.result()


def nasa(site):
    data = request(
        "https://power.larc.nasa.gov/api/temporal/daily/point",
        dict(
            **coords(site),
            parameters="ALLSKY_SFC_SW_DWN,T2M",
            community="RE",
            start=START.replace("-", ""),
            end=END.replace("-", ""),
            format="JSON",
        ),
    )
    frame = pd.DataFrame(data["properties"]["parameter"]).replace(
        data["header"]["fill_value"], np.nan
    )
    if frame.dropna().shape[0] < 1090:
        return None
    return dict(ghi=frame.ALLSKY_SFC_SW_DWN.mean(), temperature=frame.T2M.mean())


def pvgis(p):
    data = request(
        "https://re.jrc.ec.europa.eu/api/v5_3/PVcalc",
        dict(
            lat=round(p.lat, 2),
            lon=round(p.lon, 2),
            peakpower=1,
            loss=14,
            angle=p.tilt,
            aspect=p.azimuth - 180,
            outputformat="json",
        ),
    )
    return dict(
        yieldKwh=data["outputs"]["totals"]["fixed"]["E_y"],
        dataset=data["inputs"]["meteo_data"],
    )
