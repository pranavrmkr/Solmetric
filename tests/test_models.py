import numpy as np
import pandas as pd
import pytest

from backend import finance, soiling, solar
from backend.cache import cached
from backend.recommend import assess
from backend.schema import Inputs


def sample():
    # Synthetic, invariant-only tests. Never used as fallback weather.
    idx = pd.date_range("2024-01-01", periods=24 * 60, freq="h", tz="Asia/Kolkata")
    day = (idx.hour > 7) & (idx.hour < 17)
    w = pd.DataFrame(
        dict(
            rain=0.0,
            shortwave_radiation=day * 700,
            direct_normal_irradiance=day * 650,
            diffuse_radiation=day * 150,
            temperature_2m=30.0,
            relative_humidity_2m=65.0,
            wind_speed_10m=2.0,
            cloud_cover=20.0,
        ),
        index=idx,
    )
    a = pd.DataFrame(dict(pm2_5=50.0, pm10=100.0, dust=20.0), index=idx)
    return w, (a, {})


def inputs(**kw):
    return Inputs(lat=13.1, lon=80.2, area=48, usage=400, **kw)


def test_rain_resets_soiling_and_weather_defers():
    w, pm = sample()
    w.iloc[24 * 20, 0] = 6
    info, ratios, counts, methods, intervals = soiling.strategies(inputs(), w, pm)
    assert info["dry"] == 39
    assert ratios[0, 19] < ratios[0, 0] < ratios[0, 20] == 1
    assert (
        counts[(methods == 2) & (intervals == 20)]
        < counts[(methods == 1) & (intervals == 20)]
    )
    assert np.all((ratios <= 1) & (ratios > 0))


def test_pv_and_finance():
    w, pm = sample()
    clean, _ = solar.model(inputs(shade=0), w)
    half, _ = solar.model(inputs(shade=50), w)
    assert 0 < half.sum() < clean.sum()
    r = assess(inputs(budget=100000, water="Unavailable"), w, {}, pm, None)
    assert r["kw"] <= 1.5
    assert r["financial"]["npv"] == max(item["npv"] for item in r["alternatives"])
    assert sum(r["monthly"]) == pytest.approx(r["financial"]["kwh"])
    assert r["financial"]["kwh"] + r["loss"] == pytest.approx(r["clean"])
    assert len(r["cleaning"]) == 5 and sum(c["chosen"] for c in r["cleaning"]) == 1
    assert all(c["water"] == 0 for c in r["cleaning"] if c["eligible"])
    assert r["scenarios"][0]["kwh"] < r["scenarios"][2]["kwh"]
    assert not assess(inputs(), w, {}, None, None)["cleaning"]
    with pytest.raises(ValueError):
        assess(inputs(budget=1000), w, {}, pm, None)


@pytest.mark.parametrize("plan", ["net", "feed_in"])
def test_regulated_design_respects_budget_load_and_energy(plan):
    w, pm = sample()
    p = inputs(
        metering=plan, slabs=True, sanctioned_load=3.5, budget=180000, subsidy=True
    )
    r = assess(p, w, {}, pm, None)
    assert max(a["kw"] for a in r["alternatives"]) == 3
    f = r["financial"]
    assert f["kwh"] == pytest.approx(sum(r["monthly"]))
    assert f["billSavings"] == pytest.approx(
        f["charges"] - f["remaining"] + f["exportCredit"] - f["network"]
    )
    assert r["withoutSubsidy"]["investment"] == pytest.approx(
        f["investment"] + r["subsidy"]
    )
    with pytest.raises(ValueError, match="sanctioned"):
        assess(p, w, {}, pm, None, quoted_kw=4)


def test_financing_and_zero_export():
    p = inputs(loan=50, interest=0, term=5, export=0, self_use=0)
    f = finance.flows(p, np.float64(1), np.float64(1400), 0.0, 0.0)
    assert f["cash"][0] == -6600
    assert f["cash"][11] == -8600
    assert finance.metrics(f)["payback"] is None


def test_self_use_cases_match_independent_runs_and_cash_flows():
    w, pm = sample()
    profile = inputs(subsidy=True, loan=40, export=2)
    result = assess(profile, w, {}, pm, None)
    test = result["sensitivity"]
    rerun = assess(
        profile.model_copy(update={"self_use": test["percent"]}), w, {}, pm, None
    )
    assert test["bestKw"] == rerun["kw"]
    assert test["bestNpv"] == pytest.approx(rerun["financial"]["npv"])
    same = next(x for x in rerun["alternatives"] if x["kw"] == result["kw"])
    for key in ["kwh", "net", "npv"]:
        assert test[key] == pytest.approx(same[key])
    f = result["financial"]
    assert f["charges"] - f["remaining"] + f["exportCredit"] == pytest.approx(
        f["billSavings"]
    )
    best = next(x for x in result["cleaning"] if x["chosen"])
    assert f["net"] == pytest.approx(
        f["billSavings"]
        - f["loanPayment"]
        - profile.upkeep * result["kw"]
        - best["service"]
        - best["operating"]
    )
    assert result["withoutSubsidy"]["investment"] == pytest.approx(
        f["investment"] + result["subsidy"]
    )
    for row in result["alternatives"]:
        quote = assess(profile, w, {}, pm, None, quoted_kw=float(row["kw"]))
        for key in ["investment", "equity", "payback", "net", "npv"]:
            assert quote[key] == pytest.approx(row[key])


def test_cache_reuses_only_matching_requests(tmp_path, monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "")
    monkeypatch.setenv("SOLAR_CACHE", str(tmp_path / "weather.db"))
    assert cached("source", {"lat": 1}, 30, lambda: 42) == 42
    assert cached("source", {"lat": 1}, 30, lambda: 43) == 42
    assert cached("source", {"lat": 2}, 30, lambda: 43) == 43
