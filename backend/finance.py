"""Vectorised 25-year household cash flows. All money in nominal rupees."""

import numpy as np
from scipy.optimize import brentq

from . import tamil_nadu as tn


def bill(p, monthly):
    return tn.energy_charge(p, monthly * 2) / 2


def demand(p):
    if p.mode == "kwh":
        return p.usage
    if not p.slabs:
        return p.usage / p.tariff
    boundary = 50 if p.property == "Commercial" else 250
    lower = bill(p, boundary)
    if p.usage == lower:
        return boundary
    if lower < p.usage <= (522.5 if p.property == "Commercial" else 1020):
        raise ValueError("This bill falls between tariff bands. Enter kWh instead.")
    return (
        brentq(lambda x: bill(p, x) - p.usage, 0, boundary)
        if p.usage < lower
        else brentq(lambda x: bill(p, x) - p.usage, boundary, 1e7)
    )


def central_support(p, kw):
    if not p.subsidy:
        return kw * 0
    first, extra = (33000, 19800) if p.special_category else (30000, 18000)
    if p.property == "Housing society":
        available = max(0, min(500, 3 * p.society_homes) - p.resident_kw)
        amount = np.minimum(kw, available) * extra
    else:
        amount = np.minimum(kw, 2) * first + np.clip(kw - 2, 0, 1) * extra
    return np.minimum(kw * p.cost, amount)


def subsidy(p, kw):
    return np.minimum(kw * p.cost, central_support(p, kw) + tn.state_support(p, kw))


def flows(p, kw, kwh, setup, annual, factor=1.0, *, cycles=None):
    kw, kwh = np.asarray(kw), np.asarray(kwh)
    years = np.arange(25)
    panels = kw * p.cost - subsidy(p, kw)
    capex = panels + setup
    if p.scheme_loan:
        # Illustrative public-bank offer. Keep equipment for cleaning self-funded.
        debt = np.where(kw <= 3, np.minimum(200000, panels * 0.90), 0.0)
        term = 10
        monthly = 0.0575 / 12
        emi = 12 * debt * monthly / (1 - (1 + monthly) ** (-12 * term))
    else:
        debt = capex * p.loan / 100
        term = p.term
        r = p.interest / 100
        emi = debt * (r / (1 - (1 + r) ** -term) if r else 1 / term)
    production = kwh[..., None] * factor * (1 - p.degradation / 100) ** years
    load = demand(p)
    baseline = 12 * bill(p, load)
    if p.metering == "custom":
        consumed = np.minimum(load * 12, production * p.self_use / 100)
        remaining = bill(p, load - consumed / 12) * 12
        credit = (production - consumed) * p.export
        network = lapsed = np.zeros_like(production)
    else:
        if cycles is None:
            raise ValueError("Tamil Nadu settlement requires billing-cycle production")
        remaining, consumed, credit, network, lapsed = tn.settle(
            p, kw, load, production, cycles
        )
    savings = (baseline - remaining) * (1 + p.growth / 100) ** years
    benefit = savings + credit - network
    expense = (kw * p.upkeep + annual)[..., None] + (years == 11) * kw[
        ..., None
    ] * p.inverter
    cash = benefit - expense - emi[..., None] * (years < term)
    equity = capex - debt
    discount = (1 + p.discount / 100) ** -(years.astype(float) + 1)
    return dict(
        charges=baseline,
        remaining=remaining[..., 0],
        export_credit=credit[..., 0],
        network=network[..., 0],
        lapsed=lapsed[..., 0],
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
        network=float(f["network"]),
        lapsed=float(f["lapsed"]),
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
