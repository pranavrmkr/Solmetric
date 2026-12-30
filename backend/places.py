"""Local Tamil Nadu place names adapted from GeoNames (CC BY 4.0).

Rebuild the index with python -m backend.places path/to/IN.zip.
"""

import csv
import gzip
import io
import re
import sys
from collections import Counter, defaultdict
from functools import cache
from pathlib import Path
from zipfile import ZipFile

DATA = Path(__file__).with_name("tamil_nadu.csv.gz")
STATE = re.compile(r"(?:,\s*|\s+)(?:tamil\s*nadu|tn|தமிழ்நாடு)(?:,?\s+india)?$", re.I)


def build(archive):
    districts = {}
    places = []
    with ZipFile(archive) as source, source.open("IN.txt") as stream:
        for row in csv.reader(
            io.TextIOWrapper(stream, encoding="utf-8"),
            delimiter="\t",
            quoting=csv.QUOTE_NONE,
        ):
            if row[10] != "25":  # GeoNames admin1 code for Tamil Nadu
                continue
            code = row[11]
            if row[7] == "ADM2":
                districts[code] = row[2].removesuffix(" district")
            elif row[6] == "P" and row[7] != "PPLQ":  # exclude abandoned places
                places.append((int(row[14]), row[2], code, row[4], row[5]))
    if len(districts) != 38:
        raise ValueError("Review current district boundaries before rebuilding")
    districts.update(
        {
            "628": "Tirunelveli",
            "629": "Kanyakumari",
            "627": "Thoothukudi",
            "607": "Viluppuram",
            "732": "Tirupathur",
        }
    )
    output = io.StringIO()
    writer = csv.writer(output, lineterminator="\n")
    for _, name, code, lat, lon in sorted(places, reverse=True):
        if code in districts:
            writer.writerow([name, districts[code], lat, lon])
    DATA.write_bytes(gzip.compress(output.getvalue().encode(), mtime=0))


@cache
def index():
    locations = defaultdict(list)
    with gzip.open(DATA, "rt", encoding="utf-8") as stream:
        for name, district, lat, lon in csv.reader(stream):
            locations[name.casefold()].append((name, district, float(lat), float(lon)))
    return locations


def lookup(query):
    name, _, qualifier = STATE.sub("", query).casefold().partition(",")
    district = qualifier.strip().removesuffix(" district")
    rows = index().get(name.strip(), ())
    counts = Counter(row[1] for row in rows)
    matches = []
    for town, area, lat, lon in rows:
        if not district or district == area.casefold():
            label = f"{town}, {area} district, Tamil Nadu"
            if counts[area] > 1:
                label += f" ({lat}° N, {lon}° E)"
            matches.append(
                dict(name=label, locality=f"{town}, {area}", lat=lat, lon=lon)
            )
    return matches


if __name__ == "__main__":
    build(sys.argv[1])
