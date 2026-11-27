# Dataset collection process (simple explanation)

## What we are doing in this step

Before building chat screens and trip buttons, we collect the **facts the app will use**:

- places to visit
- history topics
- local experiences
- chat question types
- rough travel distances between places
- where each fact came from

All of that is stored in **SQLite** (one file database) that Next.js can read.

---

## Step-by-step process

### Step 1 — Decide what to collect
For Mahabalipuram MVP we collect:

1. Destination info (Mahabalipuram)
2. Attractions (Shore Temple, Pancha Rathas, etc.)
3. History articles
4. Local experiences (food, shopping, artisans, activities)
5. Chat intents (supported questions)
6. Route estimates between places
7. Source links for verification

### Step 2 — Collect from trusted public sources
We read official / public pages such as:

- ASI (Archaeological Survey of India)
- UNESCO World Heritage
- Wikivoyage / Wikipedia (coordinates and visitor orientation)
- Incredible India / Ministry of Culture

**Important:** we do **not** paste whole websites into the app.  
We write short original descriptions for the chatbot and keep source links.

### Step 3 — Clean and standardize
For every place we store the same fields:

- name, category, short + detailed description
- latitude / longitude
- estimated visit time
- opening hours JSON (or “not verified”)
- entry fee JSON (or “not verified”)
- heritage complex group (so nearby caves are not treated as far-apart stops)

### Step 4 — Store in SQLite
Running:

```bash
npm run db:seed
```

creates:

- `data/mahabalipuram.db` → used by the app
- `data/csv/*.csv` → easy for you to open in Excel and review

### Step 5 — Review
Open the CSV files and check:

- Are place names correct?
- Are visit times reasonable?
- Do you want more/fewer places?
- Any fee/hour note that should say “not verified”?

### Step 6 — Later upgrades
After this dataset is approved:

1. Backend APIs to read places / chat / trip plans
2. Mobile UI with the 4 buttons
3. Optional Google Routes API to replace estimated distances with real walking/driving times

---

## Google Maps — needed now?

| Need now? | What |
|-----------|------|
| No | Place names, history, chat answers, experiences |
| Later (optional) | Real road distances and “Open Navigation” |
| Now (temporary) | Straight-line distance estimates stored in `routes` with provider `haversine_estimate` |

So version 1 can work without Google billing first. When you are ready, we replace estimates with Google Routes / Distance Matrix.

---

## Tech choices for this project

| Layer | Choice |
|-------|--------|
| App | Next.js |
| Database | SQLite via `sql.js` (`data/mahabalipuram.db`) |
| Seed script | `scripts/seed.ts` |
| Review files | `data/csv/` |

PostgreSQL from the original blueprint is postponed. SQLite is simpler for MVP on one VPS / local machine.
