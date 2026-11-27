# Mahabalipuram Tourism Guide — Kiosk & Mobile

A touch-friendly tourist guide for Mahabalipuram that works on a **kiosk/desktop
screen** and on **phones**. Four screens:

| Screen | URL | What it does |
|---|---|---|
| 1. Home / Event Agenda | `/` | Greeting from the guide character, live date/time/weather, **today's agenda (built automatically)**, 3 options |
| 2. Explore Hidden Spots | `/explore` | 13 photo cards, filters (Temples · Cave Temples · Rock Art · Views & Beach), search, bookmarks |
| 3. Place Details | `/place/[id]` | Photo gallery, guide speech bubble with **Listen** (read aloud), hours, walk time, difficulty, highlights, entry fee, Add to My Trip |
| 4. Directions | `/directions/[id]` | Real walking/driving route from the kiosk, step-by-step list, map, **Start Navigation** → QR code for the visitor's phone |
| extra | `/directions`, `/trip` | Pick a destination (nearest first); My Trip list |

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
# production
npm run build && npm start
```

**Kiosk mode** (for the touch screen at the desk): open `/?kiosk=1` once.
After 2 minutes without a touch it returns to Home and clears the last visitor's
saved places and trip. Turn off with `/?kiosk=0`. Phones are never reset.

## Languages

The globe button at the top of Home switches between **English, Tamil, Telugu, Hindi,
Malayalam, Marathi and Bengali**. The whole app follows it: screens, places, events,
walking directions and the AI guide's chat. Visitors can type or speak in that language,
and Mithra answers aloud in it.

- Translations: `src/lib/i18n/locales/<lang>.ts` (`msg` = screen + chat text,
  `content` = places / events / history by id, `lexicon` = words the chatbot recognises).
  English place text comes from the database.
- Voice: the device's built-in text-to-speech. For each language it picks the clearest
  female voice available (natural/neural voices first). If a device has no voice for a
  language, answers are shown as text and a note says so. To add voices: Windows →
  Settings › Time & language › Speech; Android → Google Speech Services voice data.
- Kiosk mode switches back to English after 2 idle minutes.
- Test: `node scripts/test-chat-i18n.mjs` (with `npm run dev` running).

## Where the data lives (edit → re-seed)

| What | File | Then run |
|---|---|---|
| Places (facts, hours, fees) | `scripts/seed.ts` | `npm run db:seed` |
| Filters, highlights, difficulty, guide's words | `scripts/content/guide-content.ts` | `npm run db:seed` |
| **Agenda events** | `data/content/events.json` | `npm run db:seed` |
| Kiosk location ("You are here") | `data/content/kiosk.json` | `npm run assets:fetch` then `npm run db:seed` |
| Which photos to use | `data/content/image-picks.json` | `npm run assets:fetch` then `npm run db:seed` |

Everything ends up in one SQLite file, `data/mahabalipuram.db`, and is exported to
`data/csv/*.csv` for review in Excel.

### How the agenda is calculated automatically
Each event in `events.json` has a **time rule**, not a fixed date:
- `"10:00"` – fixed clock time
- `"sunrise"`, `"sunset-75"` – the app calculates **today's real sunrise/sunset** for
  Mahabalipuram (NOAA solar formula, no internet needed) and adds/subtracts minutes
- `"days"` – `"daily"` or e.g. `["sat","sun"]`
- optional `start_date` / `end_date` – for festivals (e.g. the December dance festival)

The Home card then shows what is happening **Now**, what's **Next**, and greys out
what's done — recalculated every minute, always in India time.

### Where photos and routes come from
`npm run assets:fetch` downloads, once:
- **Photos** from Wikimedia Commons (free licences) into `public/places/…`, with
  author + licence shown under each photo.
- **Routes** from the kiosk to every place (walking + driving, turn-by-turn) from
  the free OSRM service on OpenStreetMap data → `data/generated/routes.json`.
  If routing fails for a place, a straight-line estimate is stored (shown dashed).

After that the app needs no API keys. Online-only extras: map tiles (OpenFreeMap)
and the weather (Open-Meteo); both fail gracefully.

## Code map

```
src/app/                    pages (one folder per screen)
src/components/kiosk/       UI pieces (AgendaCard, ExploreGrid, GuideBubble, RouteMap…)
src/lib/kiosk/data.ts       reads the SQLite database (cached)
src/lib/kiosk/agenda.ts     sunrise/sunset + agenda builder
public/guide/               the guide character (original SVG illustration)
scripts/                    seed + asset fetch + MapLibre worker copy
```
