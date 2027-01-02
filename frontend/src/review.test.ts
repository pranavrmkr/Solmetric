import { expect, test } from "vitest";
import { chennai, defaults, payload, publicLocation, rateLabels } from "./data";
import { readIntervals } from "./IntervalImport";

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
