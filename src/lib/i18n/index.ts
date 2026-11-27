import { en, type Messages, type MsgKey } from "./locales/en";
import { bn } from "./locales/bn";
import { hi } from "./locales/hi";
import { ml } from "./locales/ml";
import { mr } from "./locales/mr";
import { ta } from "./locales/ta";
import { te } from "./locales/te";
import type { Content, Locale } from "./types";

/**
 * Languages for the kiosk. Everything is bundled in the app, so it works offline.
 *
 *   ui / chat text   → src/lib/i18n/locales/<lang>.ts  (`msg`)
 *   places, events…  → same file (`content`); English comes from the database
 *   typed / spoken questions in a language → `lexicon` (native words → English
 *   keywords the chatbot understands)
 */

export const LANGS = [
  { code: "en", native: "English", english: "English", bcp47: "en-IN" },
  { code: "ta", native: "தமிழ்", english: "Tamil", bcp47: "ta-IN" },
  { code: "te", native: "తెలుగు", english: "Telugu", bcp47: "te-IN" },
  { code: "hi", native: "हिन्दी", english: "Hindi", bcp47: "hi-IN" },
  { code: "ml", native: "മലയാളം", english: "Malayalam", bcp47: "ml-IN" },
  { code: "mr", native: "मराठी", english: "Marathi", bcp47: "mr-IN" },
  { code: "bn", native: "বাংলা", english: "Bengali", bcp47: "bn-IN" },
] as const;

export type Lang = (typeof LANGS)[number]["code"];
export const DEFAULT_LANG: Lang = "en";
export const LANG_STORAGE_KEY = "kiosk.lang";

export const isLang = (x: unknown): x is Lang => typeof x === "string" && LANGS.some((l) => l.code === x);
export const langMeta = (lang: Lang) => LANGS.find((l) => l.code === lang)!;

const LOCALES: Record<Lang, Locale> = {
  en: { msg: en, content: {}, lexicon: {} },
  ta,
  te,
  hi,
  ml,
  mr,
  bn,
};

export type { MsgKey };
export type Vars = Record<string, string | number>;

export const fill = (s: string, vars?: Vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s);

/** The raw message (string, or the list of wordings). Falls back to English. */
export function msg(lang: Lang, key: MsgKey): string | readonly string[] {
  return (LOCALES[lang]?.msg as Partial<Messages>)[key] ?? en[key];
}

/** Translate a key. For a list of wordings, `rnd` picks one (default: the first). */
export function t(lang: Lang, key: MsgKey, vars?: Vars, rnd?: () => number): string {
  const m = msg(lang, key);
  const s = typeof m === "string" ? m : m[rnd ? Math.floor(rnd() * m.length) : 0];
  return fill(s, vars);
}

/* ---------------- content (places, events, articles…) ---------------- */

const content = (lang: Lang): Content => LOCALES[lang]?.content ?? {};

type PlaceField = "name" | "short" | "intro" | "detail" | "bestTime";
export function placeText(lang: Lang, id: string, field: PlaceField, fallback: string): string {
  return content(lang).places?.[id]?.[field] || fallback;
}
export function placeHighlights(lang: Lang, id: string, fallback: string[]): string[] {
  const h = content(lang).places?.[id]?.highlights;
  return h?.length ? h : fallback;
}
export function eventText(lang: Lang, id: string, field: "title" | "description", fallback: string): string {
  return content(lang).events?.[id]?.[field] || fallback;
}
export function articleText(lang: Lang, id: string, field: "title" | "body", fallback: string): string {
  return content(lang).articles?.[id]?.[field] || fallback;
}
export function experienceText(lang: Lang, id: string, field: "name" | "detail", fallback: string): string {
  return content(lang).experiences?.[id]?.[field] || fallback;
}
export function kioskText(lang: Lang, field: "name" | "fullName", fallback: string): string {
  return content(lang).kiosk?.[field] || fallback;
}
/** "Arjuna's Penance / Descent of the Ganges" → "Arjuna's Penance" (in any language). */
export const shortName = (name: string) => name.split(" / ")[0];

/* ---------------- numbers & units ---------------- */

export const fmtDistance = (m: number, lang: Lang = "en") =>
  m < 1000 ? `${Math.round(m / 10) * 10} ${t(lang, "u_m")}` : `${(m / 1000).toFixed(1)} ${t(lang, "u_km")}`;

export const fmtDuration = (s: number, lang: Lang = "en") => {
  const min = Math.max(1, Math.round(s / 60));
  const M = t(lang, "u_min");
  const H = t(lang, "u_h");
  if (min < 60) return `${min} ${M}`;
  const h = Math.floor(min / 60);
  const r = min % 60;
  return r ? `${h} ${H} ${r} ${M}` : `${h} ${H}`;
};

export const difficultyLabel = (lang: Lang, d: string) => {
  const key = `diff_${d}` as MsgKey;
  return key in en ? t(lang, key) : d;
};

/* ---------------- route steps ---------------- */

/**
 * Route steps are stored as English sentences (built by scripts/fetch-assets.ts).
 * Re-phrase them in the chosen language. Street names stay as on the signs.
 */
export function localizeStep(text: string, lang: Lang, names: { kiosk: string; place: string }): string {
  if (lang === "en") return text;
  const T = (k: MsgKey, v?: Vars) => t(lang, k, v);
  const mod = (m: string) => T(`mod_${m}` as MsgKey);
  let m: RegExpMatchArray | null;
  if ((m = text.match(/^Start from the .+?, head (\w+)(?: on (.+))?$/))) {
    const dir = T(`dir_${m[1]}` as MsgKey);
    return m[2] ? T("st_start_on", { kiosk: names.kiosk, dir, road: m[2] }) : T("st_start", { kiosk: names.kiosk, dir });
  }
  if (/^Arrive at /.test(text)) return T("st_arrive", { place: names.place });
  if ((m = text.match(/^Continue straight(?: on (.+))?$/))) return m[1] ? T("st_straight_on", { road: m[1] }) : T("st_straight");
  if ((m = text.match(/^Continue on (.+)$/))) return T("st_continue_on", { road: m[1] });
  if ((m = text.match(/^Make a U-turn(?: (?:on|onto) (.+))?$/))) return m[1] ? T("st_uturn_on", { road: m[1] }) : T("st_uturn");
  if ((m = text.match(/^Turn (slight left|slight right|sharp left|sharp right|left|right)(?: onto (.+))?$/)))
    return m[2] ? T("st_turn_onto", { mod: mod(m[1]), road: m[2] }) : T("st_turn", { mod: mod(m[1]) });
  if ((m = text.match(/^Keep (left|right|straight) at the fork(?: on (.+))?$/)))
    return m[2] ? T("st_fork_on", { mod: mod(m[1]), road: m[2] }) : T("st_fork", { mod: mod(m[1]) });
  if ((m = text.match(/^Bear (left|right) onto (.+)$/))) return T("st_bear_onto", { mod: mod(m[1]), road: m[2] });
  if ((m = text.match(/^At the roundabout, take exit (\d+)(?: onto (.+))?$/)))
    return m[2] ? T("st_roundabout_onto", { n: m[1], road: m[2] }) : T("st_roundabout", { n: m[1] });
  if ((m = text.match(/^Merge(?: onto (.+))?$/))) return m[1] ? T("st_merge_onto", { road: m[1] }) : T("st_merge");
  return text;
}

/* ---------------- questions in other languages ---------------- */

/** Script ranges used to auto-match a question even if typed/spoken in another Indian script. */
const SCRIPT_LANGS: [RegExp, Lang[]][] = [
  [/[\u0B80-\u0BFF]/, ["ta"]],
  [/[\u0C00-\u0C7F]/, ["te"]],
  [/[\u0D00-\u0D7F]/, ["ml"]],
  [/[\u0980-\u09FF]/, ["bn"]],
  [/[\u0900-\u097F]/, ["hi", "mr"]],
];

/**
 * The chatbot reads English keywords. For a question typed or spoken in another
 * language, find the known native words (place names, "ticket", "how to go"…)
 * and turn them into English keywords, keeping numbers ("2 மணி நேரம்" → "2 hours").
 */
export function toEnglishQuery(question: string, lang: Lang): string {
  // Indian digits (३, ৩, ௩, ౩, ൩) → 0-9, and strip zero-width joiners so
  // variants like "യുനെസ്‌കോ" / "യുനെസ്കോ" and "లైట్‌హౌస్" / "లైట్హౌస్" match equally.
  const q = question
    .toLowerCase()
    .replace(/[\u200C\u200D]/g, "")
    .replace(/[०-९০-৯௦-௯౦-౯൦-൯]/g, (d) => String((d.codePointAt(0)! - 0x0966) % 0x80));

  // Build list of lexicons to check: active language first, plus any script actually present in the text
  const langsToCheck: Lang[] = [];
  if (lang !== "en") langsToCheck.push(lang);
  for (const [re, ls] of SCRIPT_LANGS) {
    if (re.test(q)) {
      for (const l of ls) if (!langsToCheck.includes(l)) langsToCheck.push(l);
    }
  }
  if (!langsToCheck.length) return question;

  // Merge entries from the relevant lexicons (selected language takes priority on exact key ties)
  const merged = new Map<string, string>();
  for (const l of langsToCheck) {
    const lex = LOCALES[l]?.lexicon;
    if (!lex) continue;
    for (const [word, english] of Object.entries(lex)) {
      const w = word.toLowerCase().replace(/[\u200C\u200D]/g, "");
      if (!merged.has(w)) merged.set(w, english);
    }
  }

  const used = new Array(q.length).fill(false);
  const hits: { at: number; en: string }[] = [];
  for (const [w, english] of [...merged.entries()].sort((a, b) => b[0].length - a[0].length)) {
    let from = 0;
    for (;;) {
      const i = q.indexOf(w, from);
      if (i === -1) break;
      from = i + w.length;
      if (used.slice(i, i + w.length).some(Boolean)) continue;
      for (let j = i; j < i + w.length; j++) used[j] = true;
      hits.push({ at: i, en: english });
    }
  }
  // numbers and any English words typed in between
  for (const m of q.matchAll(/[0-9]+(?:\.[0-9]+)?|[a-z][a-z']*/g)) if (!used[m.index!]) hits.push({ at: m.index!, en: m[0] });
  return hits
    .sort((a, b) => a.at - b.at)
    .map((h) => h.en)
    .join(" ");
}
