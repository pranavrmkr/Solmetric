import { expect, test } from "vitest";
import { chennai, defaults, payload, publicLocation, rateLabels } from "./data";
import { readIntervals } from "./IntervalImport";
import { periodEstimate } from "./periodEstimate";

test("period comparisons conserve solar energy and count fees and credits once", () => {
  const year = {
    charges: 24000,
    billSavings: 18000,
    kwh: 4800,
    selfUsed: 3600,
  };
  for (const months of [1, 2, 12]) {
    const period = periodEstimate(year, months);
    expect(period.before).toBe(2000 * months);
    expect(period.after).toBe(500 * months);
    expect(period.savings).toBe(1500 * months);
    expect(period.direct + period.exported).toBe(period.generated);
    expect((period.generated * 12) / months).toBe(year.kwh);
  }
});

test("a net credit, a price increase and a missing baseline stay distinct", () => {
  const year = { kwh: 1200, selfUsed: 600, billSavings: 600 };
  expect(periodEstimate({ ...year, charges: 480 }, 1).after).toBe(-10);
  expect(
    periodEstimate({ ...year, charges: 0, billSavings: -120 }, 2).after,
  ).toBe(20);
  expect(periodEstimate(year, 12)).toMatchObject({ before: null, after: null });
});

test("two months and one month produce identical requests without inactive fields", () => {
  for (const mode of ["kwh", "bill"]) {
    const d = { ...defaults, mode, usage: 350 };
    expect(
      payload(chennai, {
        ...d,
        usage: 700,
        ui: { inactive: 9999, months: 2, source: "Private" },
      }),
    ).toEqual(payload(chennai, d));
  }
});

test("sharing uses safe locality fields and fails closed for saved addresses", () => {
  const address = {
    ...chennai,
    name: "13 Private Street, Tondiarpet, Chennai, 600001",
  };
  expect(publicLocation(address)).toBe("Location withheld");
  expect(publicLocation({ ...address, locality: "Tondiarpet, Chennai" })).toBe(
    "Tondiarpet, Chennai",
  );
  expect(publicLocation({ ...address, locality: "13.0827 N" })).toBe(
    "Location withheld",
  );
  expect(publicLocation(chennai)).toBe(chennai.name);
});

test("editing the import price does not verify the export credit", () => {
  const labels = rateLabels({
    ...defaults,
    slabs: false,
    ui: {
      importEdited: true,
      source: "My electricity bill",
      effective: "2025-01-01",
    },
  });
  expect(labels[0]).toContain("2025-01-01");
  expect(labels[1]).toContain("Assumed");
});

test("meter intervals must cover complete days without gaps", () => {
  const rows = [
    "timestamp,kWh",
    ...Array.from(
      { length: 24 },
      (_, i) => "2025-01-01 " + String(i).padStart(2, "0") + ":00,1",
    ),
  ];
  expect(readIntervals(rows.join("\n"))).toEqual({
    days: 1,
    total: 24,
    daytime: 9,
  });
  expect(() => readIntervals(rows.slice(0, -1).join("\n"))).toThrow();
  rows.splice(4, 1);
  expect(() => readIntervals(rows.join("\n"))).toThrow();
});
