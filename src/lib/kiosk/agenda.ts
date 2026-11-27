import type { AgendaEvent } from "./types";

/**
 * Builds TODAY's agenda automatically from the event rules in the database.
 *
 *  - "10:00"      → fixed clock time
 *  - "sunrise"    → today's real sunrise at Mahabalipuram, calculated with the
 *                   NOAA solar formula (no internet needed)
 *  - "sunset-75"  → 75 minutes before today's sunset
 *  - days         → "daily" or "sat,sun" — skipped on other weekdays
 *  - start/end    → only shown inside that date window (festivals)
 *
 * Everything is computed in India time (Asia/Kolkata, UTC+5:30) no matter
 * where the browser is.
 */

export const SITE = { lat: 12.6169, lng: 80.1993, tz: "Asia/Kolkata", utcOffsetMin: 330 };

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/** Minutes after local midnight for sunrise / sunset on the given local date. */
export function sunTimes(y: number, m: number, d: number, lat = SITE.lat, lng = SITE.lng, offsetMin = SITE.utcOffsetMin) {
  // Day of year
  const N = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 86400000);
  // Fractional year (radians), NOAA "General Solar Position Calculations"
  const g = ((2 * Math.PI) / 365) * (N - 1);
  const eqTime =
    229.18 *
    (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl =
    0.006918 -
    0.399912 * Math.cos(g) +
    0.070257 * Math.sin(g) -
    0.006758 * Math.cos(2 * g) +
    0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) +
    0.00148 * Math.sin(3 * g);
  // 90.833° = sun's upper limb at the horizon incl. atmospheric refraction
  const cosHa = Math.cos(rad(90.833)) / (Math.cos(rad(lat)) * Math.cos(decl)) - Math.tan(rad(lat)) * Math.tan(decl);
  const ha = deg(Math.acos(Math.min(1, Math.max(-1, cosHa))));
  const sunriseUtc = 720 - 4 * (lng + ha) - eqTime;
  const sunsetUtc = 720 - 4 * (lng - ha) - eqTime;
  return { sunrise: Math.round(sunriseUtc + offsetMin), sunset: Math.round(sunsetUtc + offsetMin) };
}

/** The current date/time as seen in India. */
export function siteNow(now = new Date()) {
  const local = new Date(now.getTime() + SITE.utcOffsetMin * 60000);
  return {
    y: local.getUTCFullYear(),
    m: local.getUTCMonth() + 1,
    d: local.getUTCDate(),
    weekday: ["sun", "mon", "tue", "wed", "thu", "fri", "sat"][local.getUTCDay()],
    minutes: local.getUTCHours() * 60 + local.getUTCMinutes(),
    iso: local.toISOString().slice(0, 10),
  };
}

export function resolveTime(rule: string, sun: { sunrise: number; sunset: number }): number | null {
  const m = rule.match(/^(?:(\d{2}):(\d{2})|(sunrise|sunset))([+-]\d+)?$/);
  if (!m) return null;
  const base = m[3] ? sun[m[3] as "sunrise" | "sunset"] : Number(m[1]) * 60 + Number(m[2]);
  return base + (m[4] ? Number(m[4]) : 0);
}

export type AgendaItem = AgendaEvent & {
  minutes: number;
  label: string; // "6:12 AM"
  status: "done" | "now" | "next" | "later";
  sunBased: boolean;
};

export const fmtClock = (min: number) => {
  const h24 = Math.floor(min / 60) % 24;
  const mm = String(min % 60).padStart(2, "0");
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, "0")}:${mm} ${h24 < 12 ? "AM" : "PM"}`;
};

/** An event is "now" for this many minutes after it starts. */
const NOW_WINDOW = 45;

export function buildAgenda(events: AgendaEvent[], now = new Date()): { items: AgendaItem[]; sun: { sunrise: number; sunset: number } } {
  const t = siteNow(now);
  const sun = sunTimes(t.y, t.m, t.d);
  const items = events
    .filter((e) => e.days === "daily" || e.days.split(",").map((s) => s.trim()).includes(t.weekday))
    .filter((e) => (!e.startDate || t.iso >= e.startDate) && (!e.endDate || t.iso <= e.endDate))
    .map((e) => ({ e, min: resolveTime(e.timeRule, sun) }))
    .filter((x): x is { e: AgendaEvent; min: number } => x.min != null)
    .sort((a, b) => a.min - b.min)
    .map(({ e, min }) => ({
      ...e,
      minutes: min,
      label: fmtClock(min),
      sunBased: /sun/.test(e.timeRule),
      status: (t.minutes >= min + NOW_WINDOW ? "done" : t.minutes >= min ? "now" : "later") as AgendaItem["status"],
    }));
  const firstUpcoming = items.find((i) => i.status === "later");
  if (firstUpcoming) firstUpcoming.status = "next";
  return { items, sun };
}

/** The 4 rows shown on the Home card: what's happening now + what's next. */
export function agendaPreview(items: AgendaItem[], count = 4) {
  const start = items.findIndex((i) => i.status !== "done");
  if (start === -1) return items.slice(-count); // day is over → show the evening
  const from = Math.max(0, Math.min(start, items.length - count));
  return items.slice(from, from + count);
}
