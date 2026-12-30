"""Opt-in site checks. Never store Google Solar data or incorporate it in exports."""

import os

import httpx

from .schema import Site


def available():
    return dict(
        solar=bool(os.getenv("GOOGLE_SOLAR_KEY")),
        earth=bool(os.getenv("EARTH_ENGINE_PROJECT")),
    )


def roof(site: Site):
    data = (
        httpx.get(
            "https://solar.googleapis.com/v1/buildingInsights:findClosest",
            params={
                "location.latitude": site.lat,
                "location.longitude": site.lon,
                "requiredQuality": "LOW",
            },
            headers={"X-Goog-Api-Key": os.environ["GOOGLE_SOLAR_KEY"]},
            timeout=16,
        )
        .raise_for_status()
        .json()
    )
    solar = data["solarPotential"]
    segments = solar["roofSegmentStats"]
    main = max(segments, key=lambda s: s["stats"]["areaMeters2"])
    return dict(
        area=solar["wholeRoofStats"]["areaMeters2"],
        pitch=main["pitchDegrees"],
        azimuth=main["azimuthDegrees"],
        sunHours=solar["maxSunshineHoursPerYear"],
        exposure=main["stats"]["sunshineQuantiles"],
        quality=data["imageryQuality"],
    )


def land(site: Site):
    import ee

    ee.Initialize(project=os.environ["EARTH_ENGINE_PROJECT"])
    ee.data.setDeadline(20000)
    point = ee.Geometry.Point([site.lon, site.lat])
    region = point.buffer(500)
    cover = ee.ImageCollection("ESA/WorldCover/v200").first().select("Map")
    built = cover.eq(50).reduceRegion(ee.Reducer.mean(), region, 10).get("Map")

    def quality(image):
        return image.select("NDVI").updateMask(image.select("SummaryQA").eq(0))

    vegetation = (
        ee.ImageCollection("MODIS/061/MOD13Q1")
        .filterDate("2023-01-01", "2026-01-01")
        .filterBounds(region)
        .map(quality)
        .mean()
        .multiply(0.0001)
    )
    ndvi = vegetation.reduceRegion(ee.Reducer.mean(), region, 250).get("NDVI")
    return ee.Dictionary({"built": built, "ndvi": ndvi}).getInfo()


def context(site):
    results = {}
    for key, fn in [("solar", roof), ("earth", land)]:
        if available()[key]:
            try:
                results[key] = fn(site)
            except Exception:
                # Managed providers may include private credentials in errors.
                results[key] = None
    return results
