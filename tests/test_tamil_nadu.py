import numpy as np
import pytest

from backend import finance
from backend import tamil_nadu as tn
from backend.schema import Inputs


def home(**values):
    return Inputs(lat=13, lon=80, area=42, **{"usage": 100, **values})


@pytest.mark.parametrize(
    "units,charge",
    [
        (200, 0),
        (400, 940),
        (500, 1570),
        (501, 2048.4),
        (600, 2880),
        (700, 3825),
        (800, 4770),
        (1000, 6870),
        (1001, 6881.55),
    ],
)
def test_domestic_two_month_bill_and_inverse(units, charge):
    assert tn.energy_charge(home(slabs=True), units) == pytest.approx(charge)
    if charge:
        assert finance.demand(
            home(slabs=True, mode="bill", usage=charge / 2)
        ) == pytest.approx(units / 2)


@pytest.mark.parametrize("kind,charge", [("Residential", 1800), ("Commercial", 900)])
def test_impossible_energy_charges_request_units(kind, charge):
    with pytest.raises(ValueError, match="Enter kWh"):
        finance.demand(home(property=kind, slabs=True, mode="bill", usage=charge / 2))


def test_general_purpose_prices_all_units_and_keeps_fixed_cost_separate():
    p = home(property="Commercial", slabs=True, sanctioned_load=51)
    assert tn.energy_charge(p, 100) == pytest.approx(665)
    assert tn.energy_charge(p, 101) == pytest.approx(1055.45)
    assert tn.fixed_monthly(p) == 51 * 332


def test_surplus_only_offsets_future_imports_in_same_settlement_year():
    p = home(metering="net", degradation=0)
    for index, expired in [(0, 0), (5, 1000)]:
        profile = np.zeros(12)
        profile[index] = 1
        f = finance.flows(p, 5, 1200, 0, 0, cycles=profile)
        assert f["remaining"] == expired * p.tariff
        assert f["lapsed"] == expired
        assert f["export_credit"] == 0
        assert f["network"] == pytest.approx(384)
        assert f["benefit"][1] == pytest.approx((1200 - expired) * 8 * 1.03 - 384)


def test_feed_in_evening_premium_and_network_cap():
    p = home(metering="feed_in", self_use=0, sanctioned_load=10)
    f = finance.flows(
        p, 1, 1000, 0, 0, cycles=np.r_[1.0, np.zeros(5), 0.5, np.zeros(5)]
    )
    assert f["export_credit"] == pytest.approx(1000 * 3.61 * 1.1)
    assert f["network"] == pytest.approx(61 * 24 * 0.21 * 0.32)
    assert f["remaining"] == f["charges"]
    assert tn.network_rate(p, 11) == pytest.approx(1.20)
    assert tn.network_rate(home(property="Commercial", metering="feed_in"), 1) == 1.60


def test_support_tiers_partial_kw_and_cost_limit():
    p = home(metering="net", subsidy=True, tn_subsidy=True)
    sizes = np.array([1, 1.5, 2, 2.5, 3, 10, 10.5])
    np.testing.assert_allclose(
        finance.central_support(p, sizes),
        [30000, 45000, 60000, 69000, 78000, 78000, 78000],
    )
    np.testing.assert_allclose(
        tn.state_support(p, sizes), [5000, 10000, 10000, 0, 22000, 22000, 0]
    )
    assert finance.subsidy(p.model_copy(update={"cost": 31000}), 1) == 31000


@pytest.mark.parametrize(
    "values",
    [
        {"provider": "Other", "slabs": True},
        {"property": "Commercial", "subsidy": True},
        {"property": "Commercial", "metering": "net"},
        {"tn_subsidy": True, "subsidy": True, "metering": "feed_in"},
        {"tn_subsidy": True, "metering": "net"},
    ],
)
def test_incompatible_tariffs_and_support_are_rejected(values):
    with pytest.raises(ValueError):
        home(**values)
