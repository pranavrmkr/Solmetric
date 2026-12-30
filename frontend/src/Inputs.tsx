import { ArrowRight, ArrowLeft, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { fmt, rateLabels, type FormProps, type Options } from "./data";
import { IntervalImport } from "./IntervalImport";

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
  const ui = d.ui ?? {};
  const months = ui.months ?? 1;
  const [areaText, writeArea] = useState<string>();
  const [importLabel, exportLabel] = rateLabels(d);
  const changeUi = (patch: Partial<typeof ui>) =>
    set({ ui: { ...ui, ...patch } });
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
          onChange={(e) =>
            set({
              [key]: e.target.valueAsNumber,
              ...(key === "tariff" || key === "export"
                ? {
                    ui: {
                      ...ui,
                      [key === "tariff" ? "importEdited" : "exportEdited"]:
                        true,
                      confirmed: false,
                    },
                  }
                : {}),
              ...(key === "usage" ? { ui: { ...ui, usageEdited: true } } : {}),
            })
          }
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
        onChange={(e) =>
          set({
            [key]: e.target.checked,
            ...(key === "slabs" ? { ui: { ...ui, confirmed: false } } : {}),
          })
        }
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
            ...(key === "property"
              ? {
                  subsidy: false,
                  slabs: false,
                  ui: { ...ui, confirmed: false },
                }
              : {}),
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
              <div className="areaEntry">
                <label htmlFor="area">Usable roof area</label>
                <span className="field">
                  <input
                    id="area"
                    type="number"
                    aria-label="Usable roof area"
                    required
                    step="any"
                    min={ui.sqft ? 3 / 0.09290304 : 3}
                    max={ui.sqft ? 10000 / 0.09290304 : 10000}
                    value={
                      areaText ??
                      (Number.isFinite(d.area)
                        ? ui.sqft
                          ? d.area / 0.09290304
                          : d.area
                        : "")
                    }
                    onChange={(e) => {
                      writeArea(e.target.value);
                      set({
                        area:
                          e.target.valueAsNumber * (ui.sqft ? 0.09290304 : 1),
                      });
                    }}
                  />
                  <select
                    aria-label="Area unit"
                    value={ui.sqft ? "ft²" : "m²"}
                    onChange={(e) => {
                      writeArea(undefined);
                      changeUi({ sqft: e.target.value === "ft²" });
                    }}
                  >
                    <option>m²</option>
                    <option>ft²</option>
                  </select>
                </span>
              </div>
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
            <p className="hint">
              Example · A 60 m² terrace minus 5 m² for a tank, 4 m² for stairs
              and 9 m² of deep shade leaves 42 m². Enter only the remaining
              area. Apply shade loss to those panels only.
            </p>
            <details lang="ta">
              <summary>தமிழில் உதவி</summary>
              <p>
                தண்ணீர்த் தொட்டி, படிக்கட்டு மற்றும் நிழல் படும் பகுதிகளை நீக்கி, சூரிய
                மின்தகடுகள் அமைக்கக்கூடிய பரப்பளவை மட்டும் உள்ளிடுங்கள்.
              </p>
            </details>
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
              Enter the total from one bill. For rupees, use energy charges
              only. Leave out fixed charges and taxes.
            </p>
            <details lang="ta">
              <summary>தமிழில் உதவி</summary>
              <p>
                இரண்டு மாத மின் கட்டணப் பட்டியலுக்கு “2 months” என்பதைத் தேர்ந்தெடுத்து
                மொத்த யூனிட்டுகளை உள்ளிடுங்கள். பகலில் உற்பத்தியாகும் மின்சாரத்தில் உடனே
                வீட்டில் பயன்படுத்தும் பங்கையே சுய பயன்பாடு என்கிறோம். தெரியாவிட்டால் “I’m
                unsure” என்பதைத் தேர்ந்தெடுக்கவும்.
              </p>
            </details>
            <div className="fields">
              <label>
                Estimate usage from
                <select
                  value={d.mode}
                  onChange={(e) =>
                    set({
                      mode: e.target.value,
                      usage: ui.inactive ?? NaN,
                      ui: {
                        ...ui,
                        inactive: d.usage,
                        inactiveEdited: ui.usageEdited,
                        usageEdited: ui.inactiveEdited,
                      },
                    })
                  }
                >
                  <option value="kwh">Electricity consumption</option>
                  <option value="bill">Electricity bill</option>
                </select>
              </label>
              <label>
                How long does this bill cover?
                <select
                  value={months}
                  onChange={(e) => changeUi({ months: Number(e.target.value) })}
                >
                  <option value="1">1 month</option>
                  <option value="2">2 months</option>
                </select>
              </label>
              {num(
                "usage",
                months === 2
                  ? d.mode === "kwh"
                    ? "Units on this bill"
                    : "Energy charges on this bill"
                  : d.mode === "kwh"
                    ? "Monthly consumption"
                    : "Monthly energy charges",
                0.01 * months,
                1e6 * months,
                d.mode === "kwh" ? "kWh" : "₹",
              )}
              <output className="conversion" aria-live="polite">
                {Number.isFinite(d.usage) ? (
                  <>
                    {ui.usageEdited ? "Entered" : "Example"} ·{" "}
                    {fmt(d.usage, "", 3)} ÷ {months} ={" "}
                    <strong>
                      {fmt(
                        d.usage / months,
                        d.mode === "kwh" ? " kWh" : " ₹",
                        3,
                      )}{" "}
                      per month
                    </strong>
                  </>
                ) : (
                  "Enter your bill total"
                )}
              </output>
            </div>
            <IntervalImport />
            <h3>Rates and export arrangement</h3>
            <div className="fields">
              <label>
                Electricity provider
                <input
                  required
                  pattern=".*\S.*"
                  maxLength={80}
                  value={d.provider}
                  onChange={(e) =>
                    set({
                      provider: e.target.value,
                      slabs: false,
                      ui: { ...ui, confirmed: false },
                    })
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
              {home &&
                d.provider === "TNPDCL" &&
                check("slabs", "Use historical TN domestic slabs (July 2024)")}
              {home &&
                check("subsidy", "Model PM Surya Ghar subsidy if eligible")}
            </div>
            <div className="hint">
              <strong>Import · {importLabel}</strong>
              <br />
              Export · {exportLabel}
              <p>
                Exports earn a separate flat credit. Zero means no payment. This
                model does not offset imports unit for unit. Check your bill or
                utility agreement.
              </p>
              <div className="fields">
                <label>
                  Rate source
                  <select
                    value={ui.source ?? ""}
                    onChange={(e) =>
                      changeUi({ source: e.target.value, confirmed: false })
                    }
                  >
                    <option value="">Illustrative or unverified</option>
                    <option>My electricity bill</option>
                    <option>Utility schedule</option>
                    <option>Export agreement</option>
                  </select>
                </label>
                <label>
                  Effective date if known
                  <input
                    type="date"
                    value={ui.effective ?? ""}
                    onChange={(e) =>
                      changeUi({ effective: e.target.value, confirmed: false })
                    }
                  />
                </label>
              </div>
              <label className="check">
                <input
                  type="checkbox"
                  checked={!!ui.confirmed}
                  onChange={(e) => changeUi({ confirmed: e.target.checked })}
                />
                I’ve checked my provider, import pricing and export arrangement
              </label>
              {!ui.confirmed && (
                <small>
                  Continue without checking to see an illustrative estimate.
                </small>
              )}
            </div>
            <h3>How much solar will you use directly?</h3>
            <p>
              This is the share of solar output used as it’s generated. Your
              bill alone can’t tell us how much you use in daylight.
            </p>
            <div className="fields">
              <label className="check">
                <input
                  type="checkbox"
                  checked={!!ui.unsure}
                  onChange={(e) => changeUi({ unsure: e.target.checked })}
                />
                I’m unsure · compare two cases
              </label>
              {num("self_use", "Solar used on site", 0, 100, "%")}
            </div>
            {ui.unsure && (
              <div className="fields">
                <label>
                  Who is home during daylight?
                  <select
                    value={ui.homeHours ?? ""}
                    onChange={(e) => changeUi({ homeHours: e.target.value })}
                  >
                    <option value="">Not sure</option>
                    <option>Usually someone</option>
                    <option>Usually nobody</option>
                  </select>
                </label>
                <label>
                  When do large appliances run?
                  <select
                    value={ui.appliances ?? ""}
                    onChange={(e) => changeUi({ appliances: e.target.value })}
                  >
                    <option value="">It varies</option>
                    <option>Mostly daytime</option>
                    <option>Mostly evening</option>
                  </select>
                </label>
              </div>
            )}
            <p className="hint">
              {ui.unsure &&
                (ui.appliances === "Mostly evening" ||
                ui.homeHours === "Usually nobody"
                  ? "Pay particular attention to the lower-use case. "
                  : "Check how much appliance use overlaps sunny hours. ")}
              We’ll compare {fmt(d.self_use)}% with {d.self_use > 40 ? 40 : 70}%
              at the same size. These are scenarios, not measured usage. Your
              answers don’t set a percentage.
            </p>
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
