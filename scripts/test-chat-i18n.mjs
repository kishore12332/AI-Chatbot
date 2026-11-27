// Checks the chatbot in every language: `node scripts/test-chat-i18n.mjs` (needs `npm run dev` running)
// Questions are written the way visitors type / speak them; replies must come back in that language.
const BASE = process.env.BASE ?? "http://localhost:3000";
const ONLY = process.argv[2]; // e.g. "ta"

/** Unicode script each language is written in — the reply must use it. */
const SCRIPT = { ta: /[஀-௿]/, te: /[ఀ-౿]/, hi: /[ऀ-ॿ]/, mr: /[ऀ-ॿ]/, ml: /[ഀ-ൿ]/, bn: /[ঀ-৿]/ };

// [question, expected topic (prefix), expected placeId?, context?]
const CASES = {
  ta: [
    ["கடற்கரைக் கோயில் பற்றிச் சொல்லுங்கள்", "story", "place_shore_temple"],
    ["பஞ்ச ரதங்களுக்கு எப்படிப் போவது?", "directions", "place_pancha_rathas"],
    ["கடற்கரைக் கோயில் இப்போது திறந்திருக்கிறதா?", "hours", "place_shore_temple"],
    ["கலங்கரை விளக்கம் டிக்கெட் விலை", "tickets", "place_lighthouse"],
    ["இன்று என்ன நிகழ்ச்சி?", "events"],
    ["சூரிய அஸ்தமனம் எப்போது?", "sun"],
    ["என்னிடம் 3 மணி நேரம் உள்ளது", "plan"],
    ["பல்லவர்கள் யார்?", "history"],
    ["மதிய உணவு எங்கே சாப்பிடலாம்?", "food"],
    ["வணக்கம்", "greet"],
    ["நன்றி", "thanks"],
    ["அங்கே எப்படிப் போவது?", "directions", "place_tiger_cave", { lastPlaceId: "place_tiger_cave" }],
  ],
  te: [
    ["తీర దేవాలయం గురించి చెప్పండి", "story", "place_shore_temple"],
    ["పంచ రథాలకు ఎలా వెళ్ళాలి?", "directions", "place_pancha_rathas"],
    ["తీర దేవాలయం ఇప్పుడు తెరిచి ఉందా?", "hours", "place_shore_temple"],
    ["లైట్‌హౌస్ టికెట్ ధర", "tickets", "place_lighthouse"],
    ["ఈరోజు ఏం జరుగుతోంది?", "events"],
    ["సూర్యాస్తమయం ఎప్పుడు?", "sun"],
    ["నా దగ్గర 3 గంటలు ఉన్నాయి", "plan"],
    ["పల్లవులు ఎవరు?", "history"],
    ["మధ్యాహ్న భోజనం ఎక్కడ చేయాలి?", "food"],
    ["నమస్కారం", "greet"],
    ["ధన్యవాదాలు", "thanks"],
    ["అక్కడికి ఎలా వెళ్ళాలి?", "directions", "place_tiger_cave", { lastPlaceId: "place_tiger_cave" }],
  ],
  hi: [
    ["शोर मंदिर के बारे में बताइए", "story", "place_shore_temple"],
    ["पंच रथ कैसे जाएँ?", "directions", "place_pancha_rathas"],
    ["शोर मंदिर अभी खुला है?", "hours", "place_shore_temple"],
    ["लाइटहाउस टिकट कितने का है", "tickets", "place_lighthouse"],
    ["आज क्या हो रहा है?", "events"],
    ["सूर्यास्त कब है?", "sun"],
    ["मेरे पास 3 घंटे हैं", "plan"],
    ["पल्लव कौन थे?", "history"],
    ["दोपहर का खाना कहाँ खाएँ?", "food"],
    ["नमस्ते", "greet"],
    ["धन्यवाद", "thanks"],
    ["वहाँ कैसे जाएँ?", "directions", "place_tiger_cave", { lastPlaceId: "place_tiger_cave" }],
  ],
  ml: [
    ["തീരക്ഷേത്രത്തെക്കുറിച്ച് പറയൂ", "story", "place_shore_temple"],
    ["പഞ്ചരഥങ്ങളിലേക്ക് എങ്ങനെ പോകാം?", "directions", "place_pancha_rathas"],
    ["തീരക്ഷേത്രം ഇപ്പോൾ തുറന്നിട്ടുണ്ടോ?", "hours", "place_shore_temple"],
    ["ലൈറ്റ്ഹൗസ് ടിക്കറ്റ് നിരക്ക്", "tickets", "place_lighthouse"],
    ["ഇന്ന് എന്താണ് നടക്കുന്നത്?", "events"],
    ["സൂര്യാസ്തമയം എപ്പോഴാണ്?", "sun"],
    ["എനിക്ക് 3 മണിക്കൂർ ഉണ്ട്", "plan"],
    ["പല്ലവർ ആരായിരുന്നു?", "history"],
    ["ഉച്ചഭക്ഷണം എവിടെ കഴിക്കാം?", "food"],
    ["നമസ്കാരം", "greet"],
    ["നന്ദി", "thanks"],
    ["അവിടേക്ക് എങ്ങനെ പോകാം?", "directions", "place_tiger_cave", { lastPlaceId: "place_tiger_cave" }],
  ],
  mr: [
    ["शोर मंदिराबद्दल सांगा", "story", "place_shore_temple"],
    ["पंच रथ कसे जायचे?", "directions", "place_pancha_rathas"],
    ["शोर मंदिर आता उघडे आहे का?", "hours", "place_shore_temple"],
    ["दीपगृह तिकीट किती आहे", "tickets", "place_lighthouse"],
    ["आज काय चालू आहे?", "events"],
    ["सूर्यास्त कधी आहे?", "sun"],
    ["माझ्याकडे 3 तास आहेत", "plan"],
    ["पल्लव कोण होते?", "history"],
    ["दुपारचे जेवण कुठे करायचे?", "food"],
    ["नमस्कार", "greet"],
    ["धन्यवाद", "thanks"],
    ["तिथे कसे जायचे?", "directions", "place_tiger_cave", { lastPlaceId: "place_tiger_cave" }],
  ],
  bn: [
    ["শোর মন্দির সম্পর্কে বলুন", "story", "place_shore_temple"],
    ["পঞ্চ রথে কীভাবে যাব?", "directions", "place_pancha_rathas"],
    ["শোর মন্দির এখন খোলা?", "hours", "place_shore_temple"],
    ["বাতিঘরের টিকিটের দাম", "tickets", "place_lighthouse"],
    ["আজ কী হচ্ছে?", "events"],
    ["সূর্যাস্ত কখন?", "sun"],
    ["আমার কাছে 3 ঘণ্টা আছে", "plan"],
    ["পল্লবরা কারা ছিলেন?", "history"],
    ["দুপুরের খাবার কোথায় খাব?", "food"],
    ["নমস্কার", "greet"],
    ["ধন্যবাদ", "thanks"],
    ["ওখানে কীভাবে যাব?", "directions", "place_tiger_cave", { lastPlaceId: "place_tiger_cave" }],
  ],
};

let pass = 0;
let total = 0;
for (const [lang, cases] of Object.entries(CASES)) {
  if (ONLY && lang !== ONLY) continue;
  for (const [q, topic, place, ctx = {}] of cases) {
    total++;
    const r = await fetch(`${BASE}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: q, lang, ...ctx }),
    }).then((x) => x.json());
    const inScript = SCRIPT[lang].test(r.reply) && r.suggestions.every((s) => SCRIPT[lang].test(s.label));
    const ok = r.topic.startsWith(topic) && (place === undefined || r.placeId === place) && inScript;
    if (ok) pass++;
    else console.log(`✗ [${lang}] "${q}" → topic=${r.topic} place=${r.placeId ?? "-"} script=${inScript} (expected ${topic} ${place ?? ""})\n   ${r.reply.slice(0, 140).replace(/\n/g, " ")}`);
  }
}
console.log(`\n${pass}/${total} passed`);
process.exit(pass === total ? 0 : 1);
