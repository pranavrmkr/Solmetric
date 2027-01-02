import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  ChevronDown,
  FolderOpen,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Menu,
  Minus,
  Plus,
  Sun,
  X,
} from "lucide-react";
import {
  api,
  chennai,
  cities,
  otherCities,
  payload,
  utilityDefaults,
  type Report,
  searchPlaces,
  inStudyRegion,
  fmt,
  money,
  months,
  type Place,
  type Options,
} from "./data";
import examples from "./examples.json";
import { Benefits } from "./Benefits";
import { DistrictPicker } from "./DistrictPicker";
import { districts } from "./tamilNadu";
import mountChapters from "../motion/moment.js";
import { scrub, reduced } from "../motion/lib.js";
import "../motion/moment.css";
import "./home.css";

type Props = {
  onStart: (site?: Place) => void;
  onExample: (site: Place, options: Options, preview?: Report) => Promise<void>;
  modal: (name: string) => void;
  busy: boolean;
  error: string;
};

const walkthrough = [
  [
    "Find your rooftop",
    "Search for a city or PIN code, then place the pin on your building. Draw around the usable roof or enter its area in square metres.",
    "measure",
    "A roof outlined on a street lined with coconut palms",
  ],
  [
    "Add your electricity bill",
    "Enter one or two months of electricity use or energy charges. Add your tariff and budget, and tell us about shade and water availability.",
    "usage",
    "A household checking energy charges on a bill",
  ],
  [
    "Compare your options",
    "See how much different system sizes cost, when your savings could cover installation, and whether cleaning equipment pays off.",
    "plan",
    "A couple comparing a rooftop solar plan on a tablet",
  ],
];

function HowItWorks() {
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = section.current!;
    const controller = mountChapters(el, {}, { scrub, reduced });
    return () => controller.destroy?.();
  }, []);
  function jump(i: number) {
    const el = section.current!;
    if (el.classList.contains("is-live")) {
      const start = window.scrollY + el.getBoundingClientRect().top;
      window.scrollTo({
        top:
          start +
          ((el.offsetHeight - window.innerHeight) * (i + 0.35)) /
            walkthrough.length,
        behavior: "smooth",
      });
    }
  }
  return (
    <section
      id="how-it-works"
      className="guide"
      data-moment="pinned-chapters"
      ref={section}
    >
      <div className="wrap mo-pc__grid">
        <div className="mo-pc__text">
          <h2>How it works</h2>
          <ol className="mo-pc__steps">
            {walkthrough.map(([name, description, image, alt], i) => (
              <li key={image} className="mo-pc__step">
                <h3>
                  <button onClick={() => jump(i)}>
                    <span>0{i + 1}</span>
                    {name}
                  </button>
                  <span className="staticTitle">
                    0{i + 1} &nbsp; {name}
                  </span>
                </h3>
                <p>{description}</p>
                <figure className="mo-pc__visual">
                  <img
                    loading="lazy"
                    src={"/" + image + ".webp"}
                    srcSet={`/${image}-small.webp 680w, /${image}.webp 1200w`}
                    sizes="(max-width: 639px) 89vw, (max-width: 1023px) 41vw, 600px"
                    alt={alt}
                    width="1200"
                    height="900"
                  />
                </figure>
              </li>
            ))}
          </ol>
        </div>
        <div className="mo-pc__visuals"></div>
      </div>
    </section>
  );
}

function RoofSearch({ onStart, busy }: Pick<Props, "onStart" | "busy">) {
  const [query, setQuery] = useState(""),
    [matches, setMatches] = useState<Place[]>([]);
  const [message, notify] = useState(""),
    [pending, wait] = useState(false);
  const disabled = busy || pending;
  function choose(site: Place) {
    if (!inStudyRegion(site)) {
      notify("Choose a location in India.");
      return;
    }
    onStart(site);
  }
  async function search() {
    const term = query.trim();
    if (disabled) return;
    if (!term) {
      onStart();
      return;
    }
    notify("");
    setMatches([]);
    if (term.length < 2 || (/^\d+$/.test(term) && term.length !== 6)) {
      notify("Enter a city or a six-digit Indian PIN code.");
      return;
    }
    wait(true);
    try {
      const choices = await searchPlaces(term);
      if (!choices.length)
        notify("No match. Try another city or choose on the map.");
      else if (choices.length === 1) choose(choices[0]);
      else setMatches(choices);
    } catch {
      notify("Search is unavailable. Choose your rooftop on the map.");
    } finally {
      wait(false);
    }
  }
  function locate() {
    notify("");
    setMatches([]);
    if (!navigator.geolocation) {
      notify("Location services are unavailable. Try a city or PIN code.");
      return;
    }
    wait(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        wait(false);
        choose({
          name: "Current location",
          lat: coords.latitude,
          lon: coords.longitude,
        });
      },
      () => {
        wait(false);
        notify("Couldn’t get your location. Try a city or PIN code.");
      },
      { timeout: 9000 },
    );
  }
  return (
    <div className="finder">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          search();
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") setMatches([]);
        }}
      >
        <label className="entry" htmlFor="city">
          <MapPin aria-hidden="true" />
          <input
            aria-label="City or PIN code"
            id="city"
            aria-describedby="city-privacy"
            autoComplete="off"
            maxLength={180}
            disabled={disabled}
            placeholder=" "
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              notify("");
              setMatches([]);
            }}
          />
          <span className="cityLabel">City or PIN code</span>
        </label>
        <button className="go" disabled={disabled}>
          {pending ? "Locating…" : "Check my roof"}
          <ArrowRight />
        </button>
        {matches.length > 0 && (
          <div className="results">
            {matches.map((place) => (
              <button
                type="button"
                key={place.name + place.lat + "," + place.lon}
                onClick={() => choose(place)}
              >
                {place.name}
              </button>
            ))}
          </div>
        )}
      </form>
      {message && <p role="alert">{message}</p>}
      <div className="alternates">
        <button
          onClick={locate}
          disabled={disabled}
          aria-label="Use my location"
        >
          <LocateFixed />
          <span className="fullLabel">Use my location</span>
          <span className="shortLabel">My location</span>
        </button>
        <button
          onClick={() => onStart()}
          disabled={disabled}
          aria-label="Choose on map"
        >
          <MapIcon />
          <span className="fullLabel">Choose on map</span>
          <span className="shortLabel">Map</span>
        </button>
        <DistrictPicker choose={choose} disabled={disabled} />
      </div>
      <small id="city-privacy" className="privacy">
        Searches may go to OpenStreetMap. Omit personal details.
      </small>
    </div>
  );
}

function exampleOptions(site: Place): Options {
  return {
    ...examples.inputs,
    ...utilityDefaults(
      site.name.includes("Tamil Nadu") ? "TNPDCL" : "Other",
      "Residential",
    ),
  };
}

function Example({
  onStart,
  onExample,
  busy,
  error,
}: Pick<Props, "onStart" | "onExample" | "busy" | "error">) {
  const [site, setSite] = useState(chennai);
  const options = exampleOptions(site);
  const city = site.name.split(",")[0];
  const snapshot = examples.cities.find((row) => row.city === city);
  const [live, setLive] = useState<Report | null>();
  const pending = !snapshot && live === undefined;
  useEffect(() => {
    if (snapshot) return;
    const request = new AbortController();
    const timer = setTimeout(() => {
      api<Report>("assess", payload(site, exampleOptions(site)), request.signal)
        .then((report) => {
          if (!request.signal.aborted) setLive(report);
        })
        .catch(() => {
          if (!request.signal.aborted) setLive(null);
        });
    }, 400);
    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [site, snapshot]);
  return (
    <section id="sample-report" className="example">
      <div className="wrap exampleLayout">
        <div>
          <h2>Sample solar report</h2>
          <p>
            Compare all 38 Tamil Nadu district headquarters and six other Indian
            cities. Each example uses a {options.area} m² roof and{" "}
            {options.usage} kWh of electricity a month.
          </p>
          <label>
            Example city
            <span className="cityChoice">
              <MapPin />
              <select
                value={site.name}
                disabled={busy}
                onChange={(ev) => {
                  setLive(undefined);
                  setSite(cities.find((p) => p.name === ev.target.value)!);
                }}
              >
                <optgroup label="Tamil Nadu · District headquarters">
                  {districts.map(({ district, town, site }) => (
                    <option value={site.name} key={district}>
                      {town}
                      {town !== district && " · " + district}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Other Indian cities">
                  {otherCities.map(({ name }) => (
                    <option value={name} key={name}>
                      {name.split(",")[0]}
                    </option>
                  ))}
                </optgroup>
              </select>
              <ChevronDown />
            </span>
          </label>
          <button
            className="go"
            disabled={busy || pending}
            onClick={() => onExample(site, options, live ?? undefined)}
          >
            {busy ? "Calculating…" : "Open full report"}
            <ArrowRight />
          </button>
          <button
            className="startCity"
            disabled={busy}
            onClick={() => onStart(site)}
          >
            <MapIcon /> Choose my roof in {city}
          </button>
          {error && <p role="alert">{error}</p>}
        </div>
        <div className="preview" aria-live="polite">
          <ExampleChart
            city={city}
            tn={options.slabs}
            key={city}
            live={live}
            snapshot={snapshot}
          />
        </div>
      </div>
    </section>
  );
}

function ExampleChart({
  city,
  live,
  snapshot,
  tn,
}: {
  tn: boolean;
  city: string;
  live?: Report | null;
  snapshot?: (typeof examples.cities)[number];
}) {
  const [selected, selectMonth] = useState<number>();
  const [hovered, hoverMonth] = useState<number>();
  const focus = hovered ?? selected;
  const e =
    snapshot ??
    (live && {
      kw: live.kw,
      investment: live.financial.investment,
      net: live.financial.net,
      payback: live.financial.payback,
      kwh: Math.round(live.financial.kwh),
      monthly: live.monthly.map(Math.round),
    });
  if (!e)
    return (
      <div role="status">
        {live === null
          ? "Preview unavailable for " +
            city +
            ". Open the full report to retry."
          : "Calculating solar savings for " + city + "…"}
      </div>
    );
  const metrics = [
    ["System size", fmt(e.kw, " kWp")],
    ["Installation", money(e.investment)],
    ["Year one net savings", money(e.net)],
    ["Payback", fmt(e.payback, " years")],
  ];
  // Three equal intervals, rounded up to the next 25 kWh per interval.
  const step = Math.max(1, Math.ceil(Math.max(...e.monthly) / 75)) * 25;
  const scale = 3 * step;
  return (
    <>
      <div className="cityYield">
        <h3>
          <Sun /> {city}
        </h3>
        <span>{fmt(e.kwh / (365 * e.kw), " kWh/day per kWp", 2)}</span>
      </div>
      <dl>
        {metrics.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <div className="graphHead">
        <strong>
          {focus === undefined
            ? "Annual generation"
            : months[focus] + " generation"}
        </strong>
        <span>
          {fmt(focus === undefined ? e.kwh : e.monthly[focus], " kWh")}
        </span>
      </div>
      <div className="generationPlot">
        <div className="scale" aria-hidden="true">
          {[scale, 2 * step, step, 0].map((tick) => (
            <span key={tick}>{tick}</span>
          ))}
        </div>
        <div
          className="bars"
          role="group"
          aria-label="Monthly generation in kWh"
          onMouseLeave={() => hoverMonth(undefined)}
        >
          {e.monthly.map((amount, m) => (
            <button
              key={m}
              aria-label={months[m] + ": " + amount + " kWh"}
              aria-pressed={focus === m}
              onFocus={() => {
                hoverMonth(undefined);
                selectMonth(m);
              }}
              onMouseEnter={() => hoverMonth(m)}
              onClick={() => selectMonth(m)}
              onBlur={() => selectMonth(undefined)}
            >
              <i style={{ height: (amount * 100) / scale + "%" }} />
              <span>{months[m]}</span>
            </button>
          ))}
        </div>
      </div>
      <small>
        Based on {examples.period} Open-Meteo data,{" "}
        {tn
          ? "TNPDCL domestic rates and net metering"
          : "an assumed ₹8/kWh tariff"}{" "}
        and no rooftop subsidy. Estimates vary by roof.
        {live &&
          !live.air &&
          " Air data unavailable. Dust and cleaning excluded."}
      </small>
    </>
  );
}
const questions = [
  [
    "Does Solmetric cover all of Tamil Nadu?",
    "Yes. Choose any of the 38 districts to start at its headquarters, or search for a town or PIN code. For a village or an individual building, move the pin to your roof. Estimates use regional weather at the selected coordinates.",
  ],
  [
    "Is Solmetric free to use?",
    "Yes. Check a roof and download a PDF without creating an account. Solmetric is independent of solar installers.",
  ],
  [
    "What if I don’t know my roof area?",
    "Zoom in on the satellite map and select Draw rooftop. Mark the corners in order, then confirm the area. Leave out space for water tanks, shade and access paths.",
  ],
  [
    "Can I use a two-month electricity bill?",
    "Yes. Choose two months and enter the full units or energy charges. Solmetric shows the monthly average. Leave out fixed charges and taxes.",
  ],
  [
    "Does the estimate include subsidies?",
    "By default, you see the full cost. Answer the optional PM Surya Ghar questions in Electricity to compare prices for a household or housing society with and without assistance. Confirm eligibility on the national portal.",
  ],
  [
    "How accurate are the estimates?",
    "We use three years of regional sunlight, temperature, rain and air quality data. Nearby buildings, trees and construction can change conditions on your roof. Confirm the roof layout, local rates and costs with a site survey and a current quote.",
  ],
  [
    "Where are my reports saved?",
    "Saved reports stay in this browser on this device. You can delete them from Saved reports or download a PDF to keep a copy. Search terms may go to OpenStreetMap Nominatim. Avoid including personal details.",
  ],
];

function Brand({ lazy = false }: { lazy?: boolean }) {
  return (
    <a href="#top" className="brand" aria-label="Solmetric home">
      <img
        src="/sun.svg"
        width="48"
        height="44"
        alt=""
        loading={lazy ? "lazy" : "eager"}
      />
      Sol<span>metric</span>
    </a>
  );
}

export function Home(props: Props) {
  const [menu, toggle] = useState(false);
  return (
    <div className="landing" id="top">
      <header className="homeNav">
        <div className="wrap">
          <a className="skip" href="#city">
            Skip to roof search
          </a>
          <Brand />
          <nav
            aria-label="Main"
            className={menu ? "visible" : ""}
            onClick={() => toggle(false)}
          >
            <a href="#how-it-works">How it works</a>
            <a href="#sample-report">Sample report</a>
            <button onClick={() => props.modal("Methodology")}>
              Methodology
            </button>
            <a href="#faq">FAQs</a>
          </nav>
          <button
            className="savedReports"
            disabled={props.busy}
            onClick={() => {
              toggle(false);
              props.modal("Saved reports");
            }}
          >
            <FolderOpen />
            Saved reports
          </button>
          <button
            aria-label="Menu"
            className="menu"
            aria-expanded={menu}
            onClick={() => toggle(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <main>
        <section className="intro" data-enter>
          <div className="scene">
            <picture>
              <source
                media="(max-width: 700px)"
                srcSet="/solar-home-small.webp"
              />
              <img
                className="homeArt"
                fetchPriority="high"
                src="/solar-home.webp"
                width="1983"
                height="793"
                alt="Solar panels on a rooftop in a palm-lined Tamil Nadu neighbourhood"
              />
            </picture>
            <div className="wrap">
              <div className="hero-text">
                <div className="kicker">Solar planning for India</div>
                <h1>
                  Is rooftop solar
                  <br />
                  <span>worth it for you?</span>
                </h1>
                <p>
                  Use your roof and electricity bill to estimate installation
                  costs, yearly savings and payback. Free and independent.
                </p>
                <RoofSearch {...props} />
              </div>
            </div>
          </div>
          <Benefits />
        </section>
        <HowItWorks />
        <Example {...props} />
        <section className="faq" id="faq">
          <div className="wrap">
            <div>
              <h2>Frequently asked questions</h2>
              <p>
                Learn how the assessment uses your roof, electricity bill and
                local weather.
              </p>
              <button
                className="method"
                onClick={() => props.modal("Methodology")}
              >
                View methodology <ArrowUpRight />
              </button>
            </div>
            <div>
              {questions.map(([q, a]) => (
                <details key={q}>
                  <summary>
                    {q}
                    <Plus />
                    <Minus />
                  </summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
      <footer>
        <div className="wrap">
          <Brand lazy />
          <span>Independent rooftop solar estimates for India</span>
          <a href="#top">
            Back to top
            <ArrowUp />
          </a>
        </div>
      </footer>
    </div>
  );
}
