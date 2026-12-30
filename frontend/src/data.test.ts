import { test, expect } from "vitest";
import {
  polygonArea,
  payload,
  cities,
  defaults,
  searchPlaces,
  inStudyRegion,
} from "./data";
import { districts } from "./tamilNadu";

test("finds every Tamil Nadu headquarters by district in English and Tamil", async () => {
  expect(districts).toHaveLength(38);
  expect(new Set(districts.map((d) => d.district)).size).toBe(38);
  expect(
    new Set(districts.map((d) => [d.site.lat, d.site.lon].join(","))).size,
  ).toBe(38);
  for (const { district, tamil, town, site } of districts) {
    expect(inStudyRegion(site)).toBe(true);
    expect(await searchPlaces(district + " district, Tamil Nadu")).toEqual([
      site,
    ]);
    expect(await searchPlaces(tamil + " மாவட்டம்")).toEqual([site]);
    expect(await searchPlaces(town)).toEqual([site]);
    expect(payload(site, defaults)).toMatchObject({
      lat: site.lat,
      lon: site.lon,
    });
  }
});

test("distinguishes Kanyakumari town and district and accepts local names", async () => {
  expect((await searchPlaces("Kanyakumari"))[0].lat).toBeCloseTo(8.09);
  expect((await searchPlaces("Kanniyakumari District"))[0].name).toContain(
    "Nagercoil",
  );
  expect(await searchPlaces("Trichy, TN")).toEqual(
    await searchPlaces("திருச்சி"),
  );
  expect(await searchPlaces("Tuticorin")).toEqual(
    await searchPlaces("Thoothukudi"),
  );
  expect(await searchPlaces("The Nilgiris")).toEqual(
    await searchPlaces("Ooty"),
  );
  expect(await searchPlaces("10.55, 78.45")).toEqual([
    { name: "Pinned location", lat: 10.55, lon: 78.45 },
  ]);
});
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
