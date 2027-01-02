"""Build homepage examples from the same hourly series as the assessment.

Run manually from the repository root after the eight-city study. Avoid fetching
an additional set of forecasts for examples that only use historical weather.
"""

import json
import time
from pathlib import Path

from .environment import END, START, history
from .recommend import assess
from .research import CITIES
from .schema import Inputs


def build_example(city, lat, lon):
    tn = city in ("Chennai", "Coimbatore")
    p = Inputs(
        lat=lat,
        lon=lon,
        area=42,
        usage=350,
        provider="TNPDCL" if tn else "Other",
        slabs=tn,
        metering="net" if tn else "custom",
    )
    weather, meta = history(p)
    air = history(p, air=True)
    result = assess(p, weather, meta, air, None)
    cash = result["financial"]
    return dict(
        city=city,
        kw=result["kw"],
        net=round(cash["net"]),
        payback=round(cash["payback"], 1) if cash["payback"] is not None else None,
        investment=round(cash["investment"]),
        kwh=round(cash["kwh"]),
        monthly=[round(k) for k in result["monthly"]],
        cleaning=next(c["name"] for c in result["cleaning"] if c["chosen"]),
    )


def main():
    rows = []
    for index, (city, point) in enumerate(CITIES.items()):
        if index:
            time.sleep(16)
        rows.append(build_example(city, *point))
    example = Inputs(lat=13.0827, lon=80.2707, area=42, usage=350)
    data = dict(
        period=f"{START[:4]}–{END[:4]}",
        inputs=example.model_dump(exclude={"lat", "lon", "provider"}),
        cities=rows,
    )
    Path("frontend/src/examples.json").write_text(
        json.dumps(data, indent=2, ensure_ascii=False, allow_nan=False) + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
