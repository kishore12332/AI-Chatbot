import type { FilterGroup } from "./types";

/**
 * "Understanding" half of the guide chatbot — plain code, no AI model.
 *
 *   question ─► normalize ─► find place names (with nicknames + typo tolerance)
 *            ─► score topics (keyword phrases, longest phrase wins)
 *            ─► extract extras (time available, category, by car?)
 *
 * To teach the guide new words, add them to PLACE_ALIASES or TOPICS below.
 */

export type Topic =
  // about one place
  | "story"
  | "directions"
  | "hours"
  | "tickets"
  | "bestTime"
  | "duration"
  | "nearby"
  // general
  | "events"
  | "sun"
  | "spots"
  | "plan"
  | "history"
  | "food"
  | "shopping"
  | "artisans"
  | "photo"
  | "help"
  | "whereAmI"
  | "outside"
  | "greet"
  | "thanks"
  | "bye"
  | "ack";

export const PLACE_TOPICS: Topic[] = ["story", "directions", "hours", "tickets", "bestTime", "duration", "nearby"];

/** Nicknames / spellings visitors use. The official name is always included automatically. */
export const PLACE_ALIASES: Record<string, string[]> = {
  place_shore_temple: ["shore temple", "shore", "seashore temple", "sea shore temple", "beach temple"],
  place_pancha_rathas: ["pancha rathas", "pancha ratha", "panch rath", "pancha radha", "five rathas", "five ratha", "five chariots", "pandava rathas", "rathas"],
  place_arjunas_penance: ["arjunas penance", "arjuna penance", "arjuna", "arjun", "penance", "descent of the ganges", "descent of ganga", "ganges", "ganga", "bas relief", "great relief"],
  place_krishna_butter_ball: ["krishnas butter ball", "krishna butter ball", "butter ball", "butterball", "balancing rock", "balancing stone", "rolling rock", "vaanirai kal"],
  place_mahishasuramardini_cave: ["mahishasuramardini", "mahishasuramardhini", "mahishasura", "durga cave", "durga"],
  place_mahabalipuram_beach: ["mahabalipuram beach", "beach", "sea", "bay of bengal", "swim", "swimming"],
  place_varaha_cave: ["varaha cave", "varaha", "varaga", "boar cave"],
  place_ganesha_ratha: ["ganesha ratha", "ganesh ratha", "ganesha", "ganesh", "ganapati"],
  place_trimurti_cave: ["trimurti cave", "trimurti", "trimurthi", "trinity cave"],
  place_lighthouse: ["lighthouse", "light house", "lighthouse area"],
  place_tiger_cave: ["tiger cave", "tiger", "saluvankuppam", "yali"],
  place_olakkannesvara_temple: ["olakkannesvara", "olakkanatha", "olakkaneswara", "olakkannesvara temple", "old lighthouse"],
  place_krishna_mandapam: ["krishna mandapam", "mandapam", "govardhana", "govardhan", "krishna cave"],
};

/** Words that could mean more than one place → the guide asks "Did you mean…?" */
export const AMBIGUOUS: Record<string, string[]> = {
  krishna: ["place_krishna_butter_ball", "place_krishna_mandapam"],
  ratha: ["place_pancha_rathas", "place_ganesha_ratha"],
};

/** Topic keywords: phrase → weight. Longer phrases are matched first and "use up" their words. */
const TOPICS: Record<Topic, Record<string, number>> = {
  story: { "tell me": 1.5, about: 1, story: 2, "what is": 1.5, whats: 1, explain: 2, describe: 2, famous: 1.5, special: 1.5, why: 1, meaning: 1.5, info: 1.5, information: 1.5, details: 1.5, history: 1, highlights: 2, "what to see there": 2.5, "know more": 2, more: 0.5, interesting: 1 },
  directions: { "how to go": 2.5, "how do i go": 2.5, "how do i get": 2.5, "how to get": 2.5, "how to reach": 2.5, "how can i reach": 2.5, reach: 2, route: 2, direction: 2.5, way: 1.5, "walk to": 2.5, walking: 1.5, walk: 1.5, navigate: 2.5, navigation: 2.5, "where is": 2.5, located: 2, location: 2, "how far": 2.5, far: 1.5, distance: 2.5, map: 2, "take me": 2.5, "get there": 2.5, "go there": 2.5, guide: 0.5 },
  hours: { timing: 2.5, timings: 2.5, open: 2, opening: 2.5, close: 1.5, closing: 2.5, closed: 2, hours: 1.5, "what time": 2, "open now": 3, "is it open": 3 },
  tickets: { ticket: 2.5, fee: 2.5, entry: 2, "entrance fee": 3, cost: 2, price: 2.5, charge: 2, free: 1.5, pay: 2, "how much": 1, rupees: 2, money: 1 },
  bestTime: { "best time": 3, "when to visit": 3, "when to go": 3, "when should": 2.5, "good time": 2.5, crowd: 2.5, crowded: 2.5, rush: 2, "less crowded": 2.5, "morning or evening": 2.5 },
  duration: { "how long": 2.5, "time needed": 2.5, "how much time": 3, spend: 2, "time required": 2.5, "time to see": 2.5 },
  nearby: { nearby: 2.5, "near by": 2.5, near: 2, "near me": 2.5, "close by": 2.5, "close to": 2.5, around: 1.5, "around here": 2.5, "next to": 2.5, closest: 2.5, nearest: 2.5, "what else": 2 },
  events: { event: 2.5, today: 1.5, happening: 2.5, agenda: 2.5, schedule: 2, programme: 2.5, program: 2.5, show: 1, festival: 2.5, "whats on": 2.5, "going on": 2.5, now: 0.5, next: 0.5, tonight: 2, evening: 0.5 },
  sun: { sunrise: 3, sunset: 3, "sun rise": 3, "sun set": 3, "golden hour": 3, dawn: 2.5, dusk: 2.5 },
  spots: { hidden: 2.5, spot: 2, attraction: 2.5, sights: 2.5, sightseeing: 2.5, "what to see": 2.5, "must see": 2.5, "must visit": 2.5, recommend: 2, suggest: 1.5, explore: 2, places: 1.5, place: 1, visit: 1, "best places": 2.5, "famous places": 2.5, "popular places": 2.5, "nearby places": 2.5, "nearest places": 2.5, "closest places": 2.5, "all places": 2.5, top: 1, tourist: 1, "where to go": 2.5, "things to do": 2.5, "what to do": 2.5, monuments: 2, "show me": 1 },
  plan: { plan: 3, itinerary: 3, trip: 1, "i have": 2, "one day": 2, "half day": 2, "full day": 2, tour: 1, cover: 1.5, "in order": 1.5, "visit order": 2.5 },
  history: { history: 2, historical: 2, pallava: 3, pallavas: 3, dynasty: 3, king: 2, kings: 2, unesco: 3, heritage: 2, ancient: 1.5, "who built": 3, "built by": 2.5, century: 1.5, mamalla: 2.5, narasimhavarman: 3, "world heritage": 3 },
  food: { food: 2.5, eat: 2.5, eating: 2.5, lunch: 2.5, dinner: 2.5, breakfast: 2.5, hungry: 2.5, restaurant: 2.5, seafood: 2.5, meal: 2, thali: 2.5, dosa: 2.5, snack: 2, coffee: 2, tea: 1.5, veg: 1.5, vegetarian: 2.5 },
  shopping: { shop: 2.5, shopping: 2.5, souvenir: 2.5, buy: 2, gift: 2, market: 2 },
  artisans: { sculptor: 2.5, sculpting: 2.5, sculpture: 2, carver: 2.5, carvers: 2.5, "stone carving": 3, craft: 2, artisan: 2.5, "stone art": 2.5, workshop: 2 },
  photo: { photo: 2.5, photography: 2.5, picture: 2, pics: 2, selfie: 2.5, camera: 2, instagram: 2.5 },
  help: { help: 2, "what can you do": 3, "who are you": 3, "your name": 3, "what are you": 3, "how does this work": 3, "how to use": 3, "what can i ask": 3 },
  whereAmI: { "where am i": 3, "visitor center": 2, "visitor centre": 2, kiosk: 2, "information desk": 2, "my location": 2.5 },
  outside: { hotel: 3, stay: 2, room: 2, accommodation: 3, lodge: 3, resort: 3, bus: 3, train: 3, taxi: 3, cab: 3, uber: 3, ola: 3, parking: 3, weather: 3, rain: 3, temperature: 2.5, atm: 3, bank: 2.5, hospital: 3, doctor: 3, medical: 3, pharmacy: 3, police: 3, emergency: 3, wifi: 3, toilet: 3, restroom: 3, washroom: 3, chennai: 2, pondicherry: 2.5, airport: 3, petrol: 3 },
  greet: { hi: 1, hii: 1, hello: 1, helo: 1, hey: 1, vanakkam: 1, namaste: 1, "good morning": 1, "good afternoon": 1, "good evening": 1 },
  thanks: { thanks: 2, "thank you": 2, "thank u": 2, thx: 2, nandri: 2, dhanyavad: 2, great: 0.5, awesome: 0.5, super: 0.5 },
  bye: { bye: 2, goodbye: 2, "see you": 2, tata: 2 },
  ack: { ok: 1, okay: 1, yes: 1, yeah: 1, sure: 1, cool: 1, fine: 1, hmm: 1, no: 0.5, nope: 0.5 },
};

const CATEGORY_WORDS: [string, FilterGroup][] = [
  ["temple", "temples"],
  ["temples", "temples"],
  ["cave", "caves"],
  ["caves", "caves"],
  ["cave temples", "caves"],
  ["rock art", "rock_art"],
  ["carvings", "rock_art"],
  ["relief", "rock_art"],
  ["view", "views"],
  ["views", "views"],
  ["viewpoint", "views"],
  ["view point", "views"],
];

/* ---------------- text helpers ---------------- */

export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

function lev(a: string, b: string) {
  const dp = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

/** Word equality that forgives plurals ("timings") and small typos ("tiket", "templ"). */
function wordMatch(t: string, k: string, fuzzyFrom: number) {
  if (t === k) return true;
  if (k.length >= 4 && t.startsWith(k) && t.length - k.length <= 3) return true;
  if (k.length < fuzzyFrom) return false;
  const tol = k.length >= 10 ? 2 : 1;
  return Math.abs(t.length - k.length) <= tol && lev(t, k) <= tol;
}

function findPhrase(tokens: string[], used: boolean[], phrase: string[], fuzzyFrom: number): number[] | null {
  outer: for (let i = 0; i + phrase.length <= tokens.length; i++) {
    for (let j = 0; j < phrase.length; j++) if (used[i + j] || !wordMatch(tokens[i + j], phrase[j], fuzzyFrom)) continue outer;
    return phrase.map((_, j) => i + j);
  }
  return null;
}

const byLength = <T extends { words: string[] }>(a: T, b: T) => b.words.length - a.words.length || b.words.join(" ").length - a.words.join(" ").length;

/* ---------------- main ---------------- */

export type Understanding = {
  tokens: string[];
  placeIds: string[]; // named places, in order of confidence
  ambiguous: string[] | null; // candidates when only an ambiguous word was used
  scores: Partial<Record<Topic, number>>;
  minutes: number | null; // "I have 3 hours"
  category: FilterGroup | null;
  byCar: boolean;
  wantsNow: boolean;
  wantsNext: boolean;
  mentionsTown: boolean;
};

const NUMBER_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, an: 1, a: 1 };

function extractMinutes(raw: string): number | null {
  const s = raw.toLowerCase();
  if (/\b(half|1\/2)\s*(a\s*)?day\b/.test(s)) return 240;
  if (/\b(full|whole|one|1|entire)\s*day\b/.test(s)) return 480;
  const h = s.match(/(\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|an|a)\s*(?:and a half\s*)?(?:hours?|hrs?|hr|h)\b/);
  if (h) {
    const n = NUMBER_WORDS[h[1]] ?? Number(h[1]);
    return Math.round((n + (/and a half/.test(h[0]) ? 0.5 : 0)) * 60);
  }
  const m = s.match(/(\d+)\s*(?:minutes?|mins?)\b/);
  return m ? Number(m[1]) : null;
}

export function understand(question: string, placeNames: { id: string; name: string }[]): Understanding {
  const tokens = normalize(question).split(" ").filter(Boolean);
  const used = tokens.map(() => false);

  // 1. Places (strict typo tolerance so "ratha" ≠ "rathas")
  const placeEntries = [
    ...placeNames.flatMap((p) => [p.name, ...p.name.split(" / "), ...(PLACE_ALIASES[p.id] ?? [])].map((a) => ({ words: normalize(a).split(" "), ids: [p.id] }))),
    ...Object.entries(AMBIGUOUS).map(([w, ids]) => ({ words: [w], ids })),
  ].sort(byLength);
  const placeIds: string[] = [];
  let ambiguous: string[] | null = null;
  for (const e of placeEntries) {
    const hit = findPhrase(tokens, used, e.words, 7);
    if (!hit) continue;
    hit.forEach((i) => (used[i] = true));
    if (e.ids.length === 1) {
      if (!placeIds.includes(e.ids[0])) placeIds.push(e.ids[0]);
    } else if (!ambiguous) ambiguous = e.ids;
  }
  // 2. Category words (only from words not used by a place name)
  let category: FilterGroup | null = null;
  for (const [w, g] of CATEGORY_WORDS.map(([w, g]) => ({ words: normalize(w).split(" "), g })).sort(byLength).map((x) => [x.words, x.g] as const)) {
    if (findPhrase(tokens, used, w, 99)) {
      category = g;
      break;
    }
  }

  // 3. Topics — longest phrases first, each word counts once
  const phrases = (Object.entries(TOPICS) as [Topic, Record<string, number>][])
    .flatMap(([topic, words]) => Object.entries(words).map(([p, w]) => ({ topic, words: p.split(" "), weight: w })))
    .sort(byLength);
  const scores: Partial<Record<Topic, number>> = {};
  for (const p of phrases) {
    const hit = findPhrase(tokens, used, p.words, 6);
    if (!hit) continue;
    hit.forEach((i) => (used[i] = true));
    scores[p.topic] = (scores[p.topic] ?? 0) + p.weight;
  }

  const minutes = extractMinutes(question);
  if (minutes != null && !scores.duration) scores.plan = (scores.plan ?? 0) + 2;

  const has = (...w: string[]) => w.some((x) => tokens.includes(x));
  return {
    tokens,
    placeIds,
    ambiguous: placeIds.length ? null : ambiguous,
    scores,
    minutes,
    category,
    byCar: has("car", "auto", "drive", "driving", "bike", "taxi", "cab", "vehicle"),
    wantsNow: has("now", "currently", "right"),
    wantsNext: has("next", "upcoming", "later", "coming"),
    mentionsTown: tokens.some((t) => t.startsWith("mahabalipur") || t.startsWith("mamallapur") || t === "mahabs"),
  };
}
