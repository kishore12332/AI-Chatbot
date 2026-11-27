"use client";

import { LngLatBounds, Map as MlMap, Marker, setWorkerUrl, type GeoJSONSource, type StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import type { Kiosk, KioskRoute } from "@/lib/kiosk/types";
import { IconMinus, IconPlus } from "./icons";

/**
 * Real street map (OpenStreetMap via the free OpenFreeMap tiles) with:
 *  - the route line in the theme purple
 *  - "You are here · Visitor Center" marker at the kiosk
 *  - a red pin + label at the destination
 *  - big +/− zoom buttons (touch-friendly for the kiosk)
 * If the vector style can't load, it falls back to plain OSM raster tiles.
 */

setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");

const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const FALLBACK_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors",
    },
  },
  layers: [{ id: "osm", type: "raster", source: "osm" }],
};

type Props = {
  route: KioskRoute;
  kiosk: Kiosk;
  place: { name: string; lat: number; lng: number };
  /** Marker texts in the visitor's language */
  labels: { here: string; kiosk: string; place: string; zoomIn: string; zoomOut: string };
};

function startEl() {
  const el = document.createElement("div");
  el.className = "flex flex-col items-center";
  el.innerHTML = `
    <div class="mb-1.5 rounded-xl bg-white px-3 py-1.5 text-center shadow-lg" style="font-family:inherit">
      <div data-here class="text-[13px] font-extrabold text-[#1d1a38] leading-tight"></div>
      <div data-name class="text-[12px] font-medium text-[#5d5878] leading-tight"></div>
    </div>
    <div class="grid place-items-center rounded-full bg-white p-1 shadow-lg">
      <div class="size-5 rounded-full border-[5px] border-[#6c47ff] bg-white"></div>
    </div>`;
  return el;
}

function endEl() {
  const el = document.createElement("div");
  el.className = "flex flex-col items-center";
  el.innerHTML = `
    <div data-name class="mb-1 rounded-xl bg-white px-3 py-1.5 text-[13px] font-extrabold text-[#1d1a38] shadow-lg"></div>
    <svg width="38" height="48" viewBox="0 0 38 48" aria-hidden="true">
      <path d="M19 47s16-15.5 16-28A16 16 0 0 0 3 19c0 12.5 16 28 16 28z" fill="#e5484d" stroke="#fff" stroke-width="3"/>
      <circle cx="19" cy="19" r="6" fill="#fff"/>
    </svg>`;
  return el;
}

export default function RouteMap({ route, kiosk, place, labels }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const startRef = useRef<HTMLElement | null>(null);
  const endRef = useRef<HTMLElement | null>(null);
  const [ready, setReady] = useState(false);

  // Create the map once
  useEffect(() => {
    if (!box.current) return;
    let usedFallback = false;
    const map = new MlMap({
      container: box.current,
      style: STYLE_URL,
      center: [kiosk.lng, kiosk.lat],
      zoom: 15,
      attributionControl: { compact: true },
      dragRotate: false,
      pitchWithRotate: false,
    });
    mapRef.current = map;
    map.touchZoomRotate.disableRotation();

    map.on("error", (e) => {
      // Style failed (offline / blocked) → plain OSM tiles
      if (!usedFallback && !map.isStyleLoaded() && /style|fetch|Failed/i.test(String(e.error?.message ?? ""))) {
        usedFallback = true;
        map.setStyle(FALLBACK_STYLE);
      }
    });
    map.on("load", () => setReady(true));

    startRef.current = startEl();
    endRef.current = endEl();
    const start = new Marker({ element: startRef.current, anchor: "bottom", offset: [0, 6] }).setLngLat([kiosk.lng, kiosk.lat]).addTo(map);
    const end = new Marker({ element: endRef.current, anchor: "bottom" }).setLngLat([place.lng, place.lat]).addTo(map);

    return () => {
      start.remove();
      end.remove();
      map.remove();
      mapRef.current = null;
    };
  }, [kiosk, place]);

  // Marker labels follow the chosen language
  useEffect(() => {
    const set = (el: HTMLElement | null, sel: string, text: string) => {
      const t = el?.querySelector<HTMLElement>(sel);
      if (t) t.textContent = text;
    };
    set(startRef.current, "[data-here]", labels.here);
    set(startRef.current, "[data-name]", labels.kiosk);
    set(endRef.current, "[data-name]", labels.place);
  }, [labels.here, labels.kiosk, labels.place, kiosk, place]);

  // Draw / update the route whenever the mode changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const data = { type: "Feature" as const, properties: {}, geometry: { type: "LineString" as const, coordinates: route.geometry } };
    const src = map.getSource("route") as GeoJSONSource | undefined;
    if (src) src.setData(data);
    else {
      map.addSource("route", { type: "geojson", data });
      map.addLayer({
        id: "route-casing",
        type: "line",
        source: "route",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#ffffff", "line-width": 11 },
      });
      map.addLayer({
        id: "route-line",
        type: "line",
        source: "route",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#6c47ff", "line-width": 6 },
      });
    }
    map.setPaintProperty("route-line", "line-dasharray", route.provider === "straight_line_estimate" ? [1.5, 1.5] : undefined);

    const bounds = route.geometry.reduce((b, c) => b.extend(c), new LngLatBounds(route.geometry[0], route.geometry[0]));
    bounds.extend([kiosk.lng, kiosk.lat]).extend([place.lng, place.lat]);
    map.fitBounds(bounds, { padding: { top: 110, bottom: 70, left: 60, right: 80 }, maxZoom: 17.5, duration: 700 });
  }, [route, ready, kiosk, place]);

  return (
    <div className="relative size-full overflow-hidden rounded-[20px] bg-[#dfe9d6]">
      {/* size via h/w (maplibre's CSS forces position:relative on this element) */}
      <div ref={box} className="h-full w-full" />
      <div className="absolute bottom-6 right-3 z-10 flex flex-col overflow-hidden rounded-2xl bg-white shadow-lg">
        <button onClick={() => mapRef.current?.zoomIn()} className="grid size-12 place-items-center text-ink hover:bg-primary-soft" aria-label={labels.zoomIn}>
          <IconPlus />
        </button>
        <span className="mx-2 h-px bg-line" />
        <button onClick={() => mapRef.current?.zoomOut()} className="grid size-12 place-items-center text-ink hover:bg-primary-soft" aria-label={labels.zoomOut}>
          <IconMinus />
        </button>
      </div>
    </div>
  );
}
