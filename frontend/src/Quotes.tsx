import { useState } from "react";
import { api, fmt, money, payload, type Financial, type Saved } from "./data";

const fields = {
  kw: "Capacity (kWp)",
  total: "Total installed price including taxes (₹)",
  maintenance: "Annual upkeep excluding cleaning (₹)",
  panels: "Panel model and quantity",
  inverter: "Inverter model",
  warranty: "Panel, inverter and labour warranties",
  taxes: "Tax details",
  exclusions: "Exclusions (enter None if complete)",
};
type Entry = Partial<Record<keyof typeof fields, string>>;
type Result = Financial & {
  kw: number;
  subsidy: number;
  centralSupport: number;
  stateSupport: number;
  cleaning: string | null;
};
const keys = Object.keys(fields) as (keyof typeof fields)[];

export function Quotes({ item }: { item: Saved }) {
  const [offers, edit] = useState<Entry[]>([{}, {}]);
  const [outcome, show] = useState<Result[]>();
  const [busy, wait] = useState(false);
  const [error, fail] = useState("");
  const gaps = offers.map((o) => keys.filter((k) => !o[k]?.trim()));
  const missing = gaps.some((row) => row.length);
  const comparable = outcome && outcome.every((r) => r.cleaning !== null);
  async function compare() {
    if (missing) {
      fail("Complete both quotes before comparing.");
      return;
    }
    wait(true);
    fail("");
    try {
      show(
        await api<Result[]>("quotes", {
          profile: payload(item.site, item.data),
          quotes: offers.map((o) => ({
            kw: Number(o.kw),
            total: Number(o.total),
            maintenance: Number(o.maintenance),
          })),
        }),
      );
    } catch (e) {
      fail(e instanceof Error ? e.message : "Quote comparison failed.");
    } finally {
      wait(false);
    }
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        compare();
      }}
    >
      <h3>Compare two installer quotes</h3>
      <p>
        Use the same roof, electricity, loan and subsidy assumptions. Enter
        written prices before support. Equipment details are for your review.
        The model uses the same yield per kWp for both offers before cleaning.
        Only size, total price and upkeep go to the calculator with your
        household inputs. Quote drafts stay on this screen.
      </p>
      <div className="choiceGrid">
        {offers.map((o, i) => (
          <fieldset key={i} disabled={busy} className="choice quote">
            <legend>Quote {i ? "B" : "A"}</legend>
            {keys.map((key) => {
              const numeric = ["kw", "total", "maintenance"].includes(key);
              return (
                <label key={key}>
                  {fields[key]}
                  <input
                    type={numeric ? "number" : "text"}
                    min={key === "maintenance" ? 0 : 0.01}
                    step="any"
                    maxLength={200}
                    value={o[key] ?? ""}
                    onChange={(e) => {
                      edit(
                        offers.map((v, j) =>
                          j === i ? { ...v, [key]: e.target.value } : v,
                        ),
                      );
                      show(undefined);
                      fail("");
                    }}
                  />
                </label>
              );
            })}
            {gaps[i].length > 0 && (
              <p className="note">
                Missing {gaps[i].length} items · next add{" "}
                {fields[gaps[i][0]].toLowerCase()}
              </p>
            )}
          </fieldset>
        ))}
      </div>
      <button className="primary" disabled={busy}>
        {busy ? "Comparing…" : "Compare quotes"}
      </button>
      {error && <p role="alert">{error}</p>}
      {outcome && (
        <div role="status">
          <h3>
            {!comparable
              ? "Cleaning data unavailable · no ranking"
              : Math.round(outcome[0].npv) === Math.round(outcome[1].npv)
                ? "Same rounded NPV"
                : "Quote " +
                  (outcome[0].npv > outcome[1].npv ? "A" : "B") +
                  " has higher modelled NPV"}
          </h3>
          <p>
            Check warranties and exclusions before comparing value. The model
            does not price these. Both offers are evaluated even if they exceed
            your budget.
          </p>
          <div className="choiceGrid">
            {outcome.map((r, i) => (
              <article key={i} className="choice">
                <strong>
                  Quote {i ? "B" : "A"} · {r.kw} kWp
                </strong>
                <dl>
                  {[
                    ["Written price", money(Number(offers[i].total))],
                    [
                      "Central / state support",
                      money(r.centralSupport) + " / " + money(r.stateSupport),
                    ],
                    ["Year one network fees", money(r.network ?? 0)],
                    [
                      "Price after support",
                      money(Number(offers[i].total) - r.subsidy),
                    ],
                    ["Cleaning plan", r.cleaning ?? "Excluded"],
                    ["Including cleaning setup", money(r.investment)],
                    ["Own funds after support", money(r.equity)],
                    ["Year one loan payments", money(r.loanPayment ?? 0)],
                    ["Year one net", money(r.net)],
                    ["Payback", fmt(r.payback, " years")],
                    ["25-year NPV", money(r.npv)],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
                {!!item.data.budget &&
                  r.investment + r.subsidy > item.data.budget && (
                    <p className="notice">Above budget before support</p>
                  )}
              </article>
            ))}
          </div>
        </div>
      )}
    </form>
  );
}
