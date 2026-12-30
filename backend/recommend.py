import numpy as np

from . import finance, solar


def assess(p, w, meta, pm, forecast):
    daily, climate = solar.model(p, w)
    panels = min(200, int(p.area // 3))
    if p.budget:
        panels = min(panels, int(p.budget / (0.5 * p.cost)))
    if panels < 1:
        raise ValueError("Allow at least 3 m² and the gross cost of one 500 W panel.")
    kw = np.arange(1, panels + 1) * 0.5
    energy = daily.sum() / 3 * kw
    zeros = kw * 0
    f = finance.flows(p, kw, energy, zeros, zeros)
    best = int(f["npv"].argmax())
    power = kw[best]
    details = finance.metrics(finance.flows(p, power, energy[best], 0.0, 0.0))
    return dict(
        kw=power,
        climate=climate,
        financial=details,
        grid=meta,
        forecast=forecast,
        monthly=(daily.groupby(daily.index.month).sum() / 3 * power).tolist(),
        alternatives=[dict(kw=k, npv=n) for k, n in zip(kw, f["npv"])],
    )
