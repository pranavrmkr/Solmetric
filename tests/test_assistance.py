import numpy as np
import pytest

from backend import finance
from backend.schema import Inputs


def profile(**values):
    return Inputs(lat=13, lon=80, area=60, usage=400, **values)


def test_special_category_and_standard_rates_use_fractional_capacity():
    sizes = np.array([1, 2, 2.5, 3, 4])
    for special, expected in [
        (False, [30000, 60000, 69000, 78000, 78000]),
        (True, [33000, 66000, 75900, 85800, 85800]),
    ]:
        p = profile(provider="Other", subsidy=True, special_category=special)
        np.testing.assert_allclose(finance.central_support(p, sizes), expected)
        assert finance.subsidy(p.model_copy(update={"cost": 10000}), 2) == 20000


@pytest.mark.parametrize(
    "homes,installed,special,expected",
    [
        (20, 0, False, 1080000),
        (2, 5.5, True, 9900),
        (500, 499, False, 18000),
        (10, 31, False, 0),
    ],
)
def test_common_connection_accounts_for_individual_plants(
    homes, installed, special, expected
):
    p = profile(
        provider="Other",
        property="Housing society",
        subsidy=True,
        special_category=special,
        society_homes=homes,
        resident_kw=installed,
    )
    assert finance.subsidy(p, 100) == expected


def test_concessional_loan_is_debt_only_through_three_kw():
    p = profile(
        subsidy=True, scheme_loan=True, upkeep=0, growth=0, degradation=0, inverter=0
    )
    f = finance.flows(p, [3, 3.5], [3900, 4500], 10000, 0)
    np.testing.assert_allclose(f["capex"], [112000, 142000])
    np.testing.assert_allclose(f["equity"], [20200, 142000])
    monthly = 0.0575 / 12
    payment = 91800 * monthly / (1 - (1 + monthly) ** -120)
    np.testing.assert_allclose(f["loan_payment"], [12 * payment, 0])
    assert f["cash"][0, 10] - f["cash"][0, 9] == pytest.approx(12 * payment)
    costly = finance.flows(p.model_copy(update={"cost": 200000}), 3, 3900, 0, 0)
    assert costly["capex"] - costly["equity"] == 200000


@pytest.mark.parametrize(
    "values",
    [
        {"subsidy": True, "special_category": True},
        {"property": "Commercial", "subsidy": True},
        {"property": "Housing society", "subsidy": True},
        {"property": "Housing society", "slabs": True},
        {"scheme_loan": True},
        {"scheme_loan": True, "loan": 50, "subsidy": True},
        {"society_homes": 4, "subsidy": True},
    ],
)
def test_conflicting_assistance_is_rejected(values):
    with pytest.raises(ValueError):
        profile(**values)
