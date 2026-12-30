import { ArrowRight, ArrowLeft, LoaderCircle } from "lucide-react";
import { type FormProps, type Options } from "./data";

type Props = FormProps & {
  step: number;
  back: () => void;
  next: () => void;
  busy: boolean;
  error: string;
  measured: number;
};
export function Inputs({
  data: d,
  set,
  step,
  back,
  next,
  busy,
  error,
  measured,
}: Props) {
  const num = (
    key: keyof Options,
    label: string,
    min = 0,
    max = 100,
    unit = "",
  ) => (
    <label>
      {label}
      <span className="field">
        <input
          required
          type="number"
          min={min}
          max={max}
          step={key === "term" ? 1 : "any"}
          value={Number.isNaN(d[key]) ? "" : Number(d[key])}
          onChange={(e) => set({ [key]: e.target.valueAsNumber })}
        />
        {unit}
      </span>
    </label>
  );
  const check = (key: keyof Options, label: string) => (
    <label className="check">
      <input
        type="checkbox"
        checked={Boolean(d[key])}
        onChange={(e) => set({ [key]: e.target.checked })}
      />
      {label}
    </label>
  );
  const select = (key: keyof Options, label: string, values: string[]) => (
    <label>
      {label}
      <select
        value={String(d[key])}
        onChange={(e) =>
          set({
            [key]: e.target.value,
            ...(key === "property" ? { subsidy: false, slabs: false } : {}),
          })
        }
      >
        {values.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
  const home = d.property === "Residential";
  return (
    <form
      className="surface form"
      onSubmit={(e) => {
        e.preventDefault();
        next();
      }}
      onInvalid={(e) => {
        const field = e.target as HTMLElement;
        field.closest("details")?.setAttribute("open", "");
      }}
    >
      <fieldset disabled={busy}>
        {step === 1 ? (
          <>
            <h2>Property and rooftop</h2>
            <p>
              {measured
                ? "Your outline covers about " +
                  measured +
                  " m². Adjust for obstructions and setbacks."
                : "Enter usable space after allowing for obstructions. All preset values are editable assumptions."}
            </p>
            <div className="fields">
              {select("property", "Property type", [
                "Residential",
                "Commercial",
              ])}
              {num("area", "Usable roof area", 3, 10000, "m²")}
              {num("tilt", "Panel tilt from horizontal", 0, 90, "°")}
              {num("azimuth", "Direction from north (180° south)", 0, 360, "°")}
              {num("shade", "Loss from shade", 0, 95, "%")}
              {num(
                "budget",
                "Upfront budget before subsidy (0 for no cap)",
                0,
                1e8,
                "₹",
              )}
            </div>
            <details>
              <summary>Water and maintenance</summary>
              <div className="fields">
                {select("water", "Water availability", [
                  "Available",
                  "Limited",
                  "Unavailable",
                ])}
                {select("hardness", "Water hardness", [
                  "Unknown",
                  "Soft",
                  "Hard",
                ])}
                {num("water_cost", "Water cost", 0, 50000, "₹/kL")}
                {num("cleaning", "Labour per manual wash", 0, 50000, "₹")}
                {num("sprinkler", "Sprinkler installation", 0, 500000, "₹")}
                {num(
                  "rain_threshold",
                  "Rain needed to wash panels",
                  0.1,
                  100,
                  "mm/day",
                )}
                {check("construction", "Construction nearby")}
                {check("traffic", "Busy road nearby")}
                {check("approved", "Panel manufacturer permits sprinklers")}
              </div>
            </details>
          </>
        ) : (
          <>
            <h2>Electricity and costs</h2>
            <p>
              Use a monthly average. Divide a two-month bill by two. Replace the
              assumptions below with your own rates.
            </p>
            <div className="fields">
              <label>
                Estimate usage from
                <select
                  value={d.mode}
                  onChange={(e) => set({ mode: e.target.value, usage: NaN })}
                >
                  <option value="kwh">Electricity consumption</option>
                  <option value="bill">Electricity bill</option>
                </select>
              </label>
              {num(
                "usage",
                d.mode === "kwh"
                  ? "Monthly consumption"
                  : "Monthly energy charges",
                0.01,
                1e6,
                d.mode === "kwh" ? "kWh" : "₹",
              )}
              <label>
                Electricity provider
                <input
                  required
                  pattern=".*\S.*"
                  maxLength={80}
                  value={d.provider}
                  onChange={(e) =>
                    set({ provider: e.target.value, slabs: false })
                  }
                />
              </label>
              {d.slabs ? (
                <label>
                  Tariff plan
                  <small>TN domestic LT I-A · July 2024 reference only</small>
                </label>
              ) : (
                num("tariff", "Import rate", 0.1, 100, "₹/kWh")
              )}
              {num("export", "Export credit", 0, 100, "₹/kWh")}
              {num("self_use", "Solar used on site", 0, 100, "%")}
              {home &&
                d.provider === "TNPDCL" &&
                check("slabs", "Use historical TN domestic slabs (July 2024)")}
              {home &&
                check("subsidy", "Model PM Surya Ghar subsidy if eligible")}
            </div>
            <details>
              <summary>Installation, financing and projections</summary>
              <div className="fields">
                {num("cost", "Installation price", 1000, 500000, "₹/kWp")}
                {num("upkeep", "Annual non-cleaning upkeep", 0, 10000, "₹/kWp")}
                {num(
                  "inverter",
                  "Inverter replacement in year 12",
                  0,
                  100000,
                  "₹/kWp",
                )}
                {num("growth", "Annual tariff growth", 0, 20, "%")}
                {num("discount", "Discount rate", 0, 30, "%")}
                {num("degradation", "Annual output decline", 0, 5, "%")}
                {num("loan", "Loan share", 0, 90, "%")}
                {num("interest", "Annual interest", 0, 40, "%")}
                {num("term", "Loan term", 1, 25, "years")}
                {num("carbon", "Avoided grid emissions factor", 0, 2, "kg/kWh")}
              </div>
            </details>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="actions">
          <button type="button" className="secondary" onClick={back}>
            <ArrowLeft />
            Back
          </button>
          <button className="primary">
            {busy ? (
              <>
                <LoaderCircle className="spin" />
                Analysing weather…
              </>
            ) : (
              <>
                {step === 1 ? "Continue" : "Run assessment"}
                <ArrowRight />
              </>
            )}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
