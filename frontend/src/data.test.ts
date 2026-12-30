import { test, expect } from "vitest";
import { polygonArea, payload, cities, defaults } from "./data";
test("measures a small rectangle in square metres", () => {
  const points = [
    [13, 80],
    [13.0001, 80],
    [13.0001, 80.0001],
    [13, 80.0001],
  ];
  expect(polygonArea(points)).toBeCloseTo(120.47, 0);
  expect(polygonArea(points.reverse())).toBeCloseTo(120.47, 0);
  expect(polygonArea([])).toBe(0);
});
test("keeps the full search label out of assessment requests", () => {
  expect(payload(cities[0], defaults)).not.toHaveProperty("name");
});
