import {
  articleText,
  difficultyLabel,
  eventText,
  experienceText,
  fmtDistance,
  fmtDuration,
  kioskText,
  localizeStep,
  placeHighlights,
  placeText,
  shortName,
  t,
  type Lang,
  type MsgKey,
  type Vars,
} from "@/lib/i18n";
import { chip, type Chip } from "@/lib/i18n/suggest";
import type { AgendaItem } from "./agenda";
import { fmtClock } from "./agenda";
import type { GuideKnowledge, GuidePlace, Today } from "./chat-knowledge";
import { fmtHour } from "./format";
import { PLACE_TOPICS, understand, type Topic, type Understanding } from "./guide-nlu";
import type { FilterGroup } from "./types";

/**
 * "Answering" half of the guide chatbot — plain code, no AI model.
 * Picks what to answer from the Understanding, then fills friendly reply
 * templates with live data from the DB and the clock — in the visitor's
 * language (phrases: src/lib/i18n/locales/<lang>.ts, keys b_*).
 * Replies use light Markdown: **bold**, lists, [links](/place/…).
 */

export type BrainRequest = { question: string; pagePlaceId?: string; lastPlaceId?: string; lang?: Lang };
export type BrainReply = { reply: string; suggestions: Chip[]; placeId?: string; topic: string };

type Ctx = { k: GuideKnowledge; today: Today; u: Understanding; pagePlaceId?: string; rnd: () => number; lang: Lang };

/* ---------------- small helpers ---------------- */

/** Translated phrase; lists of wordings are picked at random. */
const T = (c: Ctx, key: MsgKey, vars?: Vars) => t(c.lang, key, vars, c.rnd);
const name = (c: Ctx, p: GuidePlace) => shortName(placeText(c.lang, p.id, "name", p.name));
const link = (c: Ctx, p: GuidePlace) => `[${name(c, p)}](/place/${p.id})`;
const kioskName = (c: Ctx) => kioskText(c.lang, "name", c.k.kiosk.name);
const dist = (c: Ctx, m: number) => fmtDistance(m, c.lang);
const dur = (c: Ctx, s: number) => fmtDuration(s, c.lang);
const evTitle = (c: Ctx, i: AgendaItem) => eventText(c.lang, i.id, "title", i.title);
const evDesc = (c: Ctx, i: AgendaItem) => eventText(c.lang, i.id, "description", i.description);
const clock = (min: number) => fmtClock(min).replace(/^0/, "");
const evTime = (i: AgendaItem) => i.label.replace(/^0/, "");
const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
const isAllDay = (p: GuidePlace) => !!p.hours && p.hours.open === "00:00" && p.hours.close === "23:59";

function meters(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000;
  const r = (d: number) => (d * Math.PI) / 180;
  const x = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
/** Rough walking minutes between two points (streets aren't straight → ×1.3, 75 m per minute). */
const walkMin = (m: number) => Math.max(1, Math.round((m * 1.3) / 75));

function openStatus(c: Ctx, p: GuidePlace): string | null {
  if (!p.hours) return null;
  if (isAllDay(p)) return T(c, "b_all_day");
  const now = c.today.nowMin;
  const open = toMin(p.hours.open);
  const close = toMin(p.hours.close);
  if (now < open) return T(c, "b_closed_before", { open: fmtHour(p.hours.open) });
  if (now >= close) return T(c, "b_closed_after", { open: fmtHour(p.hours.open), close: fmtHour(p.hours.close) });
  const left = close - now;
  return `${T(c, "b_open_now", { close: fmtHour(p.hours.close) })}${left <= 60 ? ` ${T(c, "b_hurry", { n: left })}` : ""}`;
}

function feeText(c: Ctx, p: GuidePlace) {
  const f = p.fee;
  if (!f) return T(c, "b_fee_none");
  if (f.indian_online_approx != null) return T(c, "b_fee_asi", { ind: f.indian_online_approx, for: f.foreign_online_approx ?? "" });
  if (f.status === "generally_free_public_area") return T(c, "b_fee_free");
  return (c.lang === "en" && f.notes) || T(c, "b_fee_check");
}

const sg = (c: Ctx, k: MsgKey, p?: GuidePlace): Chip => chip(c.lang, { k, place: p ? { id: p.id, name: p.name } : undefined });
const chips = (c: Ctx, keys: MsgKey[]) => keys.map((k) => sg(c, k));

function placeSuggestions(c: Ctx, p: GuidePlace, except: Topic) {
  const all: [Topic, MsgKey][] = [
    ["story", "sg_p_story"],
    ["directions", "sg_p_dir"],
    ["hours", "sg_p_hours"],
    ["tickets", "sg_p_ticket"],
    ["bestTime", "sg_p_best"],
    ["nearby", "sg_p_near"],
  ];
  return all
    .filter(([tp]) => tp !== except)
    .slice(0, 4)
    .map(([, k]) => sg(c, k, p));
}

const HOME: MsgKey[] = ["sg_today", "sg_hidden", "sg_plan2", "sg_pallavas", "sg_lunch"];

/* ---------------- answers about ONE place ---------------- */

const placeAnswers: Record<string, (c: Ctx, p: GuidePlace) => string> = {
  story(c, p) {
    const article = c.k.articles.find((a) => a.placeId === p.id);
    const body = article ? articleText(c.lang, article.id, "body", article.body) : placeText(c.lang, p.id, "detail", p.detail);
    const more = c.pagePlaceId === p.id ? "" : `\n\n${T(c, "b_see_more")}: ${link(c, p)}`;
    const highlights = placeHighlights(c.lang, p.id, p.highlights);
    return `${placeText(c.lang, p.id, "intro", p.guideIntro)}\n\n${body}\n\n${T(c, "b_dont_miss")}\n${highlights.map((h) => `- ${h}`).join("\n")}${more}`;
  },

  directions(c, p) {
    const lines: string[] = [];
    if (p.walkMeters != null && p.walkSeconds != null) {
      lines.push(T(c, "b_walk_line", { name: name(c, p), dist: dist(c, p.walkMeters), dur: dur(c, p.walkSeconds), kiosk: kioskName(c) }));
      if (p.walkSteps.length && !c.u.byCar) {
        const names = { kiosk: kioskName(c), place: name(c, p) };
        lines.push(p.walkSteps.map((s, i) => `${i + 1}. ${localizeStep(s.text, c.lang, names)}${s.distance ? ` (${dist(c, s.distance)})` : ""}`).join("\n"));
      }
    }
    const far = (p.walkMeters ?? 0) > 2500;
    if ((c.u.byCar || far) && p.driveMeters != null && p.driveSeconds != null)
      lines.push(`${T(c, "b_by_car", { dist: dist(c, p.driveMeters), dur: dur(c, p.driveSeconds) })}${far ? ` ${T(c, "b_long_walk")}` : ""}`);
    lines.push(`[${T(c, "b_open_map", { name: name(c, p) })}](/directions/${p.id})`);
    return lines.join("\n\n");
  },

  hours(c, p) {
    const status = openStatus(c, p);
    if (!status) return T(c, "b_no_hours", { name: name(c, p) });
    const range = isAllDay(p) ? "" : `\n\n${T(c, "b_hours_range", { open: fmtHour(p.hours!.open), close: fmtHour(p.hours!.close) })}`;
    return `${c.rnd() < 0.5 ? `${T(c, "b_now_is", { time: c.today.nowLabel })} ` : ""}${status}${range}`;
  },

  tickets(c, p) {
    return `${T(c, "b_entry_for", { name: name(c, p), fee: feeText(c, p) })}\n\n${T(c, "b_fees_change")}`;
  },

  bestTime(c, p) {
    const ev = c.today.items.find((i) => i.placeId === p.id && i.status !== "done");
    const best = T(c, "b_best", { name: name(c, p), best: placeText(c.lang, p.id, "bestTime", p.bestTime) });
    return `${best}${ev ? `\n\n${T(c, "b_today_there", { title: evTitle(c, ev), time: evTime(ev) })}` : ""}`;
  },

  duration(c, p) {
    const base =
      p.walkSeconds != null
        ? T(c, "b_duration_walk", { n: p.visitMin, name: name(c, p), dur: dur(c, p.walkSeconds) })
        : T(c, "b_duration", { n: p.visitMin, name: name(c, p) });
    return `${base} ${p.difficulty === "Easy" ? T(c, "b_easy_visit") : T(c, "b_diff_visit", { d: difficultyLabel(c.lang, p.difficulty) })}`;
  },

  nearby(c, p) {
    const near = c.k.places
      .filter((x) => x.id !== p.id)
      .map((x) => ({ x, m: meters(p, x) }))
      .sort((a, b) => a.m - b.m)
      .slice(0, 3);
    return `${T(c, "b_near_head", { name: name(c, p) })}\n${near.map(({ x, m }) => `- ${T(c, "b_near_item", { place: link(c, x), n: walkMin(m) })}`).join("\n")}\n\n${T(c, "b_near_tail")}`;
  },
};

/* ---------------- general answers ---------------- */

function eventLine(c: Ctx, i: AgendaItem) {
  const title = i.placeId ? `[${evTitle(c, i)}](/place/${i.placeId})` : evTitle(c, i);
  return `- **${evTime(i)}** — ${title}${i.status === "now" ? ` ${T(c, "b_now_tag")}` : i.status === "next" ? ` ${T(c, "b_next_tag")}` : ""}`;
}

function events(c: Ctx) {
  const { items, nowLabel, sun } = c.today;
  const upcoming = items.filter((i) => i.status !== "done");
  const takeMe = (i: AgendaItem) => (i.placeId ? `\n\n[${T(c, "b_take_me")}](/directions/${i.placeId})` : "");
  if (c.u.wantsNow && !c.u.wantsNext) {
    const now = items.filter((i) => i.status === "now");
    if (now.length) return `${T(c, "b_right_now", { now: nowLabel, title: evTitle(c, now[0]), desc: evDesc(c, now[0]) })}${takeMe(now[0])}`;
    const next = upcoming[0];
    return next
      ? T(c, "b_nothing_now", { time: evTime(next), title: evTitle(c, next), desc: evDesc(c, next) })
      : T(c, "b_events_over", { time: clock(sun.sunrise) });
  }
  if (c.u.wantsNext) {
    const next = items.find((i) => i.status === "next");
    if (next) return `${T(c, "b_next_up", { time: evTime(next), title: evTitle(c, next), desc: evDesc(c, next) })}${takeMe(next)}`;
  }
  if (!upcoming.length) return T(c, "b_all_done", { now: nowLabel, time: clock(sun.sunrise) });
  return `${T(c, "b_agenda_head", { now: nowLabel })}\n${upcoming
    .slice(0, 6)
    .map((i) => eventLine(c, i))
    .join("\n")}\n\n${T(c, "b_tap_event")}`;
}

function sunAnswer(c: Ctx) {
  const { sun } = c.today;
  const beach = c.k.places.find((p) => p.id === "place_mahabalipuram_beach");
  const golden = c.today.items.find((i) => i.id === "evt_golden_hour");
  return `${T(c, "b_sun", { rise: clock(sun.sunrise), set: clock(sun.sunset) })}${beach ? `\n\n${T(c, "b_sun_place", { place: link(c, beach) })}` : ""}${
    golden && golden.status !== "done" ? `\n\n${T(c, "b_golden", { time: evTime(golden) })}` : ""
  }`;
}

const FAMOUS = new Set(["place_shore_temple", "place_pancha_rathas", "place_arjunas_penance", "place_krishna_butter_ball", "place_mahabalipuram_beach"]);

function spots(c: Ctx, group: FilterGroup | null, hidden: boolean) {
  let list = c.k.places;
  if (group) list = list.filter((p) => p.group === group);
  else if (hidden) list = list.filter((p) => !FAMOUS.has(p.id));
  const shown = list.slice(0, 6);
  const head = group
    ? T(c, "b_spots_group", { group: t(c.lang, `f_${group}`) })
    : hidden
      ? T(c, "b_spots_hidden")
      : T(c, "b_spots_near", { kiosk: kioskName(c) });
  const line = (p: GuidePlace) =>
    `- ${link(c, p)} — ${p.walkSeconds != null ? T(c, "b_walk_dur", { dur: dur(c, p.walkSeconds) }) : ""} · ${placeText(c.lang, p.id, "short", p.short)}`;
  return `${head}\n${shown.map(line).join("\n")}\n\n${T(c, "b_see_all")}`;
}

function plan(c: Ctx) {
  const budget = Math.min(Math.max(c.u.minutes ?? 120, 30), 600);
  const { nowMin } = c.today;
  const remaining = [...c.k.places];
  const route: { p: GuidePlace; walk: number }[] = [];
  let pos: { lat: number; lng: number } = c.k.kiosk;
  let used = 0;
  let skippedClosed = false;
  for (;;) {
    const options = remaining
      .map((p) => ({ p, walk: route.length === 0 && p.walkSeconds != null ? Math.round(p.walkSeconds / 60) : walkMin(meters(pos, p)) }))
      .filter(({ p, walk }) => {
        if (used + walk + p.visitMin > budget) return false;
        if (!p.hours || isAllDay(p)) return true;
        const arrive = nowMin + used + walk;
        const fits = arrive >= toMin(p.hours.open) && arrive + p.visitMin <= toMin(p.hours.close);
        if (!fits) skippedClosed = true;
        return fits;
      })
      .sort((a, b) => a.walk - b.walk);
    if (!options.length) break;
    const next = options[0];
    route.push(next);
    used += next.walk + next.p.visitMin;
    pos = next.p;
    remaining.splice(remaining.indexOf(next.p), 1);
  }
  if (!route.length) return T(c, "b_plan_short", { place: link(c, c.k.places[0]) });
  const intro = c.u.minutes ? T(c, "b_plan_intro", { dur: dur(c, budget * 60) }) : T(c, "b_plan_default");
  const steps = route.map(({ p, walk }, i) => `${i + 1}. ${T(c, "b_plan_step", { place: link(c, p), walk, visit: p.visitMin })}`).join("\n");
  const walkTotal = route.reduce((s, r) => s + r.walk, 0);
  const late = skippedClosed && budget - used > 30 ? `\n\n${T(c, "b_plan_late")}` : "";
  return `${intro}\n${steps}\n\n${T(c, "b_plan_total", { dur: dur(c, used * 60), walk: walkTotal })}${late}\n\n${T(c, "b_plan_tap")}`;
}

function history(c: Ctx) {
  const general = c.k.articles.filter((a) => !a.placeId);
  const wantsUnesco = c.u.tokens.some((x) => x.startsWith("unesco") || x === "heritage");
  const a = (wantsUnesco ? general.find((x) => /unesco/i.test(x.topic)) : general.find((x) => /pallava/i.test(x.topic))) ?? general[0];
  if (!a) return T(c, "b_history_none");
  return `${T(c, "b_history_intro")}\n\n**${articleText(c.lang, a.id, "title", a.title)}**\n\n${articleText(c.lang, a.id, "body", a.body)}`;
}

function experienceAnswer(c: Ctx, category: string, intro: string, eventId?: string) {
  const ex = c.k.experiences.filter((e) => e.category === category);
  const ev = eventId ? c.today.items.find((i) => i.id === eventId) : undefined;
  const list = ex.map((e) => `**${experienceText(c.lang, e.id, "name", e.name)}** — ${experienceText(c.lang, e.id, "detail", e.detail)}`).join("\n\n");
  return `${intro}\n\n${list}${ev ? `\n\n${T(c, "b_today_ev", { title: evTitle(c, ev), time: evTime(ev) })}` : ""}`;
}

function photo(c: Ctx) {
  const photoExp = c.k.experiences.find((e) => e.id === "exp_coastal_photography");
  const best = ["place_shore_temple", "place_pancha_rathas", "place_krishna_butter_ball", "place_lighthouse"]
    .map((id) => c.k.places.find((p) => p.id === id))
    .filter((p): p is GuidePlace => !!p);
  const detail = photoExp ? experienceText(c.lang, photoExp.id, "detail", photoExp.detail) : "";
  return `${T(c, "b_photo_intro")} ${detail}\n\n${T(c, "b_photo_spots")}\n${best.map((p) => `- ${link(c, p)} — ${placeText(c.lang, p.id, "bestTime", p.bestTime)}`).join("\n")}`;
}

function greet(c: Ctx) {
  const h = c.today.nowMin / 60;
  const g: MsgKey = h < 12 ? "b_good_morning" : h < 17 ? "b_good_afternoon" : "b_good_evening";
  const opener = T(c, ([g, "b_vanakkam", "b_hello"] as MsgKey[])[Math.floor(c.rnd() * 3)]);
  return `${opener} ${T(c, "b_greet_body")}`;
}

function outside(c: Ctx) {
  const tk = c.u.tokens;
  const what: MsgKey = tk.some((x) => ["hotel", "stay", "room", "accommodation", "lodge", "resort"].includes(x))
    ? "b_out_stay"
    : tk.some((x) => ["bus", "train", "taxi", "cab", "uber", "ola", "airport", "chennai", "pondicherry", "parking", "petrol"].includes(x))
      ? "b_out_transport"
      : tk.some((x) => ["weather", "rain", "temperature"].includes(x))
        ? "b_out_weather"
        : tk.some((x) => ["hospital", "doctor", "medical", "pharmacy", "police", "emergency"].includes(x))
          ? "b_out_emergency"
          : tk.some((x) => ["toilet", "restroom", "washroom"].includes(x))
            ? "b_out_restroom"
            : "b_out_that";
  return T(c, "b_outside", { what: T(c, what), kiosk: kioskName(c) });
}

/* ---------------- the brain ---------------- */

const GENERAL: Topic[] = ["events", "sun", "spots", "plan", "history", "food", "shopping", "artisans", "photo", "help", "whereAmI", "outside", "thanks", "bye", "greet", "ack"];

function top(u: Understanding, topics: Topic[]): [Topic, number] | null {
  let best: [Topic, number] | null = null;
  for (const tp of topics) {
    const s = u.scores[tp] ?? 0;
    if (s > 0 && (!best || s > best[1])) best = [tp, s];
  }
  return best;
}

export function answer(k: GuideKnowledge, today: Today, req: BrainRequest, rnd: () => number = Math.random): BrainReply {
  const lang = req.lang ?? "en";
  const u = understand(req.question, k.places);
  const c: Ctx = { k, today, u, pagePlaceId: req.pagePlaceId, rnd, lang };
  const byId = (id?: string) => (id ? k.places.find((p) => p.id === id) : undefined);
  const named = byId(u.placeIds[0]);
  const contextPlace = byId(req.lastPlaceId) ?? byId(req.pagePlaceId);
  const placeHits = PLACE_TOPICS.filter((tp) => (u.scores[tp] ?? 0) >= 1.5).sort((a, b) => (u.scores[b] ?? 0) - (u.scores[a] ?? 0));
  const general = top(u, GENERAL);
  const generalScore = general?.[1] ?? 0;
  const greeting = (u.scores.greet ?? 0) > 0;
  const prefix = (s: string) => (greeting ? `${T(c, "b_prefix")} ${s}` : s);

  const placeReply = (p: GuidePlace, topics: Topic[]): BrainReply => {
    // If the user asked a specific place question (like "tell me the timings" or "tell me nearby places"),
    // don't append the full multi-paragraph story just because they said "tell me" (score 1.5).
    const filtered = topics.length > 1 ? topics.filter((tp) => tp !== "story" || (u.scores.story ?? 0) >= 2.5) : topics;
    const picked = filtered.length ? filtered : topics;
    const parts = picked.slice(0, 3).map((tp) => placeAnswers[tp](c, p));
    return { reply: prefix(parts.join("\n\n")), suggestions: placeSuggestions(c, p, picked[0]), placeId: p.id, topic: picked.join("+") };
  };
  const generalReply = (tp: Topic): BrainReply => {
    const r = (reply: string, suggestions: Chip[] = chips(c, HOME)) => ({ reply, suggestions, topic: tp, placeId: req.lastPlaceId });
    switch (tp) {
      case "events":
        return r(prefix(events(c)), chips(c, ["sg_plan2", "sg_sunset", "sg_hidden", "sg_lunch"]));
      case "sun":
        return r(prefix(sunAnswer(c)), chips(c, ["sg_today", "sg_photo", "sg_beach"]));
      case "spots":
        return r(
          prefix(spots(c, u.category, u.tokens.some((x) => x.startsWith("hidden") || x.startsWith("secret") || x.startsWith("crowd")))),
          chips(c, ["sg_caves", "sg_plan2", "sg_today"]),
        );
      case "plan":
        return r(prefix(plan(c)), chips(c, ["sg_plan4", "sg_plan1", "sg_today"]));
      case "history": {
        const shore = byId("place_shore_temple");
        const arjuna = byId("place_arjunas_penance");
        return r(prefix(history(c)), [
          ...chips(c, ["sg_unesco", "sg_pallavas"]),
          ...(shore ? [sg(c, "sg_p_story", shore)] : []),
          ...(arjuna ? [sg(c, "sg_p_story", arjuna)] : []),
        ]);
      }
      case "food":
        return r(prefix(experienceAnswer(c, "Food", T(c, "b_food_intro"), "evt_lunch")), chips(c, HOME.filter((x) => x !== "sg_lunch")));
      case "shopping":
        return r(prefix(experienceAnswer(c, "Shopping", T(c, "b_shop_intro"))), chips(c, ["sg_carvers", "sg_lunch", "sg_today"]));
      case "artisans":
        return r(prefix(experienceAnswer(c, "Artisans", T(c, "b_art_intro"), "evt_carvers")), chips(c, ["sg_souvenirs", "sg_pallavas", "sg_today"]));
      case "photo": {
        const rathas = byId("place_pancha_rathas");
        return r(prefix(photo(c)), [sg(c, "sg_sunset"), ...(rathas ? [sg(c, "sg_p_story", rathas)] : []), sg(c, "sg_plan2")]);
      }
      case "help":
        return r(T(c, "b_help"));
      case "whereAmI": {
        const shore = byId("place_shore_temple");
        return r(T(c, "b_where_am_i", { kiosk: kioskName(c), full: kioskText(lang, "fullName", k.kiosk.fullName) }), [
          sg(c, "sg_hidden"),
          ...(shore ? [sg(c, "sg_p_dir", shore)] : []),
          sg(c, "sg_plan2"),
        ]);
      }
      case "outside":
        return r(outside(c));
      case "thanks":
        return r(T(c, "b_thanks"));
      case "bye":
        return r(T(c, "b_bye"));
      case "ack":
        return r(T(c, "b_ack"), contextPlace ? placeSuggestions(c, contextPlace, "story") : chips(c, HOME));
      default:
        return r(prefix(greet(c)));
    }
  };

  // 1. Clearly out of scope ("hotel", "bus", "weather")
  if ((u.scores.outside ?? 0) >= 3 && (u.scores.outside ?? 0) >= Math.max(...PLACE_TOPICS.map((tp) => u.scores[tp] ?? 0)) && !named) return generalReply("outside");

  // 2. "Krishna" → which one?
  if (u.ambiguous) {
    const opts = u.ambiguous.map((id) => byId(id)).filter((p): p is GuidePlace => !!p);
    return {
      reply: T(c, "b_did_you_mean", { options: opts.map((p) => `**${name(c, p)}**`).join(T(c, "b_or")) }),
      suggestions: opts.map((p) => sg(c, "sg_p_story", p)),
      topic: "clarify",
      placeId: req.lastPlaceId,
    };
  }

  // 3. A place was named
  if (named) {
    if ((u.scores.plan ?? 0) >= 2.5) return generalReply("plan");
    if (placeHits.length) return placeReply(named, placeHits);
    if ((u.scores.photo ?? 0) > 0) return placeReply(named, ["bestTime"]);
    return placeReply(named, ["story"]);
  }

  // 4. A question about a place, without naming it ("is it open?", "how do I get there?")
  if (placeHits.length && (u.scores[placeHits[0]] ?? 0) >= generalScore) {
    const tp = placeHits[0];
    // If the user explicitly asked about Mahabalipuram as a whole (e.g. "nearest places across Mahabalipuram"),
    // answer about the town rather than locking onto a previously discussed place.
    if (u.mentionsTown && (tp === "nearby" || tp === "story")) {
      return generalReply(tp === "nearby" ? "spots" : general?.[0] ?? "spots");
    }
    if (contextPlace) return placeReply(contextPlace, placeHits);
    if (tp === "nearby") return generalReply("spots");
    const nearest = k.places.slice(0, 4);
    if (tp === "hours" || tp === "tickets") {
      const asi = k.places.find((p) => p.fee?.indian_online_approx != null) ?? k.places[0];
      const text =
        tp === "hours"
          ? T(c, "b_gen_hours", { range: asi.hours ? `${fmtHour(asi.hours.open)} – ${fmtHour(asi.hours.close)}` : "6 AM – 6 PM" })
          : T(c, "b_gen_tickets", { fee: feeText(c, asi) });
      return { reply: prefix(text), suggestions: nearest.map((p) => sg(c, tp === "hours" ? "sg_p_hours" : "sg_p_ticket", p)).slice(0, 3), topic: tp };
    }
    if (tp === "story") return generalReply(general?.[0] ?? "help");
    return {
      reply: prefix(T(c, tp === "directions" ? "b_which_dir" : "b_which_know")),
      suggestions: nearest.map((p) => sg(c, tp === "directions" ? "sg_p_dir" : tp === "bestTime" ? "sg_p_best" : "sg_p_long", p)),
      topic: tp,
    };
  }

  // 5. General topic
  if (u.category && (!general || general[0] === "spots" || general[1] < 2)) return generalReply("spots");
  if (general) return generalReply(general[0]);
  if (u.mentionsTown) return generalReply("spots");

  // 6. Didn't understand
  return {
    reply: T(c, "b_fallback"),
    suggestions: contextPlace ? [...placeSuggestions(c, contextPlace, "story").slice(0, 3), sg(c, "sg_today")] : chips(c, HOME),
    topic: "fallback",
    placeId: req.lastPlaceId,
  };
}
