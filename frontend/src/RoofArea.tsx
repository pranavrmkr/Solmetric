import { useState } from "react";
import { fmt, type FormProps } from "./data";

const squareFoot = 0.09290304;

export function RoofArea({ data, set }: FormProps) {
  const ui = data.ui ?? {};
  const roof = ui.roof;
  const unit = ui.sqft ? squareFoot : 1;
  const total = roof?.total ?? data.area;
  const panels = Math.floor(data.area / 3);
  const [text, setText] = useState<string>();
  const [previous, remember] = useState<typeof roof>();

  function change(total: number, share?: number) {
    set({
      area: share === undefined ? total : (total * share) / 100,
      ui: { ...ui, roof: share === undefined ? undefined : { total, share } },
    });
  }

  return (
    <>
      <fieldset className="inputMode">
        <legend>Roof measurement</legend>
        <div>
          <button
            type="button"
            aria-pressed={!roof}
            onClick={() => {
              if (roof) {
                remember(roof);
                setText(undefined);
                change(data.area);
              }
            }}
          >
            Usable area
          </button>
          <button
            type="button"
            aria-pressed={!!roof}
            onClick={() => {
              if (roof) return;
              if (
                previous &&
                previous.share > 0 &&
                previous.share <= 100 &&
                (previous.total * previous.share) / 100 === data.area
              ) {
                setText(undefined);
                change(previous.total, previous.share);
              } else change(data.area, 100);
            }}
          >
            Total area and share
          </button>
        </div>
      </fieldset>
      <div className="areaEntry">
        <label htmlFor="area">
          {roof ? "Total roof area" : "Usable roof area"}
        </label>
        <span className="field">
          <input
            id="area"
            type="number"
            required
            step="any"
            min={3 / unit}
            max={10000 / unit}
            value={text ?? (Number.isFinite(total) ? total / unit : "")}
            onChange={(e) => {
              setText(e.target.value);
              change(e.target.valueAsNumber * unit, roof?.share);
            }}
          />
          <select
            aria-label="Area unit"
            value={ui.sqft ? "ft²" : "m²"}
            onChange={(e) => {
              setText(undefined);
              set({ ui: { ...ui, sqft: e.target.value === "ft²" } });
            }}
          >
            <option>m²</option>
            <option>ft²</option>
          </select>
        </span>
      </div>
      {roof && (
        <label>
          Share available for panels
          <span className="field">
            <input
              type="number"
              required
              min={total >= 3 ? 300 / total : 0}
              max={100}
              step="any"
              value={Number.isFinite(roof.share) ? roof.share : ""}
              onChange={(e) => change(total, e.target.valueAsNumber)}
            />
            %
          </span>
        </label>
      )}
      <output
        className={roof ? "roofFit fullRow" : "roofFit"}
        aria-live="polite"
      >
        {total >= 3 &&
        total <= 10000 &&
        data.area >= 3 &&
        data.area <= total ? (
          <>
            <strong>{fmt(data.area, " m²", 2)} usable</strong>
            {ui.sqft && " (" + fmt(data.area / unit, " ft²") + ")"}
            {" · "}Up to {fmt(panels / 2, " kWp")} by area ({panels} × 500 W)
            <small>
              Allow 3 m² per panel. Budget, connection limits and the 100 kWp
              model cap may reduce this.
            </small>
          </>
        ) : (
          "Enter a roof area up to 10,000 m² with at least 3 m² available and a share no higher than 100%."
        )}
      </output>
    </>
  );
}
