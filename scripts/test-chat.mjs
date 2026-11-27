// Quick check of the guide chatbot: `node scripts/test-chat.mjs` (needs `npm run dev` running)
const BASE = process.env.BASE ?? "http://localhost:3000";
const cases = [
  // [question, expected topic (prefix), expected placeId or null, context {placeId,lastPlaceId}]
  ["hi", "greet"], ["what can you do?", "help"], ["thank you", "thanks"], ["bye", "bye"],
  ["What's happening today?", "events"], ["what is happening now", "events"], ["next event?", "events"], ["when is sunset", "sun"], ["sunrise time", "sun"],
  ["Tell me about Shore Temple", "story", "place_shore_temple"], ["shore templ history", "story", "place_shore_temple"],
  ["what is pancha rathas", "story", "place_pancha_rathas"], ["butterball", "story", "place_krishna_butter_ball"],
  ["arjuna penance story", "story", "place_arjunas_penance"], ["tell me about tiger cave", "story", "place_tiger_cave"],
  ["mahishasuramardni cave", "story", "place_mahishasuramardini_cave"],
  ["How do I get to Shore Temple?", "directions", "place_shore_temple"], ["where is the lighthouse", "directions", "place_lighthouse"],
  ["how far is tiger cave", "directions", "place_tiger_cave"], ["route to varaha cave by auto", "directions", "place_varaha_cave"],
  ["is shore temple open now", "hours", "place_shore_temple"], ["pancha rathas timings", "hours", "place_pancha_rathas"],
  ["shore temple ticket price", "tickets", "place_shore_temple"], ["entry fee for lighthouse", "tickets", "place_lighthouse"],
  ["timings and ticket for shore temple", "hours+tickets", "place_shore_temple"],
  ["best time to visit pancha rathas", "bestTime", "place_pancha_rathas"], ["how much time for arjuna penance", "duration", "place_arjunas_penance"],
  ["what's near shore temple", "nearby", "place_shore_temple"],
  ["krishna", "clarify"], ["tell me about the ratha", "clarify"],
  ["Which hidden spots are near me?", "spots"], ["show me cave temples", "spots"], ["places to visit", "spots"],
  ["Plan a 2-hour walk for me", "plan"], ["I have 4 hours", "plan"], ["half day itinerary", "plan"],
  ["Who were the Pallavas?", "history"], ["why is it unesco", "history"],
  ["where can I eat lunch", "food"], ["souvenir shopping", "shopping"], ["stone carvers", "artisans"], ["best photo spots", "photo"],
  ["is there a hotel nearby", "outside"], ["bus to chennai", "outside"], ["where is the toilet", "outside"], ["weather today", "outside"],
  ["where am i", "whereAmI"], ["asdfgh", "fallback"],
  // follow-ups using context
  ["how do I get there?", "directions", "place_tiger_cave", { lastPlaceId: "place_tiger_cave" }],
  ["is it open now?", "hours", "place_krishna_mandapam", { placeId: "place_krishna_mandapam" }],
  ["ticket?", "tickets", "place_krishna_mandapam", { placeId: "place_krishna_mandapam" }],
  ["what else is nearby", "nearby", "place_krishna_mandapam", { placeId: "place_krishna_mandapam" }],
  ["how do I get there", "directions", null],
];
let pass = 0;
for (const [q, topic, place, ctx = {}] of cases) {
  const r = await fetch(`${BASE}/api/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: q, ...ctx }) }).then((x) => x.json());
  const ok = r.topic === topic && (place === undefined || (place === null ? true : r.placeId === place));
  if (ok) pass++;
  else console.log(`✗ "${q}" → topic=${r.topic} place=${r.placeId ?? "-"} (expected ${topic} ${place ?? ""})\n   ${r.reply.slice(0, 140).replace(/\n/g, " ")}`);
}
console.log(`\n${pass}/${cases.length} passed`);
process.exit(pass === cases.length ? 0 : 1);
