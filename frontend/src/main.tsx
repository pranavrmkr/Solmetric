import { useState, useRef, useEffect, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  Check,
  CircleHelp,
  FileText,
  BookOpen,
  X,
  Trash2,
  ShieldCheck,
  Plus,
  Menu,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "./style.css";
import {
  api,
  chennai,
  defaults,
  utilityDefaults,
  payload,
  polygonArea,
  type Report,
  type Saved,
  type Place,
  type Options,
} from "./data";
import { Home } from "./Home";
import { Inputs } from "./Inputs";
const Location = lazy(() =>
  import("./Location").then((m) => ({ default: m.Location })),
);
const Results = lazy(() =>
  import("./Results").then((m) => ({ default: m.Results })),
);

const steps = ["Location", "Property", "Electricity", "Results"];
const reportsKey = "solmetric:reports";
const legacyReportsKey = "solarIQ:reports";

function load(): Saved[] {
  try {
    const current = localStorage.getItem(reportsKey);
    const raw = current ?? localStorage.getItem(legacyReportsKey);
    if (!raw) return [];
    const reports = JSON.parse(raw);
    if (!Array.isArray(reports)) return [];
    if (current === null) {
      try {
        localStorage.setItem(reportsKey, raw);
        localStorage.removeItem(legacyReportsKey);
      } catch {
        // The original reports remain readable even if storage is full.
      }
    }
    return reports;
  } catch {
    return [];
  }
}
const initial: Options = {
  ...defaults,
  ...utilityDefaults("TNPDCL", "Residential"),
};
function App() {
  const [home, setHome] = useState(location.pathname !== "/assessment");
  const [site, choose] = useState<Place>(chennai),
    [data, update] = useState<Options>(initial),
    [outline, plot] = useState<number[][]>([]);
  const [step, go] = useState(0),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [result, show] = useState<Saved>();
  const [tab, setTab] = useState(""),
    [reports, store] = useState(load),
    [menu, open] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    function navigate() {
      dialog.current?.close();
      open(false);
      setHome(location.pathname !== "/assessment");
    }
    window.addEventListener("popstate", navigate);
    return () => window.removeEventListener("popstate", navigate);
  }, []);
  useEffect(() => {
    document.title = home
      ? "Solmetric · Rooftop solar planner for India"
      : "Solmetric · Rooftop solar assessment";
    if (home && location.hash)
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [home]);
  function page(landing: boolean) {
    const path = landing ? "/" : "/assessment";
    if (location.pathname !== path || location.hash)
      history.pushState(null, "", path);
    setHome(landing);
    open(false);
    window.scrollTo(0, 0);
  }
  function modal(name: string) {
    open(false);
    setTab(name);
    dialog.current?.showModal();
  }
  function move(s: number) {
    go(s);
    fail("");
    window.scrollTo(0, 0);
  }
  function set(changes: Partial<Options>) {
    update((old) => ({ ...old, ...changes }));
  }
  function select(p: Place) {
    const moved =
      Math.hypot(site.lat - p.lat, site.lon - p.lon) > 0.15 ||
      (p.name.includes(",") && p.name !== site.name);
    const changed =
      Object.entries({
        ...defaults,
        ...utilityDefaults(data.provider, "Residential"),
      }).some(([k, v]) => k !== "provider" && data[k as keyof Options] !== v) ||
      Object.values(data.ui ?? {}).some(Boolean);
    if (
      moved &&
      changed &&
      !(home && result?.example) &&
      !window.confirm(
        "Reuse your property, usage and cost inputs at the new location? Choose Cancel to start with defaults.",
      )
    )
      update(initial);
    choose(p);
    if (moved)
      update((old) => ({
        ...old,
        ...utilityDefaults(
          p.name.includes("Tamil Nadu") ? "TNPDCL" : "Other",
          old.property,
        ),
        ui: { ...old.ui, confirmed: false, scheme: undefined },
      }));
  }
  function measure(path: number[][]) {
    plot(path);
    if (path.length || outline.length) {
      const area = path.length ? +polygonArea(path).toFixed(1) : defaults.area;
      update((old) => ({ ...old, area, ui: { ...old.ui, roof: undefined } }));
    }
  }
  async function calculate(place = site, options = data, preview?: Report) {
    wait(true);
    fail("");
    try {
      const report =
        preview ?? (await api<Report>("assess", payload(place, options)));
      choose(place);
      update(options);
      if (home) {
        plot([]);
        page(false);
      }
      show({
        example: home,
        report,
        data: options,
        site: place,
        date: new Date().toLocaleDateString("en-IN"),
      });
      move(3);
    } catch (e) {
      fail(
        e instanceof Error
          ? e.message
          : "Could not calculate. Please try again.",
      );
    } finally {
      wait(false);
    }
  }
  function persist(items: Saved[]) {
    try {
      localStorage.setItem(reportsKey, JSON.stringify(items));
      store(items);
    } catch {
      alert("Unable to save. Allow local storage or delete an older report.");
    }
  }
  function reset() {
    open(false);
    choose(chennai);
    update(initial);
    plot([]);
    show(undefined);
    move(0);
  }
  return (
    <>
      {home ? (
        <Home
          onStart={(place) => {
            if (result?.example) reset();
            if (place) {
              select(place);
              measure([]);
            }
            move(0);
            page(false);
          }}
          onExample={calculate}
          busy={busy}
          error={error}
          modal={modal}
        />
      ) : (
        <>
          <a className="skip" href="#workspace">
            Skip to assessment
          </a>
          <header>
            <div className="wrap bar">
              <button
                className="brand"
                aria-label="Solmetric home"
                onClick={() => page(true)}
                disabled={busy}
              >
                <img src="/sun.svg" width="48" height="44" alt="" />
                Sol<span>metric</span>
              </button>
              <nav className={menu ? "visible" : ""}>
                <button
                  className="current"
                  disabled={busy}
                  onClick={() => {
                    open(false);
                    if (step === 3) reset();
                    else move(0);
                  }}
                >
                  {step === 3 && <Plus />}
                  {step === 3 ? "New assessment" : "Assessment"}
                </button>
                <button disabled={busy} onClick={() => modal("Saved reports")}>
                  <FileText />
                  Saved reports
                </button>
                <button onClick={() => modal("Methodology")}>
                  <BookOpen />
                  Methodology
                </button>
              </nav>
              <button className="help" onClick={() => modal("Help")}>
                <CircleHelp />
                Help
              </button>
              <button
                className="menu"
                aria-expanded={menu}
                aria-label="Menu"
                onClick={() => open(!menu)}
              >
                {menu ? <X /> : <Menu />}
              </button>
            </div>
          </header>
          <main id="workspace">
            <div className="hero">
              <div className="wrap">
                <h1>
                  {step === 3
                    ? result?.example
                      ? "Sample solar report"
                      : "Your solar report"
                    : "Rooftop solar assessment"}
                </h1>
                <p>
                  {step === 3
                    ? site.name
                    : "Estimate output, savings and upkeep"}
                </p>
              </div>
            </div>
            <div className="wrap">
              <div className="steps">
                {steps.map((label, i) => (
                  <button
                    key={label}
                    className={i <= step ? "reached" : ""}
                    disabled={i >= step || busy}
                    aria-current={i === step ? "step" : undefined}
                    onClick={() => move(i)}
                  >
                    <span>{step > i ? <Check /> : i + 1}</span>
                    {label}
                  </button>
                ))}
              </div>
              {step === 0 ? (
                <Suspense fallback={<p role="status">Loading map…</p>}>
                  <Location
                    site={site}
                    choose={select}
                    outline={outline}
                    measure={measure}
                    next={() => move(1)}
                  />
                </Suspense>
              ) : step === 3 && result ? (
                <Suspense fallback={<p>Loading charts…</p>}>
                  <Results
                    key={JSON.stringify([result.site, result.data])}
                    item={result}
                    edit={() => {
                      if (data.subsidy && !data.ui?.scheme)
                        set({ subsidy: false, tn_subsidy: false });
                      move(2);
                    }}
                    save={() => {
                      persist([result, ...reports.filter((x) => x !== result)]);
                      modal("Saved reports");
                    }}
                  />
                </Suspense>
              ) : (
                <Inputs
                  step={step}
                  data={data}
                  set={set}
                  measured={+polygonArea(outline).toFixed(1)}
                  back={() => move(step - 1)}
                  next={() => (step === 1 ? move(2) : calculate())}
                  busy={busy}
                  error={error}
                />
              )}
            </div>
          </main>
          <footer className="wrap">
            <span>
              <ShieldCheck />
              Independent estimates for India
            </span>
            <button onClick={() => modal("Methodology")}>
              Data sources & assumptions
            </button>
          </footer>
        </>
      )}
      <dialog ref={dialog} aria-labelledby="modal-title">
        <div className="row">
          <h2 id="modal-title">{tab}</h2>
          <button title="Close" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        {tab === "Saved reports" ? (
          <>
            <p>
              Saved only in this browser, including your location and inputs.
            </p>
            {!reports.length && (
              <p>No reports yet. Run an assessment and choose Save report.</p>
            )}
            {reports.map((item, i) => (
              <div className="row saved" key={i}>
                <button
                  onClick={() => {
                    update(item.data);
                    choose(item.site);
                    show(item);
                    plot([]);
                    if (home) page(false);
                    move(3);
                    dialog.current?.close();
                  }}
                >
                  {item.example && "Sample · "}
                  {item.site.name} · {item.report.kw} kWp · {item.date}
                </button>
                <button
                  title="Delete report"
                  onClick={() => persist(reports.filter((r) => r !== item))}
                >
                  <Trash2 />
                </button>
              </div>
            ))}
          </>
        ) : tab === "Help" ? (
          <>
            <h3>How do I measure my roof?</h3>
            <p>
              Search a street, city, PIN or latitude and longitude in India.
              Scroll over the map, pinch or use the zoom buttons. Choose Draw
              rooftop and tap each corner in order, then confirm the area. You
              can also enter square metres under Property.
            </p>
            <h3>What should I have ready?</h3>
            <p>
              A recent electricity bill, an estimate of usable roof space and
              your installer’s quote. Check subsidy eligibility and export terms
              with your provider.
            </p>
            <h3>Who sees the location?</h3>
            <p>
              District names are matched locally. Other search terms may go to
              OpenStreetMap Nominatim. Avoid private details. Map providers
              receive tile requests. The server sends rounded coordinates for
              weather analysis. Saved reports stay on this device.
            </p>
          </>
        ) : (
          <>
            <h3>Tamil Nadu locations</h3>
            <p>
              Districts start at the headquarters listed by{" "}
              <a href="https://lokbhavan.tn.gov.in/districts-of-tamil-nadu/">
                Tamil Nadu Lok Bhavan
              </a>
              . Town locations adapted from{" "}
              <a href="https://www.geonames.org/">GeoNames</a> under{" "}
              <a href="https://creativecommons.org/licenses/by/4.0/">
                CC BY 4.0
              </a>
              . Move the pin to your building for a site estimate.
            </p>
            <h3>Sunlight and generation</h3>
            <p>
              We use hourly 2023–2025 ERA5 weather from{" "}
              <a href="https://open-meteo.com/">Open-Meteo</a> and pvlib. Faiman
              cell temperature, PVWatts conversion, 8% balance-of-system losses,
              inverter efficiency and your shading estimate turn sunlight into
              electricity. Each 500 W panel needs an assumed 3 m² with spacing.
            </p>
            <h3>Cleaning and water</h3>
            <p>
              CAMS air quality and rainfall inform the HSU soiling model.
              Gridded estimates cannot capture every construction site, tree or
              nearby road. Confirm cleaning practices with the manufacturer.
            </p>
            <h3>Investment</h3>
            <p>
              We compare 25-year discounted cash flows within your roof and
              budget limits. Tamil Nadu plans use the{" "}
              <a href="https://www.tnpdcl.org/static/tnpdcl/assets/files/tariff/2026/TO122026.pdf">
                FY 2026–27 tariff order
              </a>{" "}
              and domestic concessions. We model six two-month bills starting in
              April with equal demand. Unused net-meter units lapse in March.
              Verify your agreement and{" "}
              <a href="https://www.pmsuryaghar.gov.in/">PM Surya Ghar</a>{" "}
              eligibility before relying on an incentive. All estimates need a
              site survey.
            </p>
            <p>
              Search ©{" "}
              <a href="https://www.openstreetmap.org/copyright">
                OpenStreetMap contributors
              </a>
              . Weather and CAMS data via Open-Meteo, CC BY 4.0.
            </p>
          </>
        )}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
