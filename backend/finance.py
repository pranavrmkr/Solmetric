"""Vectorised 25-year household cash flows. All money in nominal rupees."""

import numpy as np
from scipy.optimize import brentq


def bill(p, monthly):
    if not p.slabs:
        return monthly * p.tariff
    units = monthly * 2
    total = 0
    for low, high, price in [
        (100, 200, np.where(units > 500, 4.7, 2.35)),
        (200, 400, 4.7),
        (400, 500, 6.3),
        (500, 600, 8.4),
        (600, 800, 9.45),
        (800, 1000, 10.5),
        (1000, np.inf, 11.55),
    ]:
        total = total + np.clip(units - low, 0, high - low) * price
    return total / 2


def demand(p):
    if p.mode == "kwh":
        return p.usage
    if not p.slabs:
        return p.usage / p.tariff
    # The two slab schedules have a jump above 500 units.
    if bill(p, 250) < p.usage < bill(p, 250.000001):
        raise ValueError("This bill falls between tariff bands. Enter kWh instead.")
    return brentq(lambda x: bill(p, x) - p.usage, 0, 1e7)


def subsidy(p, kw):
    if not p.subsidy:
        return kw * 0
    return np.minimum(
        kw * p.cost, np.minimum(kw, 2) * 30000 + np.clip(kw - 2, 0, 1) * 18000
    )


def flows(p, kw, kwh, setup, annual, factor=1.0):
    years = np.arange(25)
    capex = kw * p.cost - subsidy(p, kw) + setup
    debt = capex * p.loan / 100
    r = p.interest / 100
    emi = debt * (r / (1 - (1 + r) ** -p.term) if r else 1 / p.term)
    production = kwh[..., None] * factor * (1 - p.degradation / 100) ** years
    load = demand(p)
    consumed = np.minimum(load * 12, production * p.self_use / 100)
    savings = (
        (bill(p, load) - bill(p, load - consumed / 12))
        * 12
        * (1 + p.growth / 100) ** years
    )
    benefit = savings + (production - consumed) * p.export
    expense = (kw * p.upkeep + annual)[..., None] + (years == 11) * kw[
        ..., None
    ] * p.inverter
    cash = benefit - expense - emi[..., None] * (years < p.term)
    equity = capex - debt
    discount = (1 + p.discount / 100) ** -(years.astype(float) + 1)
    return dict(
        charges=12 * bill(p, load),
        remaining=12 * bill(p, load) - savings[..., 0],
        export_credit=(production[..., 0] - consumed[..., 0]) * p.export,
        loan_payment=emi,
        npv=(cash * discount).sum(axis=-1) - equity,
        equity=equity,
        cash=cash,
        benefit=benefit,
        production=production,
        consumed=consumed,
        capex=capex,
        discount=discount,
        expense=expense,
    )


def payback(equity, cash):
    balance = -equity
    for i, value in enumerate(cash):
        if balance + value >= 0 and value > 0:
            return i - balance / value
        balance += value
    return None


def metrics(f):
    capital = float(f["equity"])
    cash = f["cash"].reshape(25)
    discount = f["discount"]
    series = np.r_[-capital, cash]

    def value(rate):
        return np.sum(series / (1 + rate) ** np.arange(26))

    irr = brentq(value, -0.9, 100) * 100 if value(-0.9) * value(100) < 0 else None
    return dict(
        npv=float(f["npv"]),
        charges=float(f["charges"]),
        remaining=float(f["remaining"]),
        exportCredit=float(f["export_credit"]),
        loanPayment=float(f["loan_payment"]),
        investment=float(f["capex"]),
        equity=capital,
        billSavings=float(f["benefit"][0]),
        net=float(cash[0]),
        payback=payback(capital, cash),
        discounted=payback(capital, cash * discount),
        roi=series.sum() / capital * 100 if capital else None,
        irr=irr,
        lcoe=(float(f["capex"]) + np.sum(f["expense"] * discount))
        / np.sum(f["production"] * discount),
        lifetime=series.sum(),
        cumulative=series.cumsum().tolist(),
        annual=series.tolist(),
        selfUsed=float(f["consumed"][0]),
        kwh=float(f["production"][0]),
    )
