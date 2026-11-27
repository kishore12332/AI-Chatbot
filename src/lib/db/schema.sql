-- Mahabalipuram Tourist Chatbot — SQLite schema (MVP)
-- Designed so more destinations can be added later without rebuilding the app.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS destinations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  state TEXT NOT NULL,
  country TEXT NOT NULL,
  description TEXT NOT NULL,
  start_place_id TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS places (
  id TEXT PRIMARY KEY,
  destination_id TEXT NOT NULL REFERENCES destinations(id),
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  short_description TEXT NOT NULL,
  detailed_description TEXT NOT NULL,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  visit_duration_minutes INTEGER NOT NULL,
  opening_hours TEXT,          -- JSON
  entry_fee TEXT,              -- JSON; use status "not_verified" when unknown
  image_url TEXT,
  heritage_complex TEXT,       -- groups related monuments in the same visitor area
  is_start_point INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  last_verified_at TEXT,
  UNIQUE (destination_id, name)
);

CREATE TABLE IF NOT EXISTS knowledge_articles (
  id TEXT PRIMARY KEY,
  destination_id TEXT NOT NULL REFERENCES destinations(id),
  place_id TEXT REFERENCES places(id),
  title TEXT NOT NULL,
  topic TEXT NOT NULL,
  body TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en',
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS experiences (
  id TEXT PRIMARY KEY,
  destination_id TEXT NOT NULL REFERENCES destinations(id),
  place_id TEXT REFERENCES places(id),
  name TEXT NOT NULL,
  category TEXT NOT NULL,      -- Food | Shopping | Artisans | Activities
  short_description TEXT NOT NULL,
  detailed_description TEXT NOT NULL,
  latitude REAL,
  longitude REAL,
  is_business_specific INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  last_verified_at TEXT
);

CREATE TABLE IF NOT EXISTS routes (
  id TEXT PRIMARY KEY,
  origin_place_id TEXT NOT NULL REFERENCES places(id),
  destination_place_id TEXT NOT NULL REFERENCES places(id),
  travel_mode TEXT NOT NULL,   -- walking | driving
  distance_meters INTEGER NOT NULL,
  duration_seconds INTEGER NOT NULL,
  calculated_at TEXT NOT NULL,
  provider TEXT NOT NULL,      -- e.g. haversine_estimate | google_routes
  UNIQUE (origin_place_id, destination_place_id, travel_mode)
);

CREATE TABLE IF NOT EXISTS chat_intents (
  id TEXT PRIMARY KEY,
  intent_key TEXT NOT NULL UNIQUE,
  sample_phrases TEXT NOT NULL, -- JSON array
  response_template TEXT NOT NULL,
  action_key TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS trip_plans (
  id TEXT PRIMARY KEY,
  start_place_id TEXT NOT NULL REFERENCES places(id),
  selected_place_ids TEXT NOT NULL, -- JSON array
  ordered_place_ids TEXT,           -- JSON array
  travel_mode TEXT NOT NULL,
  available_minutes INTEGER,
  estimated_duration_minutes INTEGER,
  warning_message TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT
);

CREATE TABLE IF NOT EXISTS content_sources (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,   -- destination | place | knowledge_article | experience | route
  entity_id TEXT NOT NULL,
  source_url TEXT NOT NULL,
  source_name TEXT NOT NULL,
  license_notes TEXT,
  verified_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_places_destination ON places(destination_id);
CREATE INDEX IF NOT EXISTS idx_places_category ON places(category);
CREATE INDEX IF NOT EXISTS idx_articles_destination ON knowledge_articles(destination_id);
CREATE INDEX IF NOT EXISTS idx_experiences_category ON experiences(category);
CREATE INDEX IF NOT EXISTS idx_routes_pair ON routes(origin_place_id, destination_place_id);
CREATE INDEX IF NOT EXISTS idx_sources_entity ON content_sources(entity_type, entity_id);

-- ------------------------------------------------------------------
-- Kiosk UI tables (Home / Explore / Place Details / Directions)
-- ------------------------------------------------------------------

-- Visitor-facing guide content per place (filters, highlights, speech bubble)
CREATE TABLE IF NOT EXISTS place_guides (
  place_id TEXT PRIMARY KEY REFERENCES places(id),
  filter_group TEXT NOT NULL,   -- temples | caves | rock_art | views
  difficulty TEXT NOT NULL,     -- Easy | Moderate
  highlights TEXT NOT NULL,     -- JSON array of short bullets
  guide_intro TEXT NOT NULL,    -- what the guide character says
  best_time TEXT NOT NULL
);

-- Photos (downloaded from Wikimedia Commons into /public/places)
CREATE TABLE IF NOT EXISTS place_images (
  id TEXT PRIMARY KEY,
  place_id TEXT NOT NULL REFERENCES places(id),
  sort_order INTEGER NOT NULL,
  src TEXT NOT NULL,            -- public path, e.g. /places/place_shore_temple/1.jpg
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  license TEXT NOT NULL,
  license_url TEXT,
  source_url TEXT NOT NULL
);

-- Physical kiosk(s); routes start here
CREATE TABLE IF NOT EXISTS kiosks (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  full_name TEXT NOT NULL,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  notes TEXT
);

-- Real street routes from the kiosk to each place
CREATE TABLE IF NOT EXISTS kiosk_routes (
  id TEXT PRIMARY KEY,
  kiosk_id TEXT NOT NULL REFERENCES kiosks(id),
  place_id TEXT NOT NULL REFERENCES places(id),
  travel_mode TEXT NOT NULL,    -- walking | driving
  distance_meters INTEGER NOT NULL,
  duration_seconds INTEGER NOT NULL,
  geometry TEXT NOT NULL,       -- JSON [[lng,lat], ...]
  steps TEXT NOT NULL,          -- JSON [{text, distance}]
  provider TEXT NOT NULL,       -- osrm_openstreetmap | straight_line_estimate
  UNIQUE (kiosk_id, place_id, travel_mode)
);

-- Daily agenda. time_rule: "HH:MM" | "sunrise[+/-min]" | "sunset[+/-min]"
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  time_rule TEXT NOT NULL,
  days TEXT NOT NULL DEFAULT 'daily', -- "daily" or "mon,tue,..."
  icon TEXT NOT NULL,
  place_id TEXT REFERENCES places(id),
  description TEXT NOT NULL,
  start_date TEXT,              -- optional YYYY-MM-DD window
  end_date TEXT,
  is_active INTEGER NOT NULL DEFAULT 1
);
