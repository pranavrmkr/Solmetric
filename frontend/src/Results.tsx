import { useState } from "react";
import {
  api,
  money,
  fmt,
  months,
  payload,
  type Saved,
  publicLocation,
  rateLabels,
} from "./data";
import { Daytime, NearbySizes, BeforeDecision } from "./Decision";
import { Quotes } from "./Quotes";
import { YearOne } from "./YearOne";
import { Save, Pencil, Download } from "lucide-react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
  ResponsiveContainer,
  ReferenceLine,
  Legend,
} from "recharts";
import "./report.css";
import { SiteCheck } from "./SiteCheck";

type Props = { item: Saved; edit: () => void; save: () => void };
type Comparison = {
  nasa: { ghi: number; temperature: number } | null;
  pvgis: { yieldKwh: number; dataset: { radiation_db: string } } | null;
};
function Facts({ values }: { values: [string, string][] }) {
  return (
    <dl>
      {values.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
const tabs = [
  "Solar potential",
  "Cleaning & water",
  "Finances",
  "Compare sizes",
  "Installer quotes",
];
export function Results({ item, edit, save }: Props) {
  const { report: r, data: d, site } = item,
    base = r.financial,
    c = r.climate,
    a = r.air;
  const [tab, view] = useState(0),
    [precise, include] = useState(false),
    [scenario, choose] = useState(1),
    [comparison, show] = useState<Comparison>(),
    [waiting, wait] = useState(false),
    [failure, fail] = useState("");
  const f = r.scenarios[scenario];
  const best = r.cleaning.find((x) => x.chosen),
    sprinkler = r.cleaning[3];
  const daily = r.dust.slice(-120);
  const last = r.forecast?.at(-1)?.day;
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());
  const expired = last && last < today;
  const rain = r.forecast?.find(
    (x) => x.day >= today && x.mm >= d.rain_threshold,
  );
  const [importLabel, exportLabel] = rateLabels(d, r.networkRate === undefined);
  const stress = r.sensitivity;
  const reversed = stress && stress.bestNpv > 0 !== base.npv > 0;
  async function compare() {
    wait(true);
    fail("");
    try {
      show(await api<Comparison>("compare", payload(site, d)));
    } catch {
      fail("Could not check the other sources. Try again later.");
    } finally {
      wait(false);
    }
  }
  async function pdf() {
    try {
      const { download } = await import("./pdf");
      download(item, precise);
    } catch {
      fail("PDF generation failed. Please retry.");
    }
  }
  return (
    <section className="surface report">
      <div className="reportSummary">
        <div>
          <h2>
            {base.npv > 0 ? "Recommended system" : "Reconsider installation"}
          </h2>
          <p className="caseLabel">
            Expected production · {d.self_use}% self-use assumption
          </p>
        </div>
        <div className="metrics">
          {[
            ["Capacity", fmt(r.kw, " kWp")],
            ["Investment", money(base.investment)],
            ["Year one net savings", money(base.net)],
            [
              "Payback",
              base.payback !== null
                ? fmt(base.payback, " years")
                : "Over 25 years",
            ],
          ].map(([k, v]) => (
            <div key={k}>
              {k}
              <strong>{v}</strong>
            </div>
          ))}
        </div>
        <div className="tools">
          <button className="secondary" onClick={edit}>
            <Pencil />
            Edit inputs
          </button>
          <button className="secondary" onClick={save}>
            <Save />
            Save report
          </button>
          <button
            className="primary"
            onClick={() => {
              include(false);
              document
                .querySelector<HTMLDialogElement>("#share-report")
                ?.showModal();
            }}
          >
            <Download /> Download PDF
          </button>
        </div>
      </div>
      <dialog id="share-report" aria-labelledby="share-title">
        <h2 id="share-title">Share your report</h2>
        <p>
          Includes expected savings, production, household use, costs,
          assumptions and cleaning. Installer quote details and full street
          addresses are excluded.
        </p>
        <p className="hint">
          Location · {publicLocation(site)}
          {precise
            ? " · " + site.lat.toFixed(5) + " N, " + site.lon.toFixed(5) + " E"
            : ""}
        </p>
        <label className="check">
          <input
            type="checkbox"
            checked={precise}
            onChange={(e) => include(e.target.checked)}
          />
          Include precise roof coordinates
        </label>
        {reversed && (
          <p className="notice">
            Changing daytime self-use reverses this decision. Check the
            comparison in the PDF.
          </p>
        )}
        <form method="dialog" className="actions">
          <button className="secondary">Cancel</button>
          <button className="primary" onClick={pdf}>
            Create PDF
          </button>
        </form>
      </dialog>
      {d.subsidy && r.centralSupport !== undefined && (
        <div className="hint assistanceSummary">
          <strong>
            Installation after assistance · {money(d.cost * r.kw - r.subsidy)}
          </strong>
          <div>
            {money(d.cost * r.kw)} estimated installation cost less{" "}
            {money(r.centralSupport)} PM Surya Ghar
            {d.special_category ? " (special category)" : ""}
            {d.property === "Housing society" ? " for common facilities" : ""}
            {d.tn_subsidy && (
              <> and {money(r.stateSupport ?? 0)} Tamil Nadu assistance</>
            )}
            . Cleaning equipment is separate. Confirm approval before relying on
            these amounts.
          </div>
          {d.scheme_loan && (
            <div>
              {r.kw <= 3 ? (
                <>
                  Estimated loan {money(base.investment - base.equity)} ·{" "}
                  {money((base.loanPayment ?? 0) / 12)} per month for 10 years
                  at 5.75%. Estimated own funds after support{" "}
                  {money(base.equity)}.
                </>
              ) : (
                "This size exceeds 3 kWp. The estimate uses cash without a scheme loan."
              )}
            </div>
          )}
        </div>
      )}
      {reversed && (
        <p className="notice">
          <strong>Recommendation changes at {stress.percent}% self-use.</strong>{" "}
          Check the daytime comparison before choosing a system.
        </p>
      )}
      <p>
        {r.kw * 2} panels use about {r.kw * 6} m².{" "}
        {base.npv > 0
          ? "This size gives the highest 25-year net present value"
          : "Even the best size has a non-positive net present value"}{" "}
        ({money(base.npv)}) among {r.alternatives.length} options within your
        roof and budget limits.{" "}
        {best &&
          "Best cleaning strategy — " +
            best.name.toLowerCase() +
            (best.interval
              ? best.name === "Weather-based wash"
                ? " after " + best.interval + " dry days if rain is not due."
                : " every " + best.interval + " days."
              : ".")}
      </p>
      {!a && (
        <p role="alert">
          Air data unavailable. Generation and savings exclude dust and
          cleaning. Retry before deciding.
        </p>
      )}
      <YearOne item={item} />
      <dl className="basis" aria-label="Report assumptions">
        <div>
          <dt>Site</dt>
          <dd>
            {site.confirmed ? "Roof checked" : "Approximate location"} ·{" "}
            {item.date}
          </dd>
        </div>
        <div>
          <dt>Weather</dt>
          <dd>2023–2025 hourly data</dd>
        </div>
        <div>
          <dt>Usage</dt>
          <dd>
            {fmt(r.usage, " kWh/month")} · {d.provider}
          </dd>
        </div>
        <div>
          <dt>Rates</dt>
          <dd>
            {d.ui?.confirmed
              ? "Arrangement checked by user"
              : "Rates unconfirmed"}
          </dd>
        </div>
        <div>
          <dt>Import</dt>
          <dd>{importLabel}</dd>
        </div>
        <div>
          <dt>Export</dt>
          <dd>{exportLabel}</dd>
        </div>
      </dl>
      {failure && <p role="alert">{failure}</p>}
      <div className="tabs" role="group" aria-label="Report sections">
        {tabs.map((name, i) => (
          <button key={name} aria-pressed={tab === i} onClick={() => view(i)}>
            {name}
          </button>
        ))}
      </div>
      {tab === 0 && (
        <>
          <Daytime item={item} />
          <h3>Monthly electricity generation</h3>
          <p>
            {fmt(base.kwh, " kWh")} in year one. A ±10% production sensitivity
            gives {fmt(r.scenarios[0].kwh)} to {fmt(r.scenarios[2].kwh, " kWh")}
            . This range is an assumption.
          </p>
          <div className="chart">
            <ResponsiveContainer>
              <BarChart
                data={months.map((month, i) => ({
                  month,
                  kWh: Math.round(r.monthly[i]),
                }))}
              >
                <CartesianGrid vertical={false} stroke="var(--line)" />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tickMargin={8}
                />
                <YAxis width={44} axisLine={false} tickLine={false} />
                <Tooltip cursor={false} isAnimationActive={false} />
                <Bar
                  activeBar={{ fill: "#f7b932" }}
                  isAnimationActive={false}
                  dataKey="kWh"
                  radius={[4, 4, 0, 0]}
                  fill="#207455"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="columns">
            <div>
              <h3>Solar resource</h3>
              <Facts
                values={[
                  ["Horizontal sunlight", fmt(c.ghi, " kWh/m²/day", 2)],
                  ["On tilted panels", fmt(c.poa, " kWh/m²/day", 2)],
                  ["Temperature loss", fmt(c.thermal, "%")],
                  ["Shading loss", fmt(c.shade, "%")],
                  ["Before surface dust", fmt(r.clean, " kWh/year")],
                  [
                    "After surface dust",
                    a ? fmt(base.kwh, " kWh/year") : "Unavailable",
                  ],
                  [
                    "Avoided emissions estimate",
                    fmt((base.kwh * d.carbon) / 1000, " t CO₂/year"),
                  ],
                ]}
              />
            </div>
            <div>
              <h3>Environmental conditions</h3>
              <Facts
                values={[
                  ["Average temperature", fmt(c.temp, " °C")],
                  ["Annual rain", fmt(c.rain, " mm")],
                  ["Humidity", fmt(c.humidity, "%")],
                  ["Wind", fmt(c.wind, " m/s")],
                  ["Cloud cover", fmt(c.cloud, "%")],
                  [
                    "PM2.5 / PM10",
                    a
                      ? fmt(a.pm25) + " / " + fmt(a.pm10, " µg/m³")
                      : "Unavailable",
                  ],
                  [
                    "Atmospheric dust",
                    a ? fmt(a.dust, " µg/m³") : "Unavailable",
                  ],
                ]}
              />
            </div>
          </div>
          <details>
            <summary>Monthly peak sun hours and generation</summary>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Horizontal peak sun hours</th>
                    <th>Electricity (kWh)</th>
                  </tr>
                </thead>
                <tbody>
                  {months.map((m, i) => (
                    <tr key={m}>
                      <td>{m}</td>
                      <td>{fmt(c.sun[i])}</td>
                      <td>{fmt(r.monthly[i])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
          <h3>Source checks</h3>
          <p>
            Open-Meteo ERA5 grid {r.grid.grid.join(", ")} ·{" "}
            {r.grid.interpolated} hourly gaps interpolated.{" "}
            {a &&
              "CAMS grid " +
                a.grid.map((v) => fmt(v, "", 2)).join(", ") +
                " · " +
                a.interpolated +
                " hours interpolated."}{" "}
            These regional estimates can miss local shadows and dust. Emissions
            use {d.carbon} kg CO₂ per kWh generated.
          </p>
          <p>
            Annual yield before dust in 2023, 2024 and 2025 was{" "}
            {c.years.map((x) => fmt(x, "", 0)).join(" / ")} kWh/kWp
            respectively.
          </p>
          {comparison ? (
            <>
              <p>
                NASA POWER ·{" "}
                {comparison.nasa
                  ? fmt(comparison.nasa.ghi, " kWh/m²/day", 2) +
                    " and " +
                    fmt(comparison.nasa.temperature, " °C")
                  : "Unavailable"}
              </p>
              <p>
                PVGIS ·{" "}
                {comparison.pvgis
                  ? fmt(comparison.pvgis.yieldKwh, " kWh/kWp/year") +
                    " using " +
                    comparison.pvgis.dataset.radiation_db +
                    " with 14% generic losses. Different reference years and losses can change yield."
                  : "Unavailable"}
              </p>
            </>
          ) : (
            <button
              className="secondary compare"
              onClick={compare}
              disabled={waiting}
            >
              {waiting ? "Checking sources…" : "Compare NASA POWER and PVGIS"}
            </button>
          )}
          <SiteCheck site={site} />
        </>
      )}
      {tab === 1 && a && best && (
        <>
          <h3>Panel cleaning</h3>
          <div className="hint">
            <strong>
              {best.name} · {fmt(best.count)} washes per year on average
            </strong>
            {best.name === "Weather-based wash" && (
              <p>
                Wait for {best.interval} days since the last qualifying rain or
                wash. Skip washing if rain of at least {d.rain_threshold} mm is
                due today or in the next two days. Rain resets the count, so
                some years need no washes.
              </p>
            )}
            <p>
              Compared with rain alone, {money(best.value)} recovered less{" "}
              {money(best.service + best.operating)} service and operating costs
              leaves {money(best.net)} in year one, before equipment costs.
            </p>
          </div>
          <p>
            {best.name} has the highest eligible net present value. Estimated
            residual dust loss is {fmt(r.loss, " kWh")} ({money(r.lostValue)})
            per year. This strategy uses {fmt(best.water, " litres/year")} of
            cleaning water. The longest stretch below {d.rain_threshold} mm of
            daily rain was {a.dry} days.
          </p>
          {(d.traffic || d.construction || a.extrapolated) && (
            <p className="notice">
              Check panels locally.{" "}
              {a.extrapolated
                ? "High deposition exceeded the HSU calibration range. "
                : ""}
              {(d.traffic || d.construction) &&
                "Local traffic or construction dust is outside the grid model."}
            </p>
          )}
          <h3>Rain outlook</h3>
          <p>
            {expired
              ? "This saved outlook has expired. Rerun the assessment for current rain data."
              : !r.forecast
                ? "Forecast unavailable. Check local weather before cleaning."
                : rain
                  ? "Postpone washing if possible. Rain forecast for " +
                    rain.day +
                    " reaches the assumed cleaning threshold."
                  : "No forecast day reaches the cleaning threshold. Follow the selected schedule."}
          </p>
          {r.forecast && (
            <p className="note">
              {r.forecast
                .map((x) => x.day + " · " + fmt(x.mm, " mm"))
                .join("  /  ")}{" "}
              · Forecast at assessment time.{" "}
              {last &&
                !expired &&
                "Check again on " +
                  new Date(Date.parse(last) + 86400000)
                    .toISOString()
                    .slice(0, 10) +
                  "."}
            </p>
          )}
          <h3>Surface loss over time (%)</h3>
          <p>
            Last 120 days of 2025. Curves overlap when the two approaches
            coincide.
          </p>
          <div className="chart">
            <ResponsiveContainer>
              <LineChart data={daily}>
                <CartesianGrid vertical={false} stroke="var(--line)" />
                <XAxis
                  dataKey="day"
                  minTickGap={40}
                  tickFormatter={(v) => v.slice(5)}
                />
                <YAxis width={42} />
                <Tooltip />
                <Legend />
                <Line
                  isAnimationActive={false}
                  dot={false}
                  dataKey="rainOnly"
                  name="Rain only"
                  stroke="#98610a"
                  strokeWidth={3}
                />
                <Line
                  isAnimationActive={false}
                  dot={false}
                  dataKey="selected"
                  name="Selected"
                  stroke="#116246"
                  strokeDasharray="6 3"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <h3>Cleaning options</h3>
          <p>
            Annual amounts relative to rain alone at {r.kw} kWp. The best
            interval for each method is shown. Weather-based washes wait for dry
            spells.
          </p>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {[
                    "Method",
                    "Interval",
                    "Washes/yr",
                    "Recovered",
                    "Value",
                    "Water",
                    "Setup",
                    "Service",
                    "Operation",
                    "Removal",
                    "Payback",
                    "NPV change",
                  ].map((t) => (
                    <th key={t}>{t}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {r.cleaning.map((x) => (
                  <tr key={x.name} className={x.chosen ? "chosen" : ""}>
                    <td>
                      {x.name}
                      {!x.eligible ? " (excluded)" : ""}
                    </td>
                    <td>{x.interval ? x.interval + " days" : "—"}</td>
                    <td>{fmt(x.count)}</td>
                    <td>{fmt(x.recovered, " kWh")}</td>
                    <td>{money(x.value)}</td>
                    <td>{fmt(x.water, " L")}</td>
                    <td>{money(x.setup)}</td>
                    <td>{money(x.service)}</td>
                    <td>{money(x.operating)}</td>
                    <td>{x.interval ? x.efficiency + "%" : "—"}</td>
                    <td>{!x.setup ? "—" : fmt(x.payback, " yr")}</td>
                    <td>{money(x.delta)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3>Sprinkler feasibility</h3>
          <p>
            {sprinkler.chosen
              ? "Sprinklers maximise modelled value."
              : "Sprinklers are not recommended."}{" "}
            The change in 25-year value versus rain alone is{" "}
            {money(sprinkler.delta)}.{" "}
            {d.water !== "Available" && "Water supply is constrained. "}
            {d.hardness !== "Soft" &&
              "Check water hardness to avoid mineral deposits. "}
            {!d.approved && "Obtain manufacturer clearance first. "}The
            comparison assumes {money(sprinkler.service)} annual service and{" "}
            {fmt(sprinkler.water, " litres/year")}.
          </p>
        </>
      )}
      {tab === 2 && (
        <>
          <h3>25-year cash flow · {f.name}</h3>
          <p>
            Adjust production by ±10% while holding system size and cleaning
            fixed. The headline stays on expected production. Daytime self-use
            remains {d.self_use}%.
          </p>
          <div className="options">
            {r.scenarios.map((s, i) => (
              <button
                key={s.name}
                aria-pressed={scenario === i}
                onClick={() => choose(i)}
              >
                {s.name}
              </button>
            ))}
          </div>
          <div className="chart">
            <ResponsiveContainer>
              <AreaChart
                data={f.cumulative.map((cum, year) => ({
                  year,
                  INR: Math.round(cum),
                }))}
              >
                <CartesianGrid vertical={false} stroke="var(--line)" />
                <XAxis
                  dataKey="year"
                  type="number"
                  domain={[0, 25]}
                  ticks={[0, 5, 10, 15, 20, 25]}
                />
                <YAxis width={68} tickFormatter={(v) => fmt(v / 1000, "k")} />
                <ReferenceLine y={0} stroke="#6c7e72" />
                {f.payback != null && (
                  <ReferenceLine
                    x={f.payback}
                    stroke="#99600c"
                    strokeDasharray="5 4"
                  />
                )}
                <Tooltip labelFormatter={(x) => "Year " + x} />
                <Area
                  isAnimationActive={false}
                  dataKey="INR"
                  stroke="#176949"
                  fill="#d4ebd9"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="breakEven" aria-live="polite">
            <strong>
              {f.payback == null
                ? "No payback within 25 years"
                : "Simple payback in " + fmt(f.payback, " years")}
            </strong>
            <span>
              25-year net savings <strong>{money(f.lifetime)}</strong>
            </span>
          </p>
          <div className="columns">
            <div>
              <h3>First year · {f.name}</h3>
              <Facts
                values={[
                  ["Installation before subsidy", money(d.cost * r.kw)],
                  ["Assumed subsidy", money(r.subsidy)],
                  ["Cleaning equipment", money(best?.setup ?? 0)],
                  ["Initial equity", money(f.equity)],
                  ["Used on site", fmt(f.selfUsed, " kWh")],
                  ["Exported", fmt(f.kwh - f.selfUsed, " kWh")],
                  ["Savings after credits and fees", money(f.billSavings)],
                  ["Net cash flow", money(f.net)],
                ]}
              />
            </div>
            <div>
              <h3>Investment returns · {f.name}</h3>
              <Facts
                values={[
                  ["Net present value", money(f.npv)],
                  ["Payback", fmt(f.payback, " years")],
                  ["Discounted payback", fmt(f.discounted, " years")],
                  ["Equity ROI", fmt(f.roi, "%")],
                  ["Internal rate of return", fmt(f.irr, "%")],
                  ["Levelised energy cost", fmt(f.lcoe, " ₹/kWh", 2)],
                  ["Lifetime net savings", money(f.lifetime)],
                ]}
              />
            </div>
          </div>
          <p className="note">
            A dash means no result in the modelled range. The year 12 outlay
            includes an inverter replacement. {exportLabel}. Check current
            utility terms and incentive eligibility.
          </p>
          <details>
            <summary>Annual cash flows</summary>
            <table>
              <thead>
                <tr>
                  <th>Year</th>
                  <th>Net</th>
                  <th>Cumulative</th>
                </tr>
              </thead>
              <tbody>
                {f.annual.map((v, i) => (
                  <tr key={i}>
                    <td>{i}</td>
                    <td>{money(v)}</td>
                    <td>{money(f.cumulative[i])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}
      {tab === 3 && (
        <>
          <NearbySizes r={r} />
          <h3>All sizes · expected production</h3>
          <p>
            One 500 W panel per 3 m² including clearance. Maximum 100 kWp. Each
            size uses its best eligible cleaning plan. Edit your inputs to try a
            different budget or tariff.
          </p>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Size</th>
                  <th>Investment</th>
                  <th>Payback</th>
                  <th>Area</th>
                  <th>Year one</th>
                  <th>Cleaning</th>
                  <th>Net savings</th>
                  <th>25-year NPV</th>
                </tr>
              </thead>
              <tbody>
                {r.alternatives.map((x) => (
                  <tr key={x.kw} className={x.kw === r.kw ? "chosen" : ""}>
                    <td>{x.kw} kWp</td>
                    <td>
                      {x.investment === undefined ? "—" : money(x.investment)}
                    </td>
                    <td>{fmt(x.payback ?? null, " yr")}</td>
                    <td>{x.kw * 6} m²</td>
                    <td>{fmt(x.kwh, " kWh")}</td>
                    <td>{x.method}</td>
                    <td>{money(x.net)}</td>
                    <td>{money(x.npv)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <div hidden={tab !== 4}>
        <Quotes item={item} />
      </div>
      {tab !== 4 && <BeforeDecision item={item} />}
    </section>
  );
}
