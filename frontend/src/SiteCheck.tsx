import { useState, useEffect } from "react";
import { api, fmt, type Place } from "./data";

type Context = {
  solar?: {
    area: number;
    pitch: number;
    azimuth: number;
    exposure: number[];
    sunHours: number;
    quality: string;
  } | null;
  earth?: { built: number | null; ndvi: number | null } | null;
};
export function SiteCheck({ site }: { site: Place }) {
  const [enabled, enable] = useState(false),
    [data, show] = useState<Context>(),
    [busy, wait] = useState(false),
    [error, fail] = useState(false);
  useEffect(() => {
    api<{ solar: boolean; earth: boolean }>("geography")
      .then((p) => enable(p.earth || p.solar))
      .catch(() => enable(false));
  }, []);
  if (!enabled) return null;
  async function lookup() {
    wait(true);
    fail(false);
    try {
      show(await api<Context>("geography", { lat: site.lat, lon: site.lon }));
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  const roof = data?.solar,
    land = data?.earth;
  return (
    <div>
      <h3>Optional satellite checks</h3>
      <p>
        This sends your exact pin to the enabled Google services. Results are
        for comparison only and stay out of saved reports.
      </p>
      {!data && (
        <button className="secondary compare" disabled={busy} onClick={lookup}>
          {busy ? "Checking coverage…" : "Check this pin"}
        </button>
      )}
      {error && (
        <p role="alert">
          Site checks unavailable. Keep using your manual inputs.
        </p>
      )}
      {roof === null && (
        <p>
          No building data available. Use the manual roof area and shade
          estimate.
        </p>
      )}
      {roof && (
        <div className="notice">
          <p>
            Nearest roof · {fmt(roof.area, " m²")} ·{" "}
            {roof.quality.toLowerCase()} imagery quality. Largest segment faces{" "}
            {fmt(roof.azimuth, "°")} at {fmt(roof.pitch, "°")} tilt. Annual
            sunlight varies from {fmt(roof.exposure[0])} to{" "}
            {fmt(roof.exposure.at(-1) ?? null)} equivalent hours across this
            segment. Roof maximum {fmt(roof.sunHours, " h/yr")}. Check building
            identity before relying on these figures.
          </p>
          <strong>Google Maps</strong>
        </div>
      )}
      {land === null && <p>Earth Engine data unavailable for this request.</p>}
      {land && (
        <p>
          Within 500 m, estimated built-up share is{" "}
          {fmt(land.built === null ? null : land.built * 100, "%")} (ESA
          WorldCover 2021, CC BY 4.0). Average vegetation index is{" "}
          {fmt(land.ndvi, "", 3)} (NASA MOD13Q1, 2023–2025). Via Google Earth
          Engine.
        </p>
      )}
    </div>
  );
}
