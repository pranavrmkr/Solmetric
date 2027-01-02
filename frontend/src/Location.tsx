import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { DistrictPicker } from "./DistrictPicker";
import {
  ArrowRight,
  Check,
  LocateFixed,
  MapPin,
  Maximize,
  Minimize,
  Minus,
  Plus,
  Search,
  SquareDashedMousePointer,
  Undo2,
  X,
} from "lucide-react";
import {
  inStudyRegion,
  searchPlaces,
  fmt,
  polygonArea,
  publicLocation,
  type Place,
} from "./data";

type Props = {
  site: Place;
  choose: (p: Place) => void;
  next: () => void;
  outline: number[][];
  measure: (points: number[][]) => void;
};
const icon = L.divIcon({
  className: "pin",
  html: "<div><i></i></div>",
  iconSize: [40, 48],
  iconAnchor: [20, 46],
});
export function Location({ site, choose, next, outline, measure }: Props) {
  const holder = useRef<HTMLDivElement>(null),
    map = useRef<L.Map | null>(null);
  const [sat, setSat] = useState(true),
    [full, expand] = useState(false),
    [drawing, draw] = useState(false);
  const [points, plot] = useState<number[][]>([]),
    [error, fail] = useState(""),
    [query, search] = useState(""),
    [busy, wait] = useState(false);
  const [results, list] = useState<Place[]>([]),
    [offline, unavailable] = useState(false);
  const area = polygonArea(points);
  function initialZoom(p: Place) {
    return p.name.includes(", Tamil Nadu") ? 13 : 16;
  }
  function select(p: Place, zoom = initialZoom(p)) {
    if (!inStudyRegion(p)) {
      fail("Select a location in India.");
      return;
    }
    const nearSite = Math.hypot(site.lat - p.lat, site.lon - p.lon) < 0.01;
    const local = publicLocation(site);
    if (
      nearSite &&
      (p.name === "Pinned location" || p.name === "Measured rooftop") &&
      local !== "Location withheld"
    )
      choose({ ...p, locality: local });
    else choose(p);
    measure([]);
    fail("");
    search("");
    list([]);
    draw(false);
    map.current?.setView([p.lat, p.lon], zoom);
  }
  useEffect(() => {
    const m = (map.current = L.map(holder.current!, {
      zoomControl: false,
      attributionControl: false,
      maxZoom: 21,
      minZoom: 5,
      scrollWheelZoom: true,
      wheelPxPerZoomLevel: 100,
      wheelDebounceTime: 35,
      zoomSnap: 0.5,
    }).setView([site.lat, site.lon], outline.length ? 20 : initialZoom(site)));
    L.control.attribution({ prefix: false }).addTo(m);
    const ob = new ResizeObserver(() => m.invalidateSize());
    ob.observe(holder.current!);
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") expand(false);
    };
    window.addEventListener("keydown", escape);
    return () => {
      ob.disconnect();
      m.remove();
      window.removeEventListener("keydown", escape);
    };
  }, []);
  useEffect(() => {
    const m = map.current!;
    unavailable(false);
    const layer = L.tileLayer(
      sat
        ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
        : "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        maxNativeZoom: 19,
        maxZoom: 21,
        attribution: sat
          ? "Imagery © Esri, Maxar, Earthstar Geographics"
          : '© <a href="https://openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      },
    );
    layer.on("tileloadstart", ({ tile }) => {
      const size = layer.getTileSize();
      tile.setAttribute("width", String(size.x));
      tile.setAttribute("height", String(size.y));
    });
    let loaded = 0;
    layer.on("tileload", () => {
      loaded++;
      unavailable(false);
    });
    layer.on("tileerror", () => {
      if (!loaded) unavailable(true);
    });
    layer.addTo(m);
    return () => {
      layer.remove();
    };
  }, [sat]);
  useEffect(() => {
    const m = map.current!,
      group = L.layerGroup().addTo(m);
    const onClick = (e: L.LeafletMouseEvent) => {
      if (drawing) plot((old) => [...old, [e.latlng.lat, e.latlng.lng]]);
      else
        select(
          { name: "Pinned location", lat: e.latlng.lat, lon: e.latlng.lng },
          m.getZoom(),
        );
    };
    m.on("click", onClick);
    if (!drawing && !outline.length) {
      const pin = L.marker([site.lat, site.lon], {
        draggable: true,
        icon,
        title: "Drag to your roof",
      }).addTo(group);
      pin.on("dragend", () => {
        const p = pin.getLatLng();
        select(
          { name: "Pinned location", lat: p.lat, lon: p.lng },
          m.getZoom(),
        );
      });
    }
    const path = (drawing ? points : outline) as L.LatLngTuple[];
    if (path.length) {
      L.polygon(path, {
        color: "#ffca44",
        fillOpacity: 0.26,
        interactive: false,
      }).addTo(group);
      path.forEach((p) =>
        L.circleMarker(p, {
          radius: 4,
          color: "white",
          fillOpacity: 1,
          interactive: false,
        }).addTo(group),
      );
    }
    return () => {
      group.remove();
      m.off("click", onClick);
    };
  });
  async function find() {
    const q = query.trim();
    if (!q || busy) return;
    list([]);
    fail("");
    wait(true);
    try {
      const places = await searchPlaces(q);
      if (!places.length)
        fail("No match. Try a nearby street, city or PIN code.");
      else if (places.length === 1) select(places[0]);
      else list(places);
    } catch {
      fail(
        "Search unavailable. Enter a city or coordinates, or select a point on the map.",
      );
    } finally {
      wait(false);
    }
  }
  function locate() {
    if (!navigator.geolocation) {
      fail("Location services are unavailable.");
      return;
    }
    wait(true);
    navigator.geolocation.getCurrentPosition(
      (r) => {
        wait(false);
        select(
          {
            name: "Current location",
            lat: r.coords.latitude,
            lon: r.coords.longitude,
          },
          19,
        );
      },
      () => {
        wait(false);
        fail("Location unavailable. Search or pin the map instead.");
      },
      { timeout: 9000 },
    );
  }
  function finish() {
    const center = L.polygon(points as L.LatLngTuple[])
      .getBounds()
      .getCenter();
    select(
      {
        name: "Measured rooftop",
        lat: center.lat,
        lon: center.lng,
        confirmed: true,
      },
      map.current!.getZoom(),
    );
    measure(points);
    expand(false);
  }
  return (
    <section className="surface location" data-enter>
      <div className="locForm">
        <h2>Locate your rooftop</h2>
        <label className="searchLabel" htmlFor="address">
          Scroll or pinch to zoom. Pin your roof.
        </label>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            find();
          }}
          className="search"
        >
          <Search />
          <input
            id="address"
            aria-describedby="search-privacy"
            aria-label="Address or PIN code"
            value={query}
            placeholder="Address, city or PIN code"
            onChange={(e) => {
              search(e.target.value);
              list([]);
              fail("");
            }}
          />
          <button title="Search" aria-label="Search" disabled={busy}>
            <ArrowRight />
          </button>
          {results.length > 0 && (
            <div className="results">
              {results.map((p) => (
                <button
                  type="button"
                  key={p.name + p.lat + "," + p.lon}
                  onClick={() => select(p)}
                >
                  {p.name}
                </button>
              ))}
            </div>
          )}
        </form>
        <div className="locationOptions">
          <button className="text locate" onClick={locate} disabled={busy}>
            <LocateFixed />
            {busy ? "Locating…" : "Use my location"}
          </button>
          <DistrictPicker choose={select} disabled={busy} />
        </div>
        <small id="search-privacy">
          Searches may go to OpenStreetMap. Omit personal details.
        </small>
        {error && <p role="alert">{error}</p>}
        <div className="selected">
          <span className="pinBadge">
            <MapPin />
          </span>
          <div>
            <small>Selected location</small>
            <strong>{site.name}</strong>
            <small>
              {site.lat.toFixed(5)}° N, {site.lon.toFixed(5)}° E{" "}
              {outline.length > 0 && " · " + fmt(polygonArea(outline), " m²")}
            </small>
          </div>
        </div>
        <label className="check roofConfirm">
          <input
            type="checkbox"
            checked={!!site.confirmed}
            onChange={(e) => choose({ ...site, confirmed: e.target.checked })}
          />
          I’ve checked this roof on the map
        </label>
        {!site.confirmed && (
          <small className="approx">
            Approximate location · confirm the building before relying on this
            estimate.
          </small>
        )}
        <button
          className="primary wide"
          disabled={busy || drawing}
          onClick={() => {
            if (query.trim()) find();
            else next();
          }}
        >
          {query.trim() ? "Find location" : "Continue"} <ArrowRight />
        </button>
      </div>
      <div
        className={
          "map " + (full ? "expanded " : "") + (drawing ? "drawing" : "")
        }
      >
        <div ref={holder} className="tiles" aria-label="Rooftop map" />
        <div className="switcher">
          <button
            aria-pressed={!sat}
            className={!sat ? "active" : ""}
            onClick={() => setSat(false)}
          >
            Map
          </button>
          <button
            aria-pressed={sat}
            className={sat ? "active" : ""}
            onClick={() => setSat(true)}
          >
            Satellite
          </button>
        </div>
        <button
          className="expand"
          title={full ? "Exit full screen" : "Expand map"}
          onClick={() => expand(!full)}
        >
          {full ? <Minimize /> : <Maximize />}
        </button>
        <div className="zoom">
          <button title="Zoom in" onClick={() => map.current?.zoomIn()}>
            <Plus />
          </button>
          <button title="Zoom out" onClick={() => map.current?.zoomOut()}>
            <Minus />
          </button>
        </div>
        {offline && (
          <span className="offline">
            Tiles unavailable. Switch layers or search above.
          </span>
        )}
        <div className="draw">
          {drawing ? (
            <>
              <button title="Cancel" onClick={() => draw(false)}>
                <X />
              </button>
              <button
                title="Undo corner"
                onClick={() => plot(points.slice(0, -1))}
              >
                <Undo2 />
              </button>
              <button disabled={area < 3 || area > 10000} onClick={finish}>
                <Check />
                {points.length < 3 ? "Tap roof corners" : fmt(area, " m²")}
              </button>
            </>
          ) : (
            <button
              onClick={() => {
                if (outline.length) {
                  measure([]);
                  return;
                }
                draw(true);
                plot([]);
                const m = map.current!;
                if (m.getZoom() < 19) m.setView([site.lat, site.lon], 19);
              }}
            >
              <SquareDashedMousePointer />
              {outline.length ? "Clear outline" : "Draw rooftop"}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
