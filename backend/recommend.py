import numpy as np

from . import finance, soiling, solar


def assess(p, w, meta, pm, forecast):
    daily, climate = solar.model(p, w)
    panels = min(200, int(p.area // 3))
    if p.budget:
        panels = min(panels, int(p.budget / (0.5 * p.cost)))
    if panels < 1:
        raise ValueError("Allow at least 3 m² and the gross cost of one 500 W panel.")
    sizes = np.arange(1, panels + 1) * 0.5
    air, ratios, counts, methods, intervals = soiling.strategies(p, w, pm)
    setup, litres, fixed, operating = soiling.costs(p, methods, counts, sizes)
    annual = fixed + operating
    production = (ratios @ daily.values / 3)[:, None] * sizes
    score = np.empty_like(production)
    for m in np.unique(methods):
        rows = methods == m
        score[rows] = finance.flows(
            p, sizes, production[rows], setup[rows], annual[rows]
        )["npv"]
    allowed = np.array([soiling.permitted(p, m) for m in methods])[:, None]
    eligible = allowed & (setup + sizes * p.cost <= (p.budget or np.inf))
    ranking = np.where(eligible, score, -np.inf)
    optimal = ranking.argmax(axis=0)
    i, j = np.unravel_index(ranking.argmax(), ranking.shape)
    kw = sizes[j]

    def project(row, factor=1.0):
        return finance.flows(
            p, kw, production[row, j], setup[row, 0], annual[row, j], factor
        )

    details = finance.metrics(project(i))
    clean = daily.sum() / 3 * kw
    before = finance.flows(p, kw, clean, 0.0, 0.0)["benefit"][0]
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
        subsidy=finance.subsidy(p, kw),
        alternatives=[
            dict(
                kw=k,
                npv=score[row, col],
                kwh=production[row, col],
                method=soiling.METHODS[methods[row]] if air else "Unadjusted",
                net=finance.flows(
                    p, k, production[row, col], setup[row, 0], annual[row, col]
                )["cash"][0],
            )
            for col, (row, k) in enumerate(zip(optimal, sizes))
        ],
    )
