/**
 * Seeds the Mahabalipuram SQLite database from curated public sources.
 * Run: npm run db:seed
 */

import fs from "fs";
import path from "path";
import initSqlJs from "sql.js";
import { guideContent } from "./content/guide-content";

const ROOT = path.join(__dirname, "..");
const DATA_DIR = path.join(ROOT, "data");
const CSV_DIR = path.join(DATA_DIR, "csv");
const DB_PATH = path.join(DATA_DIR, "mahabalipuram.db");
const SCHEMA_PATH = path.join(ROOT, "src", "lib", "db", "schema.sql");

const VERIFIED_AT = "2026-03-26";

function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)));
}

function ensureDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(CSV_DIR, { recursive: true });
}

function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const escape = (v: unknown) => {
    const s = v == null ? "" : String(v);
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  return [
    headers.join(","),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(",")),
  ].join("\n");
}

type Place = {
  id: string;
  destination_id: string;
  name: string;
  category: string;
  short_description: string;
  detailed_description: string;
  latitude: number;
  longitude: number;
  visit_duration_minutes: number;
  opening_hours: string;
  entry_fee: string;
  image_url: string | null;
  heritage_complex: string | null;
  is_start_point: number;
  is_active: number;
  last_verified_at: string;
};

const destination = {
  id: "dest_mahabalipuram",
  name: "Mahabalipuram",
  state: "Tamil Nadu",
  country: "India",
  description:
    "Coastal heritage town about 60 km south of Chennai, known for Pallava rock-cut monuments, the Shore Temple, and UNESCO World Heritage status.",
  start_place_id: "place_shore_temple",
  status: "active",
};

const asiGroupHours = JSON.stringify({
  timezone: "Asia/Kolkata",
  daily: { open: "06:00", close: "18:00" },
  notes:
    "ASI Group of Monuments hours commonly listed as 6 AM–6 PM. Confirm on the day of visit.",
  status: "verified_approximate",
});

const asiTicket = JSON.stringify({
  status: "verified_approximate",
  currency: "INR",
  children_under_15: "free",
  indian_online_approx: 35,
  saarc_bimstec_counter_approx: 40,
  foreign_online_approx: 550,
  foreign_counter_approx: 600,
  notes:
    "One ASI ticket typically covers multiple Group of Monuments sites the same day (Shore Temple, Pancha Rathas, caves). Fees change — check ASI before travel.",
  verified_at: VERIFIED_AT,
});

const freeAccess = JSON.stringify({
  status: "generally_free_public_area",
  currency: "INR",
  notes:
    "Public outdoor area / beach. No separate ASI monument ticket required for the beach itself.",
  verified_at: VERIFIED_AT,
});

const lighthouseFee = JSON.stringify({
  status: "not_fully_verified",
  notes:
    "Lighthouse/museum has separate timed entry from ASI monument tickets. Confirm current fee and hours locally before visiting.",
  verified_at: VERIFIED_AT,
});

const places: Place[] = [
  {
    id: "place_shore_temple",
    destination_id: destination.id,
    name: "Shore Temple",
    category: "Heritage / Architecture",
    short_description:
      "8th-century granite temple on the Bay of Bengal — the MVP fixed starting point.",
    detailed_description:
      "The Shore Temple is an early structural stone temple built under Pallava king Narasimhavarman II (Rajasimha), around the early 8th century. Unlike many Mahabalipuram monuments carved from living rock, it was assembled from granite blocks. It overlooks the Bay of Bengal and belongs to the UNESCO Group of Monuments at Mahabalipuram. Sea wind has weathered many carvings, which is part of its distinctive look. Allow about 45–60 minutes for a calm visit.",
    latitude: 12.61644,
    longitude: 80.19923,
    visit_duration_minutes: 60,
    opening_hours: asiGroupHours,
    entry_fee: asiTicket,
    image_url: null,
    heritage_complex: "shore_temple_complex",
    is_start_point: 1,
    is_active: 1,
    last_verified_at: VERIFIED_AT,
  },
  {
    id: "place_pancha_rathas",
    destination_id: destination.id,
    name: "Pancha Rathas",
    category: "Heritage / Architecture",
    short_description:
      "Five monolithic chariot-shaped temples carved from single granite rocks.",
    detailed_description:
      "Also called the Five Rathas or Pancha Pandava Rathas, these 7th-century monoliths show different temple plans and roof styles carved from rock. The complex includes large stone animals such as an elephant. Treat the five rathas as one visitor stop for trip planning — do not schedule separate travel times between each chariot. Allow about 60–75 minutes.",
    latitude: 12.60893,
    longitude: 80.18951,
    visit_duration_minutes: 70,
    opening_hours: asiGroupHours,
    entry_fee: asiTicket,
    image_url: null,
    heritage_complex: "pancha_rathas_complex",
    is_start_point: 0,
    is_active: 1,
    last_verified_at: VERIFIED_AT,
  },
  {
    id: "place_arjunas_penance",
    destination_id: destination.id,
    name: "Arjuna's Penance / Descent of the Ganges",
    category: "Heritage / Rock Carvings",
    short_description:
      "Giant open-air rock relief with gods, animals, and mythic scenes.",
    detailed_description:
      "This enormous bas-relief is one of Mahabalipuram's most famous artworks. It is often called Arjuna's Penance or Descent of the Ganges; scholars still debate the exact story shown. UNESCO highlights it as an outstanding artistic achievement. Expect crowds near midday and allow about 30–45 minutes including nearby rock monuments.",
    latitude: 12.61774,
    longitude: 80.19264,
    visit_duration_minutes: 40,
    opening_hours: asiGroupHours,
    entry_fee: asiTicket,
    image_url: null,
    heritage_complex: "main_hill_complex",
    is_start_point: 0,
    is_active: 1,
    last_verified_at: VERIFIED_AT,
  },
  {
    id: "place_krishna_butter_ball",
    destination_id: destination.id,
    name: "Krishna's Butter Ball",
    category: "Natural Landmark / Heritage Area",
    short_description:
      "Huge granite boulder balanced on a slope — a popular photo stop.",
    detailed_description:
      "Krishna's Butter Ball is a naturally perched granite boulder on a hillside near the main monument hill. Visitors often photograph themselves appearing to hold the stone. It is a short stop and pairs well with Arjuna's Penance and nearby caves. Allow about 15–25 minutes.",
    latitude: 12.61914,
    longitude: 80.19241,
    visit_duration_minutes: 20,
    opening_hours: asiGroupHours,
    entry_fee: asiTicket,
    image_url: null,
    heritage_complex: "main_hill_complex",
    is_start_point: 0,
    is_active: 1,
    last_verified_at: VERIFIED_AT,
  },
  {
    id: "place_mahishasuramardini_cave",
    destination_id: destination.id,
    name: "Mahishasuramardini Cave",
    category: "Heritage / Cave Temple",
    short_description:
      "Rock-cut cave with celebrated reliefs of Durga and reclining Vishnu.",
    detailed_description:
      "Mahishasuramardini Mandapa is a mid-to-late 7th-century Pallava rock-cut cave near the lighthouse hill. Its wall panels include Durga defeating the buffalo demon Mahishasura and Vishnu reclining on the serpent Adishesha. It sits close to Olakkannesvara Temple / old light position, so trip plans should treat this hill cluster as one walking area.",
    latitude: 12.61523,
    longitude: 80.1916,
    visit_duration_minutes: 35,
    opening_hours: asiGroupHours,
    entry_fee: asiTicket,
    image_url: null,
    heritage_complex: "lighthouse_hill_complex",
    is_start_point: 0,
    is_active: 1,
    last_verified_at: VERIFIED_AT,
  },
  {
    id: "place_mahabalipuram_beach",
    destination_id: destination.id,
    name: "Mahabalipuram Beach",
    category: "Beach / Leisure",
    short_description:
      "Sandy Bay of Bengal shoreline near the Shore Temple area.",
    detailed_description:
      "The beach offers a non-monument break for walking, sunrise/sunset views, and coastal atmosphere. It complements heritage stops rather than replacing them. Swim only where local conditions look safe; currents can be strong. Allow 30–60 minutes depending on your pace.",
    latitude: 12.6158,
    longitude: 80.2005,
    visit_duration_minutes: 45,
    opening_hours: JSON.stringify({
      daily: { open: "00:00", close: "23:59" },
      notes: "Open public beach. Prefer daylight hours for safety.",
      status: "public_area",
    }),
    entry_fee: freeAccess,
    image_url: null,
    heritage_complex: null,
    is_start_point: 0,
    is_active: 1,
    last_verified_at: VERIFIED_AT,
  },
  {
    id: "place_varaha_cave",
    destination_id: destination.id,
    name: "Varaha Cave Temple",
    category: "Heritage / Cave Temple",
    short_description:
      "Rock-cut mandapa with refined Vishnu, Lakshmi, and related panels.",
    detailed_description:
      "Varaha Cave Temple (Varaha Mandapa) is a late-7th-century rock-cut shrine known for carefully carved panels, including Vishnu as Varaha lifting Bhudevi. It belongs to the UNESCO Group of Monuments and is best visited together with other hill-area caves and reliefs.",
    latitude: 12.61806,
    longitude: 80.19224,
    visit_duration_minutes: 30,
    opening_hours: asiGroupHours,
    entry_fee: asiTicket,
    image_url: null,
    heritage_complex: "main_hill_complex",
    is_start_point: 0,
    is_active: 1,
    last_verified_at: VERIFIED_AT,
  },
  {
    id: "place_ganesha_ratha",
    destination_id: destination.id,
    name: "Ganesha Ratha",
    category: "Heritage / Architecture",
    short_description:
      "Monolithic ratha near the hill area, distinct from the Five Rathas group.",
    detailed_description:
      "Ganesha Ratha is a rock-cut monolithic temple near the main hill monuments. Unlike the ticketed Five Rathas complex further south, it stands in the central monument zone and is often combined with Arjuna's Penance and nearby caves in a walking loop.",
    latitude: 12.618432,
    longitude: 80.192427,
    visit_duration_minutes: 20,
    opening_hours: asiGroupHours,
    entry_fee: asiTicket,
    image_url: null,
    heritage_complex: "main_hill_complex",
    is_start_point: 0,
    is_active: 1,
    last_verified_at: VERIFIED_AT,
  },
  {
    id: "place_trimurti_cave",
    destination_id: destination.id,
    name: "Trimurti Cave Temple",
    category: "Heritage / Cave Temple",
    short_description:
      "Triple-celled rock-cut shrine dedicated to the Hindu trinity.",
    detailed_description:
      "Trimurti Cave Temple is a rock-cut shrine with three cells associated with Brahma, Vishnu, and Shiva. It sits in the main hill visitor area and should be planned as part of that walking cluster rather than a distant separate stop.",
    latitude: 12.61982,
    longitude: 80.19272,
    visit_duration_minutes: 25,
    opening_hours: asiGroupHours,
    entry_fee: asiTicket,
    image_url: null,
    heritage_complex: "main_hill_complex",
    is_start_point: 0,
    is_active: 1,
    last_verified_at: VERIFIED_AT,
  },
  {
    id: "place_lighthouse",
    destination_id: destination.id,
    name: "Mahabalipuram Lighthouse Area",
    category: "Viewpoint / Landmark",
    short_description:
      "Hilltop lighthouse zone with wide coastal and monument views.",
    detailed_description:
      "The modern lighthouse stands near older Pallava structures such as Olakkannesvara Temple, which once held a light. The area offers elevated views over town and sea and is adjacent to Mahishasuramardini Cave. Museum/lighthouse entry can differ from ASI monument tickets — confirm current access before climbing.",
    latitude: 12.615285,
    longitude: 80.191818,
    visit_duration_minutes: 40,
    opening_hours: JSON.stringify({
      daily: { open: "10:00", close: "17:30" },
      notes:
        "Museum/lighthouse hours reported around 10 AM–5:30 PM in travel guides. Confirm locally.",
      status: "verified_approximate",
    }),
    entry_fee: lighthouseFee,
    image_url: null,
    heritage_complex: "lighthouse_hill_complex",
    is_start_point: 0,
    is_active: 1,
    last_verified_at: VERIFIED_AT,
  },
  // ---- Lesser-known spots (coordinates from OpenStreetMap, facts from Wikipedia) ----
  {
    id: "place_tiger_cave",
    destination_id: destination.id,
    name: "Tiger Cave",
    category: "Heritage / Cave Temple",
    short_description:
      "Rock-cut shrine framed by carved yali heads in a quiet seaside park north of town.",
    detailed_description:
      "The Yali Mandapam, popularly called the Tiger Cave, is an 8th-century Pallava rock-cut shrine at Saluvankuppam, about 5 km north of central Mahabalipuram on the coast. Its entrance is ringed by carved heads of yalis — mythical lion-like guardians — which give the site its name. It is part of the UNESCO Group of Monuments and is maintained by the ASI. An inscription found here in 2005 led to the excavation of a much older Sangam-period Murugan temple nearby. Allow about 40 minutes plus travel; an auto-rickshaw or car is recommended.",
    latitude: 12.65697,
    longitude: 80.20934,
    visit_duration_minutes: 40,
    opening_hours: asiGroupHours,
    entry_fee: asiTicket,
    image_url: null,
    heritage_complex: "saluvankuppam_complex",
    is_start_point: 0,
    is_active: 1,
    last_verified_at: "2026-11-21",
  },
  {
    id: "place_olakkannesvara_temple",
    destination_id: destination.id,
    name: "Olakkannesvara Temple",
    category: "Heritage / Architecture",
    short_description:
      "8th-century structural temple on the hilltop, once used as a lighthouse.",
    detailed_description:
      "Like the Shore Temple, the Olakkannesvara Temple is a structural temple built from stone blocks in the 8th century. It sits directly above the Mahishasuramardini Mandapa on the rock hill and gives wide views over the town and coast. It is dedicated to a form of Shiva and is sometimes mistakenly called the Mahishasura temple. It served as a lighthouse before the modern one was built nearby. Photography rules here have been strict in the past because of the security zone around the Kalpakkam power station to the south — check signs on site.",
    latitude: 12.614924,
    longitude: 80.191673,
    visit_duration_minutes: 25,
    opening_hours: asiGroupHours,
    entry_fee: asiTicket,
    image_url: null,
    heritage_complex: "lighthouse_hill_complex",
    is_start_point: 0,
    is_active: 1,
    last_verified_at: "2026-11-21",
  },
  {
    id: "place_krishna_mandapam",
    destination_id: destination.id,
    name: "Krishna Mandapam",
    category: "Heritage / Rock Carvings",
    short_description:
      "Pillared hall sheltering a 7th-century relief of Krishna lifting Govardhana Hill.",
    detailed_description:
      "The Krishna Mandapam stands next to Arjuna's Penance. Inside is a mid-7th-century open-air bas-relief of Krishna lifting the Govardhana Hill to shelter cowherds and their cattle from a storm, with tender village scenes such as a cowherd milking a cow. The pillared hall around it was added in the 16th century during the Vijayanagara period. It is part of the UNESCO Group of Monuments. Allow about 20 minutes.",
    latitude: 12.617364,
    longitude: 80.192598,
    visit_duration_minutes: 20,
    opening_hours: asiGroupHours,
    entry_fee: asiTicket,
    image_url: null,
    heritage_complex: "main_hill_complex",
    is_start_point: 0,
    is_active: 1,
    last_verified_at: "2026-11-21",
  },
];

const articles = [
  {
    id: "article_pallava_dynasty",
    destination_id: destination.id,
    place_id: null as string | null,
    title: "History of the Pallava Dynasty at Mahabalipuram",
    topic: "Pallava dynasty",
    body: "The Pallavas ruled parts of south-east India between roughly the 6th and 9th centuries CE. Under rulers such as Narasimhavarman I (Mamalla) and Narasimhavarman II (Rajasimha), craftsmen experimented with rock-cut caves, monolithic rathas, open-air reliefs, and finally structural stone temples. Mahabalipuram (Mamallapuram) became a showcase of that artistic transition and later a celebrated port city on the Coromandel Coast.",
    language: "en",
    is_active: 1,
  },
  {
    id: "article_shore_temple_architecture",
    destination_id: destination.id,
    place_id: "place_shore_temple",
    title: "Architecture of the Shore Temple",
    topic: "Shore Temple architecture",
    body: "The Shore Temple marks a shift from carving temples out of rock to building them with dressed granite. Its coastal setting, multi-shrine layout, and weathered sculpture make it one of the best-known early structural temples of South India. Archaeological work around the complex has also revealed buried remains and additional shrine elements near the shore.",
    language: "en",
    is_active: 1,
  },
  {
    id: "article_arjuna_penance",
    destination_id: destination.id,
    place_id: "place_arjunas_penance",
    title: "The Story of Arjuna's Penance / Descent of the Ganges",
    topic: "Arjuna's Penance",
    body: "The great bas-relief shows densely carved figures of deities, humans, and animals around a natural cleft in the rock. Popular tradition links it to Arjuna's penance; another reading connects it to Bhagiratha and the descent of the Ganges. UNESCO describes the relief as a unique artistic achievement, which is why it is central to History & Culture storytelling in this guide.",
    language: "en",
    is_active: 1,
  },
  {
    id: "article_unesco",
    destination_id: destination.id,
    place_id: null,
    title: "UNESCO World Heritage Significance",
    topic: "UNESCO heritage",
    body: "The Group of Monuments at Mahabalipuram was inscribed on the UNESCO World Heritage List in 1984. The property includes mandapas (rock-cut caves), rathas (monolithic temples), rock reliefs, structural temples such as the Shore Temple, and excavated remains. UNESCO notes the site as testimony to Pallava civilization and as an influence on later sculpture traditions beyond India.",
    language: "en",
    is_active: 1,
  },
  {
    id: "article_stone_carving",
    destination_id: destination.id,
    place_id: null,
    title: "Traditional Stone Carving in Mahabalipuram",
    topic: "Stone carving craft",
    body: "Stone sculpture remains a living craft in Mahabalipuram. Workshops and training spaces around town continue granite carving traditions that visitors can observe. This guide keeps craft culture separate from any single shop's opening hours or prices, because those business details change often.",
    language: "en",
    is_active: 1,
  },
];

const experiences = [
  {
    id: "exp_coastal_tamil_cuisine",
    destination_id: destination.id,
    place_id: null as string | null,
    name: "Coastal Tamil cuisine",
    category: "Food",
    short_description:
      "Fresh seafood and South Indian vegetarian meals common around town.",
    detailed_description:
      "Mahabalipuram's visitor streets offer Tamil vegetarian thalis, dosas, and seafood. This experience describes the food culture, not one restaurant's current menu. Specific venues can be added later in an experience_providers table after verification.",
    latitude: null as number | null,
    longitude: null as number | null,
    is_business_specific: 0,
    is_active: 1,
    last_verified_at: VERIFIED_AT,
  },
  {
    id: "exp_stone_sculpting_demo",
    destination_id: destination.id,
    place_id: null,
    name: "Stone sculpting demonstration",
    category: "Artisans",
    short_description:
      "Watch local sculptors shape granite souvenirs and small idols.",
    detailed_description:
      "Many sculptors work in and around the main tourist streets. Demonstrations and short learner sessions are sometimes offered. Treat this as a cultural craft experience; do not assume any named workshop is always open.",
    latitude: null,
    longitude: null,
    is_business_specific: 0,
    is_active: 1,
    last_verified_at: VERIFIED_AT,
  },
  {
    id: "exp_stone_souvenir_shopping",
    destination_id: destination.id,
    place_id: null,
    name: "Stone souvenir shopping",
    category: "Shopping",
    short_description: "Browse granite carvings and local craft souvenirs.",
    detailed_description:
      "Side streets often have better prices than the busiest souvenir strip. This entry covers the shopping experience category only. Individual shop contacts belong in a future providers table.",
    latitude: null,
    longitude: null,
    is_business_specific: 0,
    is_active: 1,
    last_verified_at: VERIFIED_AT,
  },
  {
    id: "exp_coastal_photography",
    destination_id: destination.id,
    place_id: "place_shore_temple",
    name: "Coastal photography",
    category: "Activities",
    short_description:
      "Sunrise and late-afternoon photos around Shore Temple and beach.",
    detailed_description:
      "Soft morning and evening light works well for Shore Temple silhouettes, beach textures, and the monument hill. Respect ASI monument rules and avoid climbing restricted structures for photos.",
    latitude: 12.61644,
    longitude: 80.19923,
    is_business_specific: 0,
    is_active: 1,
    last_verified_at: VERIFIED_AT,
  },
  {
    id: "exp_beach_walk",
    destination_id: destination.id,
    place_id: "place_mahabalipuram_beach",
    name: "Beach walk by the Bay of Bengal",
    category: "Activities",
    short_description: "Easy coastal walk after monument visits.",
    detailed_description:
      "A short beach walk is a good way to end a heritage loop. Prefer daylight, watch footing near rocky stretches, and follow local advice before entering the water.",
    latitude: 12.6158,
    longitude: 80.2005,
    is_business_specific: 0,
    is_active: 1,
    last_verified_at: VERIFIED_AT,
  },
];

const intents = [
  {
    id: "intent_show_places",
    intent_key: "show_places",
    sample_phrases: JSON.stringify([
      "show tourist places",
      "nearby places",
      "what to see",
      "attractions",
      "places to visit",
    ]),
    response_template:
      "Here are curated Mahabalipuram attractions you can explore. You can search, filter by category, or add places to your trip.",
    action_key: "open_nearby_places",
    enabled: 1,
  },
  {
    id: "intent_place_details",
    intent_key: "place_details",
    sample_phrases: JSON.stringify([
      "tell me about shore temple",
      "what is pancha rathas",
      "krishna butter ball",
      "arjuna penance",
    ]),
    response_template:
      "I can show verified details for that place, including visit time and related history.",
    action_key: "open_place_details",
    enabled: 1,
  },
  {
    id: "intent_plan_trip",
    intent_key: "plan_trip",
    sample_phrases: JSON.stringify([
      "plan my trip",
      "make an itinerary",
      "route plan",
      "visit order",
    ]),
    response_template:
      "Select the places you want to visit, choose walking or driving, and optionally your available time. I will suggest a practical order from Shore Temple entrance.",
    action_key: "open_plan_trip",
    enabled: 1,
  },
  {
    id: "intent_history_question",
    intent_key: "history_question",
    sample_phrases: JSON.stringify([
      "who were the pallavas",
      "unesco heritage",
      "history of mahabalipuram",
      "shore temple history",
    ]),
    response_template:
      "I can open History & Culture topics drawn from verified educational articles.",
    action_key: "open_history_culture",
    enabled: 1,
  },
  {
    id: "intent_food_experiences",
    intent_key: "food_experiences",
    sample_phrases: JSON.stringify([
      "where can i eat",
      "food",
      "restaurants",
      "seafood",
    ]),
    response_template:
      "I can show curated food experiences for Mahabalipuram. Specific restaurant hours are kept separate because they change often.",
    action_key: "open_local_experiences_food",
    enabled: 1,
  },
  {
    id: "intent_shopping_experiences",
    intent_key: "shopping_experiences",
    sample_phrases: JSON.stringify([
      "where can i buy souvenirs",
      "shopping",
      "stone carving shop",
      "souvenirs",
    ]),
    response_template:
      "I can show shopping and artisan experiences focused on local craft culture.",
    action_key: "open_local_experiences_shopping",
    enabled: 1,
  },
  {
    id: "intent_fallback",
    intent_key: "fallback",
    sample_phrases: JSON.stringify([]),
    response_template:
      "I can help you discover Mahabalipuram's attractions, plan a visit, explore its history, and find local experiences. Which would you like to explore?",
    action_key: "show_fallback_options",
    enabled: 1,
  },
];

const sources = [
  {
    id: "src_wiki_tiger_cave",
    entity_type: "place",
    entity_id: "place_tiger_cave",
    source_url: "https://en.wikipedia.org/wiki/Tiger_Cave_(India)",
    source_name: "Wikipedia — Tiger Cave (India)",
    license_notes: "CC BY-SA; facts summarised in our own words. Coordinates from OpenStreetMap (ODbL).",
    verified_at: "2026-11-21",
  },
  {
    id: "src_wiki_olakkannesvara",
    entity_type: "place",
    entity_id: "place_olakkannesvara_temple",
    source_url: "https://en.wikipedia.org/wiki/Olakkannesvara_Temple",
    source_name: "Wikipedia — Olakkannesvara Temple",
    license_notes: "CC BY-SA; facts summarised in our own words. Coordinates from OpenStreetMap (ODbL).",
    verified_at: "2026-11-21",
  },
  {
    id: "src_wiki_krishna_mandapam",
    entity_type: "place",
    entity_id: "place_krishna_mandapam",
    source_url: "https://en.wikipedia.org/wiki/Krishna_Mandapam,_Mahabalipuram",
    source_name: "Wikipedia — Krishna Mandapam, Mahabalipuram",
    license_notes: "CC BY-SA; facts summarised in our own words. Coordinates from OpenStreetMap (ODbL).",
    verified_at: "2026-11-21",
  },
  {
    id: "src_osrm_routes",
    entity_type: "route",
    entity_id: "kiosk_routes",
    source_url: "https://routing.openstreetmap.de/",
    source_name: "FOSSGIS OSRM routing on OpenStreetMap data",
    license_notes: "Walking/driving routes from the kiosk, map data © OpenStreetMap contributors (ODbL).",
    verified_at: "2026-11-21",
  },
  {
    id: "src_unesco_group",
    entity_type: "destination",
    entity_id: destination.id,
    source_url: "https://whc.unesco.org/en/list/249/",
    source_name:
      "UNESCO World Heritage Centre — Group of Monuments at Mahabalipuram",
    license_notes:
      "Official UNESCO site description; used for heritage facts and dating.",
    verified_at: VERIFIED_AT,
  },
  {
    id: "src_asi_mahabalipuram",
    entity_type: "destination",
    entity_id: destination.id,
    source_url: "https://asi.nic.in/pages/WorldHeritageMahabalipuram",
    source_name: "Archaeological Survey of India — Mahabalipuram",
    license_notes:
      "Official ASI page for monument background, hours, and fee guidance.",
    verified_at: VERIFIED_AT,
  },
  {
    id: "src_wikivoyage",
    entity_type: "destination",
    entity_id: destination.id,
    source_url: "https://en.wikivoyage.org/wiki/Mamallapuram",
    source_name: "Wikivoyage — Mamallapuram",
    license_notes:
      "CC BY-SA travel guide used for coordinates and visitor orientation.",
    verified_at: VERIFIED_AT,
  },
  {
    id: "src_culture_ministry",
    entity_type: "knowledge_article",
    entity_id: "article_unesco",
    source_url: "https://culture.gov.in/group-monuments-mahabalipuram",
    source_name: "Ministry of Culture — Group of Monuments at Mahabalipuram",
    license_notes:
      "Government summary of UNESCO inscription and monument types.",
    verified_at: VERIFIED_AT,
  },
  {
    id: "src_shore_wiki",
    entity_type: "place",
    entity_id: "place_shore_temple",
    source_url: "https://en.wikipedia.org/wiki/Shore_Temple",
    source_name: "Wikipedia — Shore Temple",
    license_notes: "CC BY-SA; used for coordinates and dating cross-check.",
    verified_at: VERIFIED_AT,
  },
  {
    id: "src_incredible_india_shore",
    entity_type: "place",
    entity_id: "place_shore_temple",
    source_url:
      "https://www.incredibleindia.gov.in/en/tamil-nadu/mamallapuram/shore-temple",
    source_name: "Incredible India — Shore Temple",
    license_notes:
      "Official tourism description and published visiting hours.",
    verified_at: VERIFIED_AT,
  },
  {
    id: "src_lighthouse_wiki",
    entity_type: "place",
    entity_id: "place_lighthouse",
    source_url: "https://en.wikipedia.org/wiki/Mahabalipuram_Lighthouse",
    source_name: "Wikipedia — Mahabalipuram Lighthouse",
    license_notes:
      "CC BY-SA; used for lighthouse coordinates and historical notes.",
    verified_at: VERIFIED_AT,
  },
];

type Route = {
  id: string;
  origin_place_id: string;
  destination_place_id: string;
  travel_mode: string;
  distance_meters: number;
  duration_seconds: number;
  calculated_at: string;
  provider: string;
};

function buildRoutes(placeList: Place[]): Route[] {
  const routes: Route[] = [];
  let n = 1;
  for (const a of placeList) {
    for (const b of placeList) {
      if (a.id === b.id) continue;
      const distance = haversineMeters(
        a.latitude,
        a.longitude,
        b.latitude,
        b.longitude,
      );
      const walkSeconds = Math.round((distance * 1.25) / (4500 / 3600));
      const driveSeconds = Math.round((distance * 1.35) / (20000 / 3600));

      routes.push({
        id: `route_${n++}`,
        origin_place_id: a.id,
        destination_place_id: b.id,
        travel_mode: "walking",
        distance_meters: Math.round(distance * 1.25),
        duration_seconds: walkSeconds,
        calculated_at: VERIFIED_AT,
        provider: "haversine_estimate",
      });
      routes.push({
        id: `route_${n++}`,
        origin_place_id: a.id,
        destination_place_id: b.id,
        travel_mode: "driving",
        distance_meters: Math.round(distance * 1.35),
        duration_seconds: Math.max(driveSeconds, 180),
        calculated_at: VERIFIED_AT,
        provider: "haversine_estimate",
      });
    }
  }
  return routes;
}

async function main() {
  ensureDirs();
  if (fs.existsSync(DB_PATH)) fs.unlinkSync(DB_PATH);

  const SQL = await initSqlJs({
    useOldExtensionFunctions: false,
    locateFile: (file) =>
      path.join(ROOT, "node_modules", "sql.js", "dist", file),
  });
  const db = new SQL.Database();
  db.run("PRAGMA foreign_keys = ON;");
  db.exec(fs.readFileSync(SCHEMA_PATH, "utf8"));

  db.run(
    `INSERT INTO destinations (id, name, state, country, description, start_place_id, status)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      destination.id,
      destination.name,
      destination.state,
      destination.country,
      destination.description,
      destination.start_place_id,
      destination.status,
    ],
  );

  for (const p of places) {
    db.run(
      `INSERT INTO places (
        id, destination_id, name, category, short_description, detailed_description,
        latitude, longitude, visit_duration_minutes, opening_hours, entry_fee, image_url,
        heritage_complex, is_start_point, is_active, last_verified_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        p.id,
        p.destination_id,
        p.name,
        p.category,
        p.short_description,
        p.detailed_description,
        p.latitude,
        p.longitude,
        p.visit_duration_minutes,
        p.opening_hours,
        p.entry_fee,
        p.image_url,
        p.heritage_complex,
        p.is_start_point,
        p.is_active,
        p.last_verified_at,
      ],
    );
  }

  for (const a of articles) {
    db.run(
      `INSERT INTO knowledge_articles (id, destination_id, place_id, title, topic, body, language, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        a.id,
        a.destination_id,
        a.place_id,
        a.title,
        a.topic,
        a.body,
        a.language,
        a.is_active,
      ],
    );
  }

  for (const e of experiences) {
    db.run(
      `INSERT INTO experiences (
        id, destination_id, place_id, name, category, short_description, detailed_description,
        latitude, longitude, is_business_specific, is_active, last_verified_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        e.id,
        e.destination_id,
        e.place_id,
        e.name,
        e.category,
        e.short_description,
        e.detailed_description,
        e.latitude,
        e.longitude,
        e.is_business_specific,
        e.is_active,
        e.last_verified_at,
      ],
    );
  }

  const routes = buildRoutes(places);
  for (const r of routes) {
    db.run(
      `INSERT INTO routes (
        id, origin_place_id, destination_place_id, travel_mode, distance_meters,
        duration_seconds, calculated_at, provider
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        r.id,
        r.origin_place_id,
        r.destination_place_id,
        r.travel_mode,
        r.distance_meters,
        r.duration_seconds,
        r.calculated_at,
        r.provider,
      ],
    );
  }

  for (const i of intents) {
    db.run(
      `INSERT INTO chat_intents (id, intent_key, sample_phrases, response_template, action_key, enabled)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        i.id,
        i.intent_key,
        i.sample_phrases,
        i.response_template,
        i.action_key,
        i.enabled,
      ],
    );
  }

  for (const s of sources) {
    db.run(
      `INSERT INTO content_sources (
        id, entity_type, entity_id, source_url, source_name, license_notes, verified_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        s.id,
        s.entity_type,
        s.entity_id,
        s.source_url,
        s.source_name,
        s.license_notes,
        s.verified_at,
      ],
    );
  }

  // ---------------------------------------------------------------- //
  // Kiosk UI data: guide content, photos, kiosk, routes, events       //
  // ---------------------------------------------------------------- //
  const readJson = <T,>(rel: string, fallback: T): T => {
    const p = path.join(ROOT, rel);
    if (!fs.existsSync(p)) {
      console.warn(`  (missing ${rel} — run \`npm run assets:fetch\` first)`);
      return fallback;
    }
    return JSON.parse(fs.readFileSync(p, "utf8")) as T;
  };

  const guideRows: Record<string, unknown>[] = [];
  for (const p of places) {
    const g = guideContent[p.id];
    if (!g) throw new Error(`guide-content.ts is missing an entry for ${p.id}`);
    const row = {
      place_id: p.id,
      filter_group: g.filter_group,
      difficulty: g.difficulty,
      highlights: JSON.stringify(g.highlights),
      guide_intro: g.guide_intro,
      best_time: g.best_time,
    };
    guideRows.push(row);
    db.run(
      `INSERT INTO place_guides (place_id, filter_group, difficulty, highlights, guide_intro, best_time)
       VALUES (?, ?, ?, ?, ?, ?)`,
      Object.values(row) as (string | number)[],
    );
  }

  type GenImage = { src: string; title: string; author: string; license: string; licenseUrl: string; sourceUrl: string };
  const images = readJson<Record<string, GenImage[]>>("data/generated/images.json", {});
  const imageRows: Record<string, unknown>[] = [];
  for (const [placeId, list] of Object.entries(images)) {
    list.forEach((img, i) => {
      const row = {
        id: `${placeId}_img${i + 1}`,
        place_id: placeId,
        sort_order: i,
        src: img.src,
        title: img.title,
        author: img.author,
        license: img.license,
        license_url: img.licenseUrl,
        source_url: img.sourceUrl,
      };
      imageRows.push(row);
      db.run(
        `INSERT INTO place_images (id, place_id, sort_order, src, title, author, license, license_url, source_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        Object.values(row) as (string | number)[],
      );
    });
    if (list[0]) db.run(`UPDATE places SET image_url = ? WHERE id = ?`, [list[0].src, placeId]);
  }

  const kiosk = readJson<{ id: string; name: string; full_name: string; latitude: number; longitude: number; notes: string }>(
    "data/content/kiosk.json",
    { id: "kiosk", name: "Visitor Center", full_name: "Visitor Center", latitude: 0, longitude: 0, notes: "" },
  );
  db.run(
    `INSERT INTO kiosks (id, name, full_name, latitude, longitude, notes) VALUES (?, ?, ?, ?, ?, ?)`,
    [kiosk.id, kiosk.name, kiosk.full_name, kiosk.latitude, kiosk.longitude, kiosk.notes],
  );

  type GenRoute = { distance: number; duration: number; provider: string; geometry: [number, number][]; steps: unknown[] };
  const genRoutes = readJson<{ kiosk: { latitude: number; longitude: number }; routes: Record<string, Record<string, GenRoute>> }>(
    "data/generated/routes.json",
    { kiosk: { latitude: kiosk.latitude, longitude: kiosk.longitude }, routes: {} },
  );
  if (genRoutes.kiosk.latitude !== kiosk.latitude || genRoutes.kiosk.longitude !== kiosk.longitude) {
    console.warn("  ⚠ kiosk.json changed since routes were fetched — run `npm run assets:fetch` again.");
  }
  const kioskRouteRows: Record<string, unknown>[] = [];
  for (const [placeId, modes] of Object.entries(genRoutes.routes)) {
    for (const [mode, r] of Object.entries(modes)) {
      const row = {
        id: `${kiosk.id}_${placeId}_${mode}`,
        kiosk_id: kiosk.id,
        place_id: placeId,
        travel_mode: mode,
        distance_meters: Math.round(r.distance),
        duration_seconds: Math.round(r.duration),
        geometry: JSON.stringify(r.geometry),
        steps: JSON.stringify(r.steps),
        provider: r.provider,
      };
      kioskRouteRows.push({ ...row, geometry: `${r.geometry.length} points`, steps: `${r.steps.length} steps` });
      db.run(
        `INSERT INTO kiosk_routes (id, kiosk_id, place_id, travel_mode, distance_meters, duration_seconds, geometry, steps, provider)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        Object.values(row) as (string | number)[],
      );
    }
  }

  type EventIn = { id: string; title: string; time: string; days: string | string[]; icon: string; place_id: string | null; description: string; start_date?: string; end_date?: string };
  const eventsFile = readJson<{ events: EventIn[] }>("data/content/events.json", { events: [] });
  const eventRows: Record<string, unknown>[] = [];
  for (const e of eventsFile.events) {
    if (!/^(\d{2}:\d{2}|sunrise|sunset)([+-]\d+)?$/.test(e.time)) {
      throw new Error(`events.json: "${e.id}" has an invalid time "${e.time}"`);
    }
    if (e.place_id && !places.some((p) => p.id === e.place_id)) {
      throw new Error(`events.json: "${e.id}" points to unknown place "${e.place_id}"`);
    }
    const row = {
      id: e.id,
      title: e.title,
      time_rule: e.time,
      days: Array.isArray(e.days) ? e.days.join(",") : e.days,
      icon: e.icon,
      place_id: e.place_id ?? null,
      description: e.description,
      start_date: e.start_date ?? null,
      end_date: e.end_date ?? null,
      is_active: 1,
    };
    eventRows.push(row);
    db.run(
      `INSERT INTO events (id, title, time_rule, days, icon, place_id, description, start_date, end_date, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      Object.values(row) as (string | number | null)[],
    );
  }

  const count = (table: string) => {
    const res = db.exec(`SELECT COUNT(*) AS c FROM ${table}`);
    return res[0].values[0][0] as number;
  };

  const counts = {
    destinations: count("destinations"),
    places: count("places"),
    knowledge_articles: count("knowledge_articles"),
    experiences: count("experiences"),
    routes: count("routes"),
    chat_intents: count("chat_intents"),
    content_sources: count("content_sources"),
    place_guides: count("place_guides"),
    place_images: count("place_images"),
    kiosk_routes: count("kiosk_routes"),
    events: count("events"),
  };

  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
  db.close();

  fs.writeFileSync(path.join(CSV_DIR, "destinations.csv"), toCsv([destination]));
  fs.writeFileSync(
    path.join(CSV_DIR, "places.csv"),
    toCsv(places as unknown as Record<string, unknown>[]),
  );
  fs.writeFileSync(
    path.join(CSV_DIR, "knowledge_articles.csv"),
    toCsv(articles as unknown as Record<string, unknown>[]),
  );
  fs.writeFileSync(
    path.join(CSV_DIR, "experiences.csv"),
    toCsv(experiences as unknown as Record<string, unknown>[]),
  );
  fs.writeFileSync(
    path.join(CSV_DIR, "chat_intents.csv"),
    toCsv(intents as unknown as Record<string, unknown>[]),
  );
  fs.writeFileSync(
    path.join(CSV_DIR, "content_sources.csv"),
    toCsv(sources as unknown as Record<string, unknown>[]),
  );
  fs.writeFileSync(
    path.join(CSV_DIR, "routes_sample.csv"),
    toCsv(
      routes
        .filter((r) => r.travel_mode === "walking")
        .slice(0, 20) as Record<string, unknown>[],
    ),
  );

  fs.writeFileSync(path.join(CSV_DIR, "place_guides.csv"), toCsv(guideRows));
  fs.writeFileSync(path.join(CSV_DIR, "place_images.csv"), toCsv(imageRows));
  fs.writeFileSync(path.join(CSV_DIR, "kiosk_routes.csv"), toCsv(kioskRouteRows));
  fs.writeFileSync(path.join(CSV_DIR, "events.csv"), toCsv(eventRows));

  console.log("Seed complete.");
  console.log(`Database: ${DB_PATH}`);
  console.log("Counts:", counts);
  console.log(`CSV exports: ${CSV_DIR}`);
}

export { places };

// Only seed when run directly (`npm run db:seed`); fetch-assets.ts imports `places`.
if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
