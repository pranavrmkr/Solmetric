"""TNERC FY 2026–27 consumer and rooftop rules. See documentation/tariffs.md."""

import numpy as np


def energy_charge(p, units):
    """Charge for two months of imported units, before tax and fixed fees."""
    if not p.slabs:
        return units * p.tariff
    if p.property == "Commercial":
        return units * np.where(units <= 100, 6.65, 10.45)
    # Above 500 units, units 101–200 also become payable (Order 5/2026).
    charge = np.where(units > 500, 470.0, 0.0)
    for low, high, price in [
        (200, 400, 4.70),
        (400, 500, 6.30),
        (500, 600, 8.40),
        (600, 800, 9.45),
        (800, 1000, 10.50),
        (1000, np.inf, 11.55),
    ]:
        charge += np.clip(units - low, 0, high - low) * price
    return charge


def state_support(p, kw):
    if not p.tn_subsidy or not p.subsidy:
        return kw * 0
    # GO 102 does not price the open interval (2, 3). Do not interpolate.
    return np.select(
        [kw <= 1, kw <= 2, (kw >= 3) & (kw <= 10)], [5000, 10000, 22000], default=0
    )


def network_rate(p, kw):
    if p.metering == "custom":
        return kw * 0
    share = np.where(kw <= 10, 0.2, 0.75) if p.property == "Residential" else 1
    return 1.60 * share


def fixed_monthly(p):
    if not p.slabs:
        return None
    if p.property == "Residential":
        return 0
    load = p.sanctioned_load
    if not load:
        return None
    return load * (110 if load <= 50 else 332 if load <= 112 else 608)


def settle(p, kw, monthly, generation, cycles):
    """Vectorised over designs and years. Each year starts with an empty bank.

    cycles holds six April–March shares and the evening fraction for each
    cycle. Generation already includes degradation and the selected scenario.
    """
    charge = direct = network_units = bank = credit = 0.0
    feed_rate = np.where(kw <= 10, 3.61, 3.37)[..., None]
    # February 2024 adds one day to the three-year mean.
    for k, days in enumerate((61, 61, 61, 61, 62, 59 + 1 / 3)):
        output = generation * cycles[..., k, None]
        used = np.minimum(monthly * 2, output * p.self_use / 100)
        direct = direct + used
        # Proxy inverter production for the small-connection CUF test.
        network_units = network_units + np.where(
            np.asarray(p.sanctioned_load or kw)[..., None] <= 10,
            np.minimum(output, kw[..., None] * 24 * 0.21 * days),
            output,
        )
        if p.metering == "net":
            balance = monthly * 2 - output - bank
            units = np.maximum(balance, 0)
            bank = np.maximum(-balance, 0)
        else:
            units = monthly * 2 - used
            # In the absence of hourly load, exports follow the PV profile.
            premium = 0.20 * cycles[..., k + 6, None]
            credit = credit + (output - used) * feed_rate * (1 + premium)
        charge = charge + energy_charge(p, units)
    network = network_units * np.asarray(network_rate(p, kw))[..., None]
    return (
        charge,
        direct,
        np.broadcast_to(credit, generation.shape),
        network,
        np.broadcast_to(bank, generation.shape),
    )
