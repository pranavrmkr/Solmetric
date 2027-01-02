import { useState } from "react";
import { fmt, money, type Saved } from "./data";

import { periodEstimate } from "./periodEstimate";

const periods = [
  { months: 1, label: "Monthly" },
  { months: 2, label: "Two months" },
  { months: 12, label: "Yearly" },
];

export function YearOne({ item }: { item: Saved }) {
  const { financial: f, kw } = item.report;
  const [months, setMonths] = useState(item.data.ui?.months ?? 1);
  const { before, after, savings, generated, direct, exported } =
    periodEstimate(f, months);
  const scale = Math.max(before ?? 0, Math.abs(after ?? 0));
  const credit = after !== null && after < 0;
  return (
    <section className="yearOne" aria-label="Year one comparison">
      <div className="row">
        <h3>Electricity in year one</h3>
        <div className="periods" role="group" aria-label="Average period">
          {periods.map((period) => (
            <button
              type="button"
              key={period.months}
              aria-pressed={months === period.months}
              onClick={() => setMonths(period.months)}
            >
              {period.label}
            </button>
          ))}
        </div>
      </div>
      <div className="energyComparison" aria-live="polite">
        <div>
          <h4>Electricity charges</h4>
          {before !== null && after !== null ? (
            <>
              <div className="chargeRow">
                Before solar
                <i aria-hidden="true">
                  <span
                    style={{ width: scale ? (before / scale) * 100 + "%" : 0 }}
                  />
                </i>
                <strong>{money(before)}</strong>
              </div>
              <div className="chargeRow">
                {credit ? "Net credit" : "With solar"}
                <i aria-hidden="true">
                  <span
                    style={{
                      width: scale ? (Math.abs(after) / scale) * 100 + "%" : 0,
                    }}
                  />
                </i>
                <strong>{money(Math.abs(after))}</strong>
              </div>
              <p>
                <strong>
                  {money(Math.abs(savings))} {savings < 0 ? "more" : "saved"}
                </strong>{" "}
                after fees and credits
              </p>
            </>
          ) : (
            <p>Recalculate this saved report to compare charges.</p>
          )}
        </div>
        <div>
          <h4>
            Solar generation <strong>{fmt(generated, " kWh")}</strong>
          </h4>
          <div
            className="energyBar"
            aria-hidden="true"
            style={generated > 0 ? undefined : { background: "var(--line)" }}
          >
            <span
              style={{
                width: generated > 0 ? (direct / generated) * 100 + "%" : 0,
              }}
            />
          </div>
          <div className="splitLabels">
            <span>
              Used on site <strong>{fmt(direct, " kWh")}</strong>
            </span>
            <span>
              Exported <strong>{fmt(exported, " kWh")}</strong>
            </span>
          </div>
          <p>
            {fmt(f.kwh / 365, " kWh/day")} on average ·{" "}
            {fmt(f.kwh / (kw * 365), " kWh/day per kWp", 2)}
          </p>
        </div>
      </div>
      <p className="note">
        {months === 12
          ? "Rounded year-one totals."
          : "Rounded averages from year one. Actual bills vary by season."}{" "}
        Fixed charges, taxes, maintenance and loan payments are excluded.
        {credit && " A net credit does not guarantee a cash payout."}
      </p>
    </section>
  );
}
