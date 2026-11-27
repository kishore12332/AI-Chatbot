import "server-only";
import { cacheLife } from "next/cache";
import { getDb, queryAll, queryOne } from "@/lib/db";
import type {
  AgendaEvent,
  FilterGroup,
  Fee,
  Hours,
  Kiosk,
  KioskRoute,
  PlaceCard,
  PlaceDetail,
  PlaceImage,
  TravelMode,
} from "./types";

// All reads come from data/mahabalipuram.db (built by `npm run db:seed`).
// The data only changes when you re-seed, so results are cached.

type Row = Record<string, string | number | null>;

const parse = <T,>(s: unknown): T | null => {
  if (typeof s !== "string" || !s) return null;
  try {
    return JSON.parse(s) as T;
  } catch {
    return null;
  }
};

async function kioskRow() {
  const db = await getDb();
  const k = queryOne<Row>(db, "SELECT * FROM kiosks LIMIT 1");
  if (!k) throw new Error("No kiosk in the database — run `npm run db:seed`.");
  return k;
}

export async function getKiosk(): Promise<Kiosk> {
  "use cache";
  cacheLife("days");
  const k = await kioskRow();
  return {
    id: String(k.id),
    name: String(k.name),
    fullName: String(k.full_name),
    lat: Number(k.latitude),
    lng: Number(k.longitude),
  };
}

const CARD_SQL = `
  SELECT p.id, p.name, p.short_description, p.image_url, p.visit_duration_minutes, g.filter_group,
         r.distance_meters AS walk_m, r.duration_seconds AS walk_s
  FROM places p
  JOIN place_guides g ON g.place_id = p.id
  LEFT JOIN kiosk_routes r ON r.place_id = p.id AND r.travel_mode = 'walking'
  WHERE p.is_active = 1`;

const toCard = (r: Row): PlaceCard => ({
  id: String(r.id),
  name: String(r.name),
  short: String(r.short_description),
  group: String(r.filter_group) as FilterGroup,
  image: r.image_url ? String(r.image_url) : null,
  walkMeters: r.walk_m == null ? null : Number(r.walk_m),
  walkSeconds: r.walk_s == null ? null : Number(r.walk_s),
  visitMin: Number(r.visit_duration_minutes),
});

/** Explore grid: nearest-to-kiosk first. */
export async function getPlaceCards(): Promise<PlaceCard[]> {
  "use cache";
  cacheLife("days");
  const db = await getDb();
  return queryAll<Row>(db, `${CARD_SQL} ORDER BY walk_m IS NULL, walk_m`).map(toCard);
}

export async function getPlaceIds(): Promise<string[]> {
  "use cache";
  cacheLife("days");
  const db = await getDb();
  return queryAll<Row>(db, "SELECT id FROM places WHERE is_active = 1").map((r) => String(r.id));
}

export async function getPlace(id: string): Promise<PlaceDetail | null> {
  "use cache";
  cacheLife("days");
  const db = await getDb();
  const r = queryOne<Row>(
    db,
    `SELECT p.*, g.filter_group, g.difficulty, g.highlights, g.guide_intro, g.best_time,
            r.distance_meters AS walk_m, r.duration_seconds AS walk_s
     FROM places p
     JOIN place_guides g ON g.place_id = p.id
     LEFT JOIN kiosk_routes r ON r.place_id = p.id AND r.travel_mode = 'walking'
     WHERE p.id = ? AND p.is_active = 1`,
    [id],
  );
  if (!r) return null;
  const images = queryAll<Row>(db, "SELECT * FROM place_images WHERE place_id = ? ORDER BY sort_order", [id]).map(
    (i): PlaceImage => ({
      src: String(i.src),
      title: String(i.title),
      author: String(i.author),
      license: String(i.license),
      licenseUrl: i.license_url ? String(i.license_url) : null,
      sourceUrl: String(i.source_url),
    }),
  );
  const hoursJson = parse<{ daily?: Hours; notes?: string }>(r.opening_hours);
  return {
    ...toCard({ ...r, short_description: r.short_description }),
    category: String(r.category),
    detail: String(r.detailed_description),
    lat: Number(r.latitude),
    lng: Number(r.longitude),
    hours: hoursJson?.daily ? { ...hoursJson.daily, notes: hoursJson.notes } : null,
    fee: parse<Fee>(r.entry_fee),
    difficulty: String(r.difficulty),
    highlights: parse<string[]>(r.highlights) ?? [],
    guideIntro: String(r.guide_intro),
    bestTime: String(r.best_time),
    images,
  };
}

export async function getRoutes(placeId: string): Promise<KioskRoute[]> {
  "use cache";
  cacheLife("days");
  const db = await getDb();
  return queryAll<Row>(
    db,
    "SELECT * FROM kiosk_routes WHERE place_id = ? ORDER BY travel_mode = 'driving'",
    [placeId],
  ).map((r) => ({
    mode: String(r.travel_mode) as TravelMode,
    distance: Number(r.distance_meters),
    duration: Number(r.duration_seconds),
    geometry: parse<[number, number][]>(r.geometry) ?? [],
    steps: parse<KioskRoute["steps"]>(r.steps) ?? [],
    provider: String(r.provider),
  }));
}

export async function getEvents(): Promise<AgendaEvent[]> {
  "use cache";
  cacheLife("days");
  const db = await getDb();
  return queryAll<Row>(db, "SELECT * FROM events WHERE is_active = 1").map((e) => ({
    id: String(e.id),
    title: String(e.title),
    timeRule: String(e.time_rule),
    days: String(e.days),
    icon: String(e.icon),
    placeId: e.place_id ? String(e.place_id) : null,
    description: String(e.description),
    startDate: e.start_date ? String(e.start_date) : null,
    endDate: e.end_date ? String(e.end_date) : null,
  }));
}
