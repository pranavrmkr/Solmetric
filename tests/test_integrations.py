import os
from pathlib import Path

import psycopg
import pytest

from backend import geography
from backend.cache import cached
from backend.schema import Site


def test_geography_is_opt_in(monkeypatch):
    monkeypatch.delenv("GOOGLE_SOLAR_KEY", raising=False)
    monkeypatch.delenv("EARTH_ENGINE_PROJECT", raising=False)
    site = Site(lat=13, lon=80)
    assert geography.context(site) == {}
    monkeypatch.setenv("GOOGLE_SOLAR_KEY", "invalid-test-value")

    def unavailable(site):
        raise TimeoutError()

    monkeypatch.setattr(geography, "roof", unavailable)
    assert geography.context(site) == {"solar": None}


@pytest.mark.skipif(
    not os.getenv("TEST_DATABASE_URL"), reason="requires disposable PostGIS"
)
def test_postgis_cache(monkeypatch):
    dsn = os.environ["TEST_DATABASE_URL"]
    monkeypatch.setenv("DATABASE_URL", dsn)
    with psycopg.connect(dsn) as db:
        db.execute(Path("database/001_cache.sql").read_text())
    params = {"latitude": 13.08, "longitude": 80.27}
    assert cached("test", params, 60, lambda: [1]) == [1]
    assert cached("test", params, 60, lambda: None) == [1]
    with psycopg.connect(dsn) as db:
        assert db.execute(
            "SELECT ST_X(location::geometry) FROM environmental_cache WHERE source='test'"
        ).fetchone()[0] == pytest.approx(80.27)
