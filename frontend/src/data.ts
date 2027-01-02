import { districts, districtSite } from "./tamilNadu";

export const otherCities = [
  ["Bengaluru", 12.9716, 77.5946, "Karnataka"],
  ["Mumbai", 19.076, 72.8777, "Maharashtra"],
  ["Delhi", 28.6139, 77.209, "Delhi"],
  ["Jaipur", 26.9124, 75.7873, "Rajasthan"],
  ["Kochi", 9.9312, 76.2673, "Kerala"],
  ["Ahmedabad", 23.0225, 72.5714, "Gujarat"],
].map(([city, lat, lon, state]) => ({
  name: city + ", " + state,
  lat: +lat,
  lon: +lon,
}));
export type Place = (typeof otherCities)[number] & {
  locality?: string;
  confirmed?: boolean;
};
export const chennai = districtSite("Chennai")!;
export const cities = [...districts.map((d) => d.site), ...otherCities];
export const defaults = {
  area: 50,
  usage: 400,
  property: "Residential",
  provider: "TNPDCL",
  mode: "kwh",
  slabs: true,
  subsidy: false,
  budget: 0,
  tariff: 8,
  export: 0,
  self_use: 70,
  cost: 60000,
  upkeep: 600,
  inverter: 8000,
  growth: 3,
  discount: 8,
  degradation: 0.5,
  loan: 0,
  interest: 9,
  term: 5,
  tilt: 15,
  azimuth: 180,
  shade: 5,
  water: "Available",
  hardness: "Unknown",
  water_cost: 100,
  cleaning: 200,
  rain_threshold: 5,
  sprinkler: 12000,
  construction: false,
  traffic: false,
  approved: false,
  carbon: 0.7,
};
export type SchemeAnswers = {
  application?: string;
  connection?: string;
  procurement?: string;
  region?: string;
  homes?: string;
  residentKw?: string;
};
export type Draft = {
  scheme?: SchemeAnswers;
  months?: number;
  inactive?: number;
  inactiveEdited?: boolean;
  sqft?: boolean;
  roof?: { total: number; share: number };
  unsure?: boolean;
  importEdited?: boolean;
  exportEdited?: boolean;
  confirmed?: boolean;
  source?: string;
  effective?: string;
  usageEdited?: boolean;
  homeHours?: string;
  appliances?: string;
};
export type Options = typeof defaults & {
  ui?: Draft;
  metering?: "net" | "feed_in" | "custom";
  sanctioned_load?: number;
  tn_subsidy?: boolean;
  special_category?: boolean;
  society_homes?: number;
  resident_kw?: number;
  scheme_loan?: boolean;
};

export function utilityDefaults(provider: string, property: string) {
  const tn = provider === "TNPDCL" && property !== "Housing society";
  return {
    provider,
    slabs: tn,
    metering: tn ? (property === "Residential" ? "net" : "feed_in") : "custom",
    sanctioned_load: 0,
    tn_subsidy: false,
    subsidy: false,
    special_category: false,
    society_homes: 0,
    resident_kw: 0,
    scheme_loan: false,
  } satisfies Partial<Options>;
}
export type FormProps = {
  data: Options;
  set: (changes: Partial<Options>) => void;
};
export const money = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
export const fmt = (n: number | null, suffix = "", places = 1) =>
  n === null
    ? "—"
    : n.toLocaleString("en-IN", { maximumFractionDigits: places }) + suffix;
export const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(
  " ",
);
export interface Financial {
  network?: number;
  lapsed?: number;
  charges?: number;
  remaining?: number;
  exportCredit?: number;
  loanPayment?: number;
  investment: number;
  equity: number;
  net: number;
  billSavings: number;
  payback: number | null;
  discounted: number | null;
  roi: number | null;
  irr: number | null;
  lcoe: number;
  npv: number;
  lifetime: number;
  cumulative: number[];
  annual: number[];
  kwh: number;
  selfUsed: number;
}
export interface Report {
  centralSupport?: number;
  stateSupport?: number;
  networkRate?: number;
  feedRate?: number | null;
  fixedMonthly?: number | null;
  withoutSubsidy?: Financial | null;
  sensitivity?: {
    percent: number;
    bestKw: number;
    bestNpv: number;
    npv: number;
    net: number;
    kwh: number;
    selfUsed: number;
    method: string | null;
  };
  kw: number;
  financial: Financial;
  grid: { grid: number[]; interpolated: number };
  forecast: { day: string; mm: number }[] | null;
  monthly: number[];
  alternatives: {
    investment?: number;
    equity?: number;
    payback?: number | null;
    kw: number;
    npv: number;
    net: number;
    method: string;
    kwh: number;
  }[];
  scenarios: (Financial & { name: string })[];
  air: null | {
    grid: number[];
    interpolated: number;
    pm25: number;
    pm10: number;
    dust: number;
    dry: number;
    washes: number;
    extrapolated: boolean;
  };
  loss: number;
  lostValue: number;
  clean: number;
  usage: number;
  subsidy: number;
  cleaning: {
    name: string;
    interval: number;
    count: number;
    setup: number;
    water: number;
    service: number;
    operating: number;
    efficiency: number;
    recovered: number;
    value: number;
    net: number;
    payback: number | null;
    delta: number;
    eligible: boolean;
    chosen: boolean;
  }[];
  dust: { day: string; rainOnly: number; selected: number }[];
  climate: {
    ghi: number;
    poa: number;
    thermal: number;
    shade: number;
    sun: number[];
    temp: number;
    rain: number;
    humidity: number;
    cloud: number;
    wind: number;
    years: number[];
  };
}
export type Saved = {
  example?: boolean;
  site: Place;
  data: Options;
  report: Report;
  date: string;
};
export async function api<T>(
  url: string,
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const timeout = AbortSignal.timeout(65000);
  const response = await fetch("/api/" + url, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  const result = await response.json().catch(() => null);
  if (!response.ok)
    throw Error(
      typeof result?.detail === "string"
        ? result.detail
        : response.status === 422
          ? "Check your values and try again."
          : "Cannot reach the analysis service. Please retry.",
    );
  return result;
}
export const payload = (s: Place, { ui, ...d }: Options) => ({
  ...d,
  loan: d.scheme_loan ? 0 : d.loan,
  usage: d.usage / (ui?.months ?? 1),
  lat: s.lat,
  lon: s.lon,
});

export function publicLocation(s: Place) {
  const known = cities.find((p) => p.name === s.name);
  const local =
    s.locality ||
    known?.name ||
    (s.name === "Kanyakumari, Tamil Nadu" ? s.name : "");
  return local && /^[a-z ,.'()-]{2,65}$/i.test(local)
    ? local
    : "Location withheld";
}

export function rateLabels(d: Options, legacy = false) {
  const ui = d.ui;
  const source = [
    "Entered" + (ui?.source ? " · " + ui.source : ""),
    ui?.effective || "date unknown",
  ].join(" · ");
  return [
    d.slabs
      ? legacy
        ? "TNPDCL · historical July 2024"
        : d.property === "Residential"
          ? "TNPDCL LT I-A · FY 2026–27"
          : "TNPDCL LT V · FY 2026–27"
      : fmt(d.tariff, " ₹/kWh", 3) +
        " · " +
        (ui?.importEdited ? source : "Illustrative import rate"),
    d.metering === "net"
      ? "Net metering · unit credits expire 31 March"
      : d.metering === "feed_in"
        ? "Net feed-in · TNERC Order 8/2021"
        : fmt(d.export, " ₹/kWh", 3) +
          " · " +
          (ui?.exportEdited ? source : "Assumed export credit"),
  ];
}

export async function searchPlaces(text: string): Promise<Place[]> {
  const q = text.trim();
  const local = districtSite(q);
  if (local) return [local];
  const city = otherCities.find((p) =>
    [p.name.toLowerCase(), p.name.toLowerCase().split(",")[0]].includes(
      q.toLowerCase(),
    ),
  );
  if (city) return [city];
  const coordinates = q.match(/^(\d+\.?\d*)\s*,\s*(\d+\.?\d*)$/);
  if (coordinates)
    return [
      { name: "Pinned location", lat: +coordinates[1], lon: +coordinates[2] },
    ];
  return api<Place[]>("search?q=" + encodeURIComponent(q));
}

export function inStudyRegion(p: Place) {
  return p.lat >= 6 && p.lat <= 38 && p.lon >= 68 && p.lon <= 98;
}
export function polygonArea(points: number[][]) {
  if (points.length < 3) return 0;
  const [lat, lon] = points[0],
    scale = (6371008.8 * Math.PI) / 180;
  return (
    (Math.abs(
      points.reduce((a, [y, x], i) => {
        const [yy, xx] = points[(i + 1) % points.length];
        return a + (x - lon) * (yy - lat) - (xx - lon) * (y - lat);
      }, 0),
    ) *
      scale ** 2 *
      Math.cos((lat * Math.PI) / 180)) /
    2
  );
}
