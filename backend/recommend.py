import numpy as np

from . import finance, soiling, solar
from . import tamil_nadu as tn


def billing_profiles(daily, ratios):
    """Group mean generation by two-month period, starting in April."""
    period = ((daily.index.month.to_numpy() - 4) % 12) // 2
    groups = period[:, None] == np.arange(6)
    energy = ratios @ (daily.to_numpy()[:, None] * groups)
    evening = ratios @ (daily.attrs["evening"][:, None] * groups)
    share = energy / energy.sum(axis=1, keepdims=True)
    peak = np.divide(evening, energy, out=np.zeros_like(energy), where=energy > 0)
    return np.column_stack([share, peak])


def assess(p, w, meta, pm, forecast, *, quoted_kw=None):
    daily, climate = solar.model(p, w)
    panels = min(200, int(p.area // 3))
    if p.budget:
        panels = min(panels, int(p.budget / (0.5 * p.cost)))
    limit = p.sanctioned_load or 100
    panels = min(panels, int(limit * 2))
    minimum = 2 if p.metering == "feed_in" else 1
    if quoted_kw is not None:
        if quoted_kw > limit or quoted_kw < minimum / 2:
            raise ValueError("Quote outside metering or sanctioned load limits.")
        if quoted_kw * 6 > p.area:
            raise ValueError("A quoted size exceeds the modelled roof area.")
        sizes = np.array([quoted_kw])
    elif panels < minimum:
        raise ValueError(
            f"Check roof, sanctioned load and budget. This plan requires at least {minimum / 2:g} kW."
        )
    else:
        sizes = np.arange(minimum, panels + 1) * 0.5
    air, ratios, counts, methods, intervals = soiling.strategies(p, w, pm)
    setup, litres, fixed, operating = soiling.costs(p, methods, counts, sizes)
    annual = fixed + operating
    production = (ratios @ daily.values / 3)[:, None] * sizes
    cycles = billing_profiles(daily, ratios) if p.metering != "custom" else None
    allowed = np.array([soiling.permitted(p, m) for m in methods])[:, None]
    eligible = allowed & (setup + sizes * p.cost <= (p.budget or np.inf))

    def rank(profile):
        score = np.empty_like(production)
        for m in np.unique(methods):
            rows = methods == m
            score[rows] = finance.flows(
                profile,
                sizes,
                production[rows],
                setup[rows],
                annual[rows],
                cycles=cycles[rows, None, :] if cycles is not None else None,
            )["npv"]
        ranking = np.where(eligible, score, -np.inf)
        return score, ranking.argmax(axis=0), ranking.max(axis=0).argmax()

    score, optimal, j = rank(p)
    i = optimal[j]
    kw = sizes[j]

    def project(row, factor=1.0, *, profile=p, col=j):
        return finance.flows(
            profile,
            sizes[col],
            production[row, col],
            setup[row, 0],
            annual[row, col],
            factor,
            cycles=cycles[row] if cycles is not None else None,
        )

    details = finance.metrics(project(i))
    support = finance.subsidy(p, kw)
    central = finance.central_support(p, kw)
    terms = dict(
        subsidy=support,
        centralSupport=central,
        stateSupport=support - central,
        networkRate=tn.network_rate(p, kw),
        fixedMonthly=tn.fixed_monthly(p),
        feedRate=(3.61 if kw <= 10 else 3.37) if p.metering == "feed_in" else None,
    )
    if quoted_kw is not None:
        return dict(
            kw=kw,
            **details,
            **terms,
            cleaning=soiling.METHODS[methods[i]] if air else None,
        )

    def sensitivity():
        # Keep the displayed capacity fixed but reselect cleaning at every
        # size, so the alternative decision matches a separate assessment.
        other = p.model_copy(update={"self_use": 40 if p.self_use > 40 else 70})
        values, choices, best = rank(other)
        row = choices[j]
        alt = project(row, profile=other)
        return dict(
            percent=other.self_use,
            bestKw=sizes[best],
            bestNpv=values[choices[best], best],
            npv=values[row, j],
            net=alt["cash"][0],
            kwh=production[row, j],
            selfUsed=alt["consumed"][0],
            method=soiling.METHODS[methods[row]] if air else None,
        )

    def alternative(col, row):
        k = sizes[col]
        flow = project(row, col=col)
        return dict(
            kw=k,
            npv=score[row, col],
            kwh=production[row, col],
            method=soiling.METHODS[methods[row]] if air else "Unadjusted",
            investment=flow["capex"],
            equity=flow["equity"],
            payback=finance.payback(flow["equity"], flow["cash"]),
            net=flow["cash"][0],
        )

    clean = daily.sum() / 3 * kw
    before = finance.flows(
        p,
        kw,
        clean,
        0.0,
        0.0,
        cycles=billing_profiles(daily, np.ones((1, len(daily))))[0]
        if cycles is not None
        else None,
    )["benefit"][0]
    scenarios = [
        dict(name=label, **finance.metrics(project(i, factor)))
        for label, factor in [
            ("Conservative", 0.9),
            ("Expected", 1.0),
            ("Optimistic", 1.1),
        ]
    ]
    cleaning = []
    baseline = project(0)
    for m in np.unique(methods):
        rows = np.flatnonzero(methods == m)
        row = rows[score[rows, j].argmax()]
        benefit = project(row)["benefit"][0] - baseline["benefit"][0]
        net = benefit - annual[row, j]
        cleaning.append(
            dict(
                name=soiling.METHODS[m],
                interval=int(intervals[row]),
                count=counts[row],
                setup=setup[row, 0],
                water=litres[row, j],
                service=fixed[row, 0],
                operating=operating[row, j],
                efficiency=[0, 95, 95, 80, 90][m],
                recovered=production[row, j] - production[0, j],
                value=benefit,
                net=net,
                payback=setup[row, 0] / net if net > 0 else None,
                delta=score[row, j] - score[0, j],
                eligible=bool(eligible[row, j]),
                chosen=bool(row == i),
            )
        )
    generation = daily * ratios[i] * kw
    losses = 100 * (1 - ratios)
    return dict(
        kw=kw,
        climate=climate,
        financial=details,
        sensitivity=sensitivity(),
        withoutSubsidy=finance.metrics(
            project(
                i, profile=p.model_copy(update={"subsidy": False, "tn_subsidy": False})
            )
        )
        if p.subsidy
        else None,
        grid=meta,
        forecast=forecast,
        air=air,
        loss=clean - production[i, j],
        lostValue=before - details["billSavings"],
        clean=clean,
        dust=[
            dict(day=str(d.date()), rainOnly=round(a, 3), selected=round(b, 3))
            for d, a, b in zip(daily.index, losses[0], losses[i])
        ]
        if air
        else [],
        monthly=(generation.groupby(daily.index.month).sum() / 3).tolist(),
        scenarios=scenarios,
        cleaning=cleaning if air else [],
        usage=finance.demand(p),
        **terms,
        alternatives=[alternative(col, row) for col, row in enumerate(optimal)],
    )
