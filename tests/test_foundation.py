import numpy as np
import pytest
from fastapi.testclient import TestClient

from backend import environment as env
from backend import finance
from backend.main import app
from backend.schema import Inputs


def site(**kw):
    return Inputs(lat=13.0827, lon=80.2707, usage=400, area=50, **kw)


def test_slab_boundary():
    p = site(slabs=True)
    assert finance.bill(p, 250) == (235 + 940 + 630) / 2
    assert finance.bill(p, 251) == (1410 + 630 + 16.8) / 2
    assert finance.demand(site(slabs=True, mode="bill")) == pytest.approx(
        (200 + (800 - 235) / 4.7) / 2
    )


def test_cap_and_payback():
    assert finance.subsidy(site(subsidy=True), 4) == 78000
    assert finance.payback(100, [40, 80]) == 1.75
    assert finance.payback(100, [10]) is None
    f = finance.flows(
        site(upkeep=0, inverter=0, growth=0, degradation=0),
        np.float64(1),
        np.float64(1000),
        0,
        0,
    )
    assert f["cash"][0] == pytest.approx(5600)
    assert finance.metrics(f)["lifetime"] == pytest.approx(80000)


def test_invalid_site_and_outage(monkeypatch):
    client = TestClient(app)
    assert client.post("/api/assess", json={}).status_code == 422
    monkeypatch.setattr(env, "collect", lambda p: (_ for _ in ()).throw(ValueError()))
    assert client.post("/api/assess", json=site().model_dump()).status_code == 503


def test_locality_omits_street_house_and_pin():
    place = env.search_match(
        dict(
            lat="13",
            lon="80",
            display_name="12 Example Road, Chennai",
            address=dict(
                road="Example Road",
                house_number="12",
                postcode="600001",
                suburb="Tondiarpet",
                city="Chennai",
            ),
        )
    )
    assert place["locality"] == "Tondiarpet, Chennai"
