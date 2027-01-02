import { fmt, money, type Saved, type Report } from "./data";

const delta = (a: number, b: number) => {
  const n = Math.round(a) - Math.round(b);
  return (n > 0 ? "+" : n < 0 ? "−" : "") + money(Math.abs(n));
};
const years = (v: number | null | undefined) =>
  v === undefined
    ? "Recalculate"
    : v === null
      ? "Over 25 years"
      : fmt(v, " years");

export function decision(kw: number, npv: number) {
  return npv > 0 ? fmt(kw, " kWp") : "No positive NPV";
}

export function Daytime({ item }: { item: Saved }) {
  const { report: r, data: d } = item;
  const a = r.sensitivity,
    f = r.financial;
  if (!a)
    return (
      <p className="notice">
        Earlier report · rerun your assessment to compare daytime use and
        per-size payback.
      </p>
    );
  const reversed = a.bestNpv > 0 !== f.npv > 0;
  const changed = a.bestKw !== r.kw && a.bestNpv > 0 && f.npv > 0;
  const cases = [
    {
      percent: d.self_use,
      bestKw: r.kw,
      bestNpv: f.npv,
      method: r.cleaning.find((x) => x.chosen)?.name,
      ...f,
    },
    a,
  ];
  return (
    <section className="decision">
      <h3>What if daytime use changes?</h3>
      {(reversed || changed) && (
        <p className="notice" role="status">
          <strong>
            {reversed
              ? "The decision reverses."
              : "The preferred size changes."}
          </strong>{" "}
          {cases.map((x) =>
            x.bestNpv > 0
              ? "At " +
                x.percent +
                "%, the model favours " +
                x.bestKw +
                " kWp. "
              : "At " +
                x.percent +
                "%, none of the " +
                r.alternatives.length +
                " tested sizes recovers its discounted cost. ",
          )}
          Check daytime appliance use and export terms before choosing.
        </p>
      )}
      <p>
        Both cases use {r.kw} kWp and expected production. The model reselects
        cleaning for each case, so output can differ. These percentages are
        assumptions.
      </p>
      <div className="choiceGrid">
        {cases.map((x, i) => (
          <article key={x.percent} className="choice">
            <strong>
              {x.percent}% self-use · {i ? "Stress test" : "Base case"}
            </strong>
            <dl>
              <div>
                <dt>Output</dt>
                <dd>{fmt(x.kwh, " kWh")}</dd>
              </div>
              <div>
                <dt>Used directly</dt>
                <dd>{fmt(x.selfUsed, " kWh")}</dd>
              </div>
              <div>
                <dt>Annual demand covered</dt>
                <dd>{fmt((x.selfUsed * 100) / (12 * r.usage), "%")}</dd>
              </div>
              <div>
                <dt>Year one net</dt>
                <dd>{money(x.net)}</dd>
              </div>
              <div>
                <dt>25-year NPV</dt>
                <dd>{money(x.npv)}</dd>
              </div>
              <div>
                <dt>Cleaning</dt>
                <dd>{x.method ?? "Excluded"}</dd>
              </div>
              <div>
                <dt>Across all sizes</dt>
                <dd>{decision(x.bestKw, x.bestNpv)}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
      <p className="note">
        {d.metering === "net" &&
          "Net metering offsets imports in units, so direct use does not change the bill. "}
        Self-use is capped by demand{" "}
        {d.metering && d.metering !== "custom"
          ? "each billing cycle"
          : "each year"}
        . Annual demand is {fmt(12 * r.usage, " kWh")}. Demand covered divides
        direct use by household consumption. Monthly bills cannot establish
        hourly overlap. Net present value (NPV) discounts future cash flows and
        subtracts upfront equity. Simple payback ignores discounting.
      </p>
    </section>
  );
}

export function NearbySizes({ r }: { r: Report }) {
  const current = r.alternatives.find((x) => x.kw === r.kw)!;
  if (current.investment === undefined) return null;
  const price = current.investment;
  const cheaper = r.alternatives
    .filter((x) => x.investment !== undefined && x.investment < price)
    .sort((a, b) => b.npv - a.npv)[0];
  const larger = r.alternatives.find((x) => x.kw > r.kw);
  return (
    <>
      <h3>What does one more panel buy?</h3>
      {larger?.investment !== undefined ? (
        <p>
          One more panel changes investment by{" "}
          <strong>{delta(larger.investment, price)}</strong>, first-year net
          savings by <strong>{delta(larger.net, current.net)}</strong> and
          25-year NPV by <strong>{delta(larger.npv, current.npv)}</strong>.
        </p>
      ) : (
        <p>This size reaches your roof, budget or model limit.</p>
      )}
      <div className="choiceGrid sizes">
        {[current, cheaper, larger].map(
          (x, i) =>
            x &&
            x.investment !== undefined && (
              <article
                className={"choice " + (!i ? "preferred" : "")}
                key={x.kw}
              >
                <strong>
                  {x.kw} kWp ·{" "}
                  {i === 0
                    ? current.npv > 0
                      ? "Preferred"
                      : "Highest NPV"
                    : i === 1
                      ? "Lower cost"
                      : "Next larger"}
                </strong>
                <dl>
                  <div>
                    <dt>Investment</dt>
                    <dd>{money(x.investment)}</dd>
                  </div>
                  <div>
                    <dt>Year one net</dt>
                    <dd>{money(x.net)}</dd>
                  </div>
                  <div>
                    <dt>Simple payback</dt>
                    <dd>{years(x.payback)}</dd>
                  </div>
                  <div>
                    <dt>25-year NPV</dt>
                    <dd>{money(x.npv)}</dd>
                  </div>
                </dl>
                {i > 0 && (
                  <p className="note">
                    vs {r.kw} kWp · {delta(x.investment, price)} investment ·{" "}
                    {delta(x.net, current.net)} net in year one
                  </p>
                )}
              </article>
            ),
        )}
      </div>
      <p className="note">
        Investment includes cleaning equipment and deducts assumed support.
        Payback uses each size’s own equity and cash flows. Differences use
        rounded amounts.
      </p>
    </>
  );
}

export function BeforeDecision({ item }: { item: Saved }) {
  const { data: d, report: r } = item;
  const f = r.financial,
    best = r.cleaning.find((x) => x.chosen);
  return (
    <section className="before">
      <h3>Before you decide</h3>
      <div className="columns">
        <div>
          <strong>Year one · expected case</strong>
          {f.charges !== undefined && f.remaining !== undefined && (
            <dl>
              <div>
                <dt>Energy charges before solar</dt>
                <dd>{money(f.charges)}</dd>
              </div>
              <div>
                <dt>Remaining energy charges</dt>
                <dd>{money(f.remaining)}</dd>
              </div>
              <div>
                <dt>Fixed charges · excluded</dt>
                <dd>
                  {r.fixedMonthly == null
                    ? "Unknown"
                    : money(r.fixedMonthly) + "/month"}
                </dd>
              </div>
              <div>
                <dt>
                  {d.metering === "net"
                    ? "Unused units on 31 March"
                    : "Export credit"}
                </dt>
                <dd>
                  {d.metering === "net"
                    ? fmt(f.lapsed ?? 0, " kWh")
                    : money(f.exportCredit!)}
                </dd>
              </div>
              {!!r.networkRate && (
                <div>
                  <dt>Less network fees · ₹{fmt(r.networkRate, "", 2)}/kWh</dt>
                  <dd>{money(f.network!)}</dd>
                </div>
              )}
              <div>
                <dt>Savings after credits and fees</dt>
                <dd>{money(f.billSavings)}</dd>
              </div>
              <div>
                <dt>Less upkeep</dt>
                <dd>{money(d.upkeep * r.kw)}</dd>
              </div>
              <div>
                <dt>Less cleaning</dt>
                <dd>
                  {best ? money(best.service + best.operating) : "Excluded"}
                </dd>
              </div>
              <div>
                <dt>Less loan payments</dt>
                <dd>{money(f.loanPayment!)}</dd>
              </div>
              <div>
                <dt>Net after expenses</dt>
                <dd>{money(f.net)}</dd>
              </div>
            </dl>
          )}
        </div>
        <div>
          <strong>Confirm the details</strong>
          <p>
            Taxes are excluded.{" "}
            {r.feedRate && (
              <>
                Base export rate ₹{r.feedRate}/kWh plus estimated evening
                premium.{" "}
              </>
            )}
            {d.provider === "TNPDCL" &&
              !d.sanctioned_load &&
              "Sanctioned load unknown. Verify the connection limit. "}
          </p>
          {d.subsidy && r.centralSupport !== undefined && (
            <p>
              Assumed central support {money(r.centralSupport)} and Tamil Nadu
              support {money(r.stateSupport ?? 0)}.{" "}
              {d.tn_subsidy &&
                !r.stateSupport &&
                "No state amount modelled at this size. "}
              Allow for the full price before payment.
            </p>
          )}
          <p>
            Check the usable roof layout, daytime demand, export agreement,
            itemised price and eligibility with your utility and installer.
            Approval and savings are not guaranteed.
          </p>
          <p className="links">
            <a href="https://www.pmsuryaghar.gov.in/">PM Surya Ghar portal</a>
            <a href="https://mnre.gov.in/static/uploads/2025/07/f33438b00a6b6ef9609cd33aae52ba60.pdf">
              MNRE scheme guidance
            </a>
            {d.provider === "TNPDCL" && (
              <a href="https://www.tnpdcl.org/en/tnpdcl/online-services/online-sevices/">
                TNPDCL online services
              </a>
            )}
          </p>
          {r.withoutSubsidy && (
            <>
              <strong>Same system with and without support</strong>
              {[f, r.withoutSubsidy].map((v, i) => (
                <p key={i}>
                  {i
                    ? "No subsidy"
                    : "With " + money(r.subsidy) + " assumed support"}{" "}
                  · {money(v.investment)} invested · {money(v.npv)} NPV ·{" "}
                  {years(v.payback)} simple payback
                </p>
              ))}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
