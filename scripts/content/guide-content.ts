/**
 * Visitor-facing "guide" content for each place — the extra fields the
 * Explore / Place Details screens need on top of the core `places` facts.
 *
 *  filter_group  → which filter pill the card appears under on Explore
 *  difficulty    → effort at the site itself (steps, rock slopes, sand)
 *  highlights    → 3 short bullets shown under "Highlights"
 *  guide_intro   → what the guide character says in the speech bubble
 *  best_time     → short tip shown under the opening hours
 *
 * Edit freely, then run `npm run db:seed`.
 */

export type FilterGroup = "temples" | "caves" | "rock_art" | "views";

export const FILTER_GROUPS: { key: FilterGroup; label: string }[] = [
  { key: "temples", label: "Temples" },
  { key: "caves", label: "Cave Temples" },
  { key: "rock_art", label: "Rock Art" },
  { key: "views", label: "Views & Beach" },
];

export type GuideContent = {
  filter_group: FilterGroup;
  difficulty: "Easy" | "Moderate";
  highlights: string[];
  guide_intro: string;
  best_time: string;
};

export const guideContent: Record<string, GuideContent> = {
  place_shore_temple: {
    filter_group: "temples",
    difficulty: "Easy",
    highlights: [
      "8th-century granite temple right on the sea",
      "One of South India's earliest structural temples",
      "Beautiful at sunrise with soft golden light",
    ],
    guide_intro:
      "This is the Shore Temple! Built from granite blocks around 1,300 years ago, it has watched over the Bay of Bengal ever since. Notice how the sea wind has softened its carvings.",
    best_time: "Early morning, before 9 AM, for cool air and fewer crowds.",
  },
  place_pancha_rathas: {
    filter_group: "temples",
    difficulty: "Easy",
    highlights: [
      "Five chariot-shaped temples, each carved from one rock",
      "Life-size stone elephant, lion and Nandi",
      "Every ratha shows a different roof style",
    ],
    guide_intro:
      "Welcome to the Pancha Rathas! Each of these five 'chariots' was carved top-down from a single granite outcrop in the 7th century — no blocks, no mortar.",
    best_time: "Late afternoon, when the granite glows warm orange.",
  },
  place_arjunas_penance: {
    filter_group: "rock_art",
    difficulty: "Easy",
    highlights: [
      "One of the largest open-air rock reliefs in the world",
      "Over a hundred gods, people and animals",
      "Life-size elephant family at the base",
    ],
    guide_intro:
      "Look at this giant rock wall! It shows either Arjuna's penance or the descent of the River Ganges — scholars still debate it. Can you spot the cat pretending to meditate?",
    best_time: "Morning light shows the carving depth best; midday is busiest.",
  },
  place_krishna_butter_ball: {
    filter_group: "rock_art",
    difficulty: "Moderate",
    highlights: [
      "Huge natural boulder balanced on a slope",
      "Favourite 'hold the rock' photo spot",
      "Short climb on smooth granite",
    ],
    guide_intro:
      "Meet Krishna's Butter Ball! This enormous boulder seems ready to roll, yet it has stayed put for centuries. Wear shoes with grip — the rock slope is smooth.",
    best_time: "Before 10 AM or after 4 PM — the rock gets hot at midday.",
  },
  place_mahishasuramardini_cave: {
    filter_group: "caves",
    difficulty: "Moderate",
    highlights: [
      "Famous panel of Durga battling Mahishasura",
      "Calm reclining Vishnu on the opposite wall",
      "Up on the lighthouse hill with sea breezes",
    ],
    guide_intro:
      "Inside this cave are two of the finest Pallava panels: goddess Durga in fierce battle, and Vishnu resting peacefully. The contrast is the whole point!",
    best_time: "Mid-morning, combined with the lighthouse and Olakkannesvara Temple.",
  },
  place_mahabalipuram_beach: {
    filter_group: "views",
    difficulty: "Easy",
    highlights: [
      "Sunrise straight over the Bay of Bengal",
      "Colourful fishing boats on the sand",
      "Easy walk next to the Shore Temple",
    ],
    guide_intro:
      "Time for a breather at the beach! Fishing boats come and go here every day. Enjoy a walk, but swim only where it looks calm — the currents can be strong.",
    best_time: "Sunrise or late evening for the coolest, prettiest light.",
  },
  place_varaha_cave: {
    filter_group: "caves",
    difficulty: "Easy",
    highlights: [
      "Vishnu as Varaha lifting the Earth goddess",
      "Graceful Gaja-Lakshmi panel",
      "Elegant lion-based pillars at the entrance",
    ],
    guide_intro:
      "This small cave holds some of the most refined carving in town. See Vishnu as a mighty boar, gently lifting the Earth goddess from the ocean.",
    best_time: "Any time in daylight — the shaded cave stays cool.",
  },
  place_ganesha_ratha: {
    filter_group: "temples",
    difficulty: "Easy",
    highlights: [
      "Monolithic temple carved from a single rock",
      "Barrel-vaulted roof with a row of finials",
      "Quiet spot just north of Arjuna's Penance",
    ],
    guide_intro:
      "Here's the Ganesha Ratha — a whole temple carved out of one rock. Its long, rounded roof inspired the tall gateway towers you'll see across South India.",
    best_time: "Morning, on a loop with Arjuna's Penance and the Butter Ball.",
  },
  place_trimurti_cave: {
    filter_group: "caves",
    difficulty: "Easy",
    highlights: [
      "Three shrines for Brahma, Vishnu and Shiva",
      "Graceful guardian figures at each door",
      "Peaceful corner of the main hill",
    ],
    guide_intro:
      "This cave has three shrines side by side — one each for Brahma, Vishnu and Shiva, the Hindu trinity. It's a calm spot most visitors walk right past.",
    best_time: "Morning, together with the other main-hill caves.",
  },
  place_lighthouse: {
    filter_group: "views",
    difficulty: "Moderate",
    highlights: [
      "Panoramic views over town and the sea",
      "Next to an 8th-century 'old lighthouse' temple",
      "Climb the stairs for the best view in town",
    ],
    guide_intro:
      "Ready for the best view in Mahabalipuram? From the lighthouse you can see the coast, the town and the monument hill all at once. Check today's timing before climbing.",
    best_time: "Late afternoon (opens around 10 AM) for clear, golden views.",
  },
  place_tiger_cave: {
    filter_group: "caves",
    difficulty: "Easy",
    highlights: [
      "Cave mouth framed by carved yali (tiger-like) heads",
      "Peaceful seaside park, away from the crowds",
      "Ancient Sangam-period temple remains nearby",
    ],
    guide_intro:
      "A true hidden spot! The Tiger Cave sits in a quiet seaside park north of town. The fierce faces around the entrance are yalis, mythical lion-like guardians.",
    best_time: "Morning; take an auto or car — it's about 5 km north.",
  },
  place_olakkannesvara_temple: {
    filter_group: "temples",
    difficulty: "Moderate",
    highlights: [
      "8th-century temple on top of the rock hill",
      "Served as a lighthouse in old times",
      "Sweeping views of town and coast",
    ],
    guide_intro:
      "Up here is the Olakkannesvara Temple, built in the 8th century and once used as a lighthouse. Photography rules can change here, so check the signs before taking pictures.",
    best_time: "Morning, combined with the Mahishasuramardini Cave just below.",
  },
  place_krishna_mandapam: {
    filter_group: "rock_art",
    difficulty: "Easy",
    highlights: [
      "Krishna lifting Govardhana Hill to shelter villagers",
      "Tender village scenes, like a cow being milked",
      "Right next to Arjuna's Penance",
    ],
    guide_intro:
      "Step inside the Krishna Mandapam! The carving shows Krishna holding up a whole hill to protect villagers from a storm. Don't miss the cowherd milking a cow.",
    best_time: "Any time — it's a covered pavilion, nice and shady.",
  },
};
