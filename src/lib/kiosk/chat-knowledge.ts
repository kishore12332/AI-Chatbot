import "server-only";
import { cacheLife } from "next/cache";
import { getDb, queryAll } from "@/lib/db";
import { buildAgenda, fmtClock, siteNow } from "./agenda";
import { getEvents, getKiosk, getPlace, getPlaceIds, getRoutes } from "./data";
import type { PlaceDetail, RouteStep } from "./types";

/**
 * Everything the "Ask AI Guide" chat knows, loaded from data/mahabalipuram.db.
 * Updating the CSVs + `npm run db:seed` updates what the guide can answer.
 */

type Row = Record<string, string | number | null>;

export type GuidePlace = PlaceDetail & {
  walkSteps: RouteStep[]; // English; translated when answering
  driveMeters: number | null;
  driveSeconds: number | null;
};

export type GuideKnowledge = {
  places: GuidePlace[]; // nearest to the kiosk first
  articles: { id: string; title: string; topic: string; body: string; placeId: string | null }[];
  experiences: { id: string; name: string; category: string; short: string; detail: string; placeId: string | null }[];
  kiosk: { name: string; fullName: string; lat: number; lng: number };
};

export async function getGuideKnowledge(): Promise<GuideKnowledge> {
  "use cache";
  cacheLife("days");
  const [ids, kiosk] = await Promise.all([getPlaceIds(), getKiosk()]);
  const places = (
    await Promise.all(
      ids.map(async (id) => {
        const [p, routes] = await Promise.all([getPlace(id), getRoutes(id)]);
        if (!p) return null;
        const walk = routes.find((r) => r.mode === "walking");
        const drive = routes.find((r) => r.mode === "driving");
        return {
          ...p,
          walkSteps: (walk?.steps ?? []).slice(0, 10),
          driveMeters: drive?.distance ?? null,
          driveSeconds: drive?.duration ?? null,
        };
      }),
    )
  )
    .filter((p): p is GuidePlace => p != null)
    .sort((a, b) => (a.walkMeters ?? 1e9) - (b.walkMeters ?? 1e9));

  const db = await getDb();
  const articles = queryAll<Row>(db, "SELECT * FROM knowledge_articles WHERE is_active = 1").map((a) => ({
    id: String(a.id),
    title: String(a.title),
    topic: String(a.topic),
    body: String(a.body),
    placeId: a.place_id ? String(a.place_id) : null,
  }));
  const experiences = queryAll<Row>(db, "SELECT * FROM experiences WHERE is_active = 1").map((e) => ({
    id: String(e.id),
    name: String(e.name),
    category: String(e.category),
    short: String(e.short_description),
    detail: String(e.detailed_description),
    placeId: e.place_id ? String(e.place_id) : null,
  }));

  return { places, articles, experiences, kiosk: { name: kiosk.name, fullName: kiosk.fullName, lat: kiosk.lat, lng: kiosk.lng } };
}

/** Today's agenda + clock in India time (changes every minute, so never cached). */
export async function todayContext(now = new Date()) {
  const events = await getEvents();
  const { items, sun } = buildAgenda(events, now);
  const t = siteNow(now);
  return { items, sun, nowMin: t.minutes, nowLabel: fmtClock(t.minutes).replace(/^0/, "") };
}

export type Today = Awaited<ReturnType<typeof todayContext>>;
