/**
 * Downloads everything the kiosk UI needs from the internet ONCE, and saves
 * it inside the project so the app itself runs fully offline:
 *
 *  1. Photos  — the files listed in data/content/image-picks.json are
 *               downloaded from Wikimedia Commons (free licences) into
 *               public/places/<place_id>/<n>.jpg, with author + licence
 *               saved to data/generated/images.json for on-screen credits.
 *
 *  2. Routes  — real street routes from the kiosk (data/content/kiosk.json)
 *               to every place, walking and driving, with turn-by-turn steps,
 *               using the free OSRM service on OpenStreetMap data.
 *               Saved to data/generated/routes.json. If the service is down
 *               for a place, a straight-line estimate is stored instead.
 *
 * Run:  npm run assets:fetch   then   npm run db:seed
 * Flags: --routes-only  |  --images-only
 */

import fs from "fs";
import path from "path";
import { places } from "./seed";

const ROOT = path.join(__dirname, "..");
const GEN_DIR = path.join(ROOT, "data", "generated");
const PUBLIC_PLACES = path.join(ROOT, "public", "places");
const UA = "HeritageKioskGuide/1.0 (tourism kiosk; educational project)";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return (await res.json()) as T;
}

// ------------------------------------------------------------------ //
// 1. Photos                                                           //
// ------------------------------------------------------------------ //

type CommonsPage = {
  title: string;
  imageinfo?: {
    thumburl: string;
    descriptionurl: string;
    extmetadata?: Record<string, { value: string }>;
  }[];
};

const stripHtml = (s: string) =>
  s.replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();

async function fetchImages() {
  const picks = JSON.parse(
    fs.readFileSync(path.join(ROOT, "data", "content", "image-picks.json"), "utf8"),
  ) as Record<string, string[]>;

  const out: Record<string, unknown[]> = {};
  for (const [placeId, titles] of Object.entries(picks)) {
    const url =
      "https://commons.wikimedia.org/w/api.php?" +
      new URLSearchParams({
        action: "query",
        format: "json",
        titles: titles.join("|"),
        prop: "imageinfo",
        iiprop: "url|extmetadata",
        iiurlwidth: "1280",
        iiextmetadatafilter: "LicenseShortName|LicenseUrl|Artist",
      });
    const data = await getJson<{ query: { pages: Record<string, CommonsPage>; normalized?: { from: string; to: string }[] } }>(url);
    const byTitle = new Map(Object.values(data.query.pages).map((p) => [p.title, p]));
    const norm = new Map((data.query.normalized ?? []).map((n) => [n.from, n.to]));

    const dir = path.join(PUBLIC_PLACES, placeId);
    fs.mkdirSync(dir, { recursive: true });
    const list: unknown[] = [];
    for (const title of titles) {
      const page = byTitle.get(norm.get(title) ?? title);
      const info = page?.imageinfo?.[0];
      if (!info) {
        console.warn(`  ✗ ${placeId}: not found on Commons → ${title}`);
        continue;
      }
      const n = list.length + 1;
      const file = path.join(dir, `${n}.jpg`);
      const img = await fetch(info.thumburl, { headers: { "User-Agent": UA } });
      if (!img.ok) {
        console.warn(`  ✗ ${placeId}: download failed (${img.status}) → ${title}`);
        continue;
      }
      fs.writeFileSync(file, Buffer.from(await img.arrayBuffer()));
      const m = info.extmetadata ?? {};
      list.push({
        src: `/places/${placeId}/${n}.jpg`,
        title: title.replace(/^File:/, "").replace(/\.\w+$/, ""),
        author: stripHtml(m.Artist?.value ?? "Unknown"),
        license: m.LicenseShortName?.value ?? "See source",
        licenseUrl: m.LicenseUrl?.value ?? "",
        sourceUrl: info.descriptionurl,
      });
      await sleep(250);
    }
    out[placeId] = list;
    console.log(`  ✓ ${placeId}: ${list.length} photos`);
  }
  fs.writeFileSync(path.join(GEN_DIR, "images.json"), JSON.stringify(out, null, 2));
}

// ------------------------------------------------------------------ //
// 2. Routes                                                           //
// ------------------------------------------------------------------ //

type LngLat = [number, number];
type Step = { text: string; distance: number };

type OsrmStep = {
  distance: number;
  name: string;
  maneuver: { type: string; modifier?: string; bearing_after: number; exit?: number };
};
type OsrmResponse = {
  code: string;
  routes: { distance: number; duration: number; geometry: { coordinates: LngLat[] }; legs: { steps: OsrmStep[] }[] }[];
};

const COMPASS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
const compass = (deg: number) => COMPASS[Math.round(((deg % 360) + 360) % 360 / 45) % 8];

function bearing(a: LngLat, b: LngLat) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const [lon1, lat1] = a.map(toRad);
  const [lon2, lat2] = b.map(toRad);
  const y = Math.sin(lon2 - lon1) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(lon2 - lon1);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

function haversine(a: LngLat, b: LngLat) {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLon = toRad(b[0] - a[0]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Turn OSRM's machine maneuvers into short, friendly sentences. */
function describe(step: OsrmStep, placeName: string, kioskName: string): string | null {
  // "Othavadai Street; Koneri Road" → "Othavadai Street"; drop "(Thiruvanmiyur - … Road)"
  const road = step.name ? step.name.split(";")[0].replace(/\s*\(.*\)\s*/g, "").trim() || null : null;
  const onto = road ? ` onto ${road}` : "";
  const on = road ? ` on ${road}` : "";
  const mod = step.maneuver.modifier;
  switch (step.maneuver.type) {
    case "depart":
      return `Start from the ${kioskName}, head ${compass(step.maneuver.bearing_after)}${on}`;
    case "arrive":
      return `Arrive at ${placeName}`;
    case "turn":
    case "end of road":
      if (mod === "straight") return `Continue straight${on}`;
      if (mod === "uturn") return `Make a U-turn${on}`;
      return `Turn ${mod ?? ""}${onto}`.replace(/\s+/g, " ");
    case "fork":
      return `Keep ${mod?.replace("slight ", "") ?? "straight"} at the fork${on}`;
    case "roundabout":
    case "rotary":
    case "roundabout turn":
      return `At the roundabout, take exit ${step.maneuver.exit ?? 1}${onto}`;
    case "merge":
    case "on ramp":
    case "off ramp":
      return `Merge${onto}`;
    case "new name":
    case "continue":
    case "notification":
    default:
      if (mod === "uturn") return `Make a U-turn${onto}`;
      if (!road) return null; // nothing useful to say
      return mod && mod !== "straight" ? `Bear ${mod.replace("slight ", "")}${onto}` : `Continue on ${road}`;
  }
}

function buildSteps(raw: OsrmStep[], placeName: string, kioskName: string): Step[] {
  const steps: Step[] = [];
  for (const s of raw) {
    const text = describe(s, placeName, kioskName);
    // tiny unnamed jogs (< 30 m) only add noise to a kiosk screen
    const isJog = !s.name && s.distance < 30 && !["depart", "arrive"].includes(s.maneuver.type);
    if (!text || isJog) {
      // fold the distance of a silent step into the previous one
      if (steps.length) steps[steps.length - 1].distance += s.distance;
      continue;
    }
    // merge consecutive identical sentences (e.g. repeated "Continue on X")
    const prev = steps[steps.length - 1];
    if (prev && prev.text === text) {
      prev.distance += s.distance;
      continue;
    }
    steps.push({ text, distance: s.distance });
  }
  return steps.map((s) => ({ text: s.text, distance: Math.round(s.distance) }));
}

function straightLine(from: LngLat, to: LngLat, mode: string, placeName: string, kioskName: string) {
  const d = haversine(from, to);
  const factor = mode === "walking" ? 1.3 : 1.4; // streets are never straight
  const speed = mode === "walking" ? 4.5 / 3.6 : 20 / 3.6; // m/s
  const distance = d * factor;
  return {
    distance,
    duration: distance / speed,
    provider: "straight_line_estimate",
    geometry: [from, to],
    steps: [
      { text: `Start from the ${kioskName}, head ${compass(bearing(from, to))}`, distance: Math.round(distance) },
      { text: `Arrive at ${placeName}`, distance: 0 },
    ],
  };
}

async function fetchRoutes() {
  const kiosk = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "content", "kiosk.json"), "utf8")) as {
    name: string;
    latitude: number;
    longitude: number;
  };
  const from: LngLat = [kiosk.longitude, kiosk.latitude];
  const profiles = { walking: "routed-foot/route/v1/foot", driving: "routed-car/route/v1/driving" } as const;

  const routes: Record<string, Record<string, unknown>> = {};
  for (const p of places) {
    const to: LngLat = [p.longitude, p.latitude];
    routes[p.id] = {};
    for (const [mode, profile] of Object.entries(profiles)) {
      const url = `https://routing.openstreetmap.de/${profile}/${from.join(",")};${to.join(",")}?steps=true&overview=full&geometries=geojson`;
      try {
        const data = await getJson<OsrmResponse>(url);
        if (data.code !== "Ok" || !data.routes[0]) throw new Error(data.code);
        const r = data.routes[0];
        // OSRM's public foot profile uses ~5 km/h; keep its duration as-is.
        routes[p.id][mode] = {
          distance: r.distance,
          duration: r.duration,
          provider: "osrm_openstreetmap",
          geometry: r.geometry.coordinates.map(([x, y]) => [+x.toFixed(6), +y.toFixed(6)]),
          steps: buildSteps(r.legs[0].steps, p.name, kiosk.name),
        };
        console.log(`  ✓ ${p.id} ${mode}: ${Math.round(r.distance)} m, ${Math.round(r.duration / 60)} min`);
      } catch (err) {
        routes[p.id][mode] = straightLine(from, to, mode, p.name, kiosk.name);
        console.warn(`  ~ ${p.id} ${mode}: routing failed (${(err as Error).message}) → straight-line estimate`);
      }
      await sleep(400); // be polite to the free public server
    }
  }
  fs.writeFileSync(
    path.join(GEN_DIR, "routes.json"),
    JSON.stringify({ kiosk: { latitude: kiosk.latitude, longitude: kiosk.longitude }, fetchedAt: new Date().toISOString(), routes }),
  );
}

async function main() {
  fs.mkdirSync(GEN_DIR, { recursive: true });
  const only = process.argv[2];
  if (only !== "--routes-only") {
    console.log("Downloading photos from Wikimedia Commons…");
    await fetchImages();
  }
  if (only !== "--images-only") {
    console.log("Fetching routes from the kiosk (OpenStreetMap / OSRM)…");
    await fetchRoutes();
  }
  console.log("Done. Now run: npm run db:seed");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
