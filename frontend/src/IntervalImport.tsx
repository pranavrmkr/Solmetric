import { useState } from "react";
import { fmt } from "./data";

export function readIntervals(text: string) {
  const [header, ...rows] = text.trim().split(/\r?\n/);
  if (header.toLowerCase() !== "timestamp,kwh" || !rows.length)
    throw Error("Expected timestamp,kWh and at least one day.");
  let total = 0,
    daytime = 0,
    first = 0,
    step = 0;
  for (const [i, row] of rows.entries()) {
    const match = row.match(
      /^(\d{4}-\d\d-\d\d)[ T]([01]\d|2[0-3]):([0-5]\d),(\d+(?:\.\d+)?)$/,
    );
    if (!match) throw Error("Check timestamp and kWh on row " + (i + 2) + ".");
    const [, date, h, m, v] = match;
    const time = Date.parse(date + "T" + h + ":" + m + ":00Z") / 60000;
    if (
      !Number.isFinite(time) ||
      new Date(time * 60000).toISOString().slice(0, 10) !== date
    )
      throw Error("Invalid date.");
    if (i === 0) first = time;
    if (i === 1) step = time - first;
    if (time !== first + i * step)
      throw Error("Rows must be in order with no gaps or duplicates.");
    total += Number(v);
    if (+h >= 8 && +h < 17) daytime += Number(v);
  }
  if (
    ![15, 30, 60].includes(step) ||
    first % 1440 ||
    (rows.length * step) % 1440 ||
    !(total > 0) ||
    !Number.isFinite(total)
  )
    throw Error(
      "Use complete days starting at midnight, with positive total consumption.",
    );
  return { days: (rows.length * step) / 1440, total, daytime };
}

export function IntervalImport() {
  const [status, show] = useState("");
  return (
    <details>
      <summary>Check daytime demand from a meter CSV</summary>
      <p>
        Use complete days in local time with 15, 30 or 60 minute intervals.
        Start with <code>timestamp,kWh</code>, then rows like{" "}
        <code>2025-05-01 00:00,0.25</code>. Use energy per interval, excluding
        cumulative readings.
      </p>
      <label>
        Meter file · processed only in this browser
        <input
          type="file"
          accept=".csv,text/csv"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            show("");
            if (!file) return;
            try {
              if (file.size > 5000000) throw Error("Choose a file under 5 MB.");
              const { days, total, daytime } = readIntervals(await file.text());
              show(
                days +
                  " days · " +
                  fmt(daytime) +
                  " of " +
                  fmt(total) +
                  " kWh (" +
                  fmt((100 * daytime) / total) +
                  "%) used from 8 am to 5 pm. This is a share of household demand, not solar self-use. No inputs changed.",
              );
            } catch (err) {
              show(
                err instanceof Error
                  ? err.message
                  : "Could not read this file.",
              );
            }
          }}
        />
      </label>
      <p role="status">{status}</p>
    </details>
  );
}
