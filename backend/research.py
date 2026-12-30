"""Run one fixed configuration across cities. Write CSV to stdout."""

import argparse
import csv
import json
import sys
import time
from pathlib import Path

import httpx

from .environment import collect
from .recommend import assess
from .schema import Inputs

CITIES = {
    "Chennai": (13.0827, 80.2707),
    "Delhi": (28.6139, 77.209),
    "Jaipur": (26.9124, 75.7873),
    "Mumbai": (19.076, 72.8777),
    "Bengaluru": (12.9716, 77.5946),
    "Ahmedabad": (23.0225, 72.5714),
    "Kochi": (9.9312, 76.2673),
    "Coimbatore": (11.0168, 76.9558),
}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("inputs", type=Path)
    args = parser.parse_args()
    options = json.loads(args.inputs.read_text(encoding="utf-8-sig"))
    writer = csv.writer(sys.stdout, lineterminator="\n")
    writer.writerow(
        [
            "city",
            "latitude",
            "longitude",
            "period",
            "ghi_day",
            "capacity_kwp",
            "generation_kwh",
            "lost_kwh",
            "strategy",
            "water_l",
            "npv_inr",
            "status",
        ]
    )
    for city, (lat, lon) in CITIES.items():
        p = Inputs(lat=lat, lon=lon, **options)
        keys = [city, lat, lon, "2023-2025"]
        try:
            r = assess(p, *collect(p))
            c = next((item for item in r["cleaning"] if item["chosen"]), {})
            writer.writerow(
                keys
                + [
                    r["climate"]["ghi"],
                    r["kw"],
                    r["financial"]["kwh"],
                    r["loss"] if c else None,
                    c.get("name"),
                    c.get("water"),
                    r["financial"]["npv"],
                    "modelled" if c else "no air data",
                ]
            )
        except (ValueError, httpx.HTTPError, KeyError):
            writer.writerow(keys + [""] * 7 + ["unavailable"])
        sys.stdout.flush()
        time.sleep(16)


if __name__ == "__main__":
    main()
