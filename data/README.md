# Mahabalipuram Dataset

This folder holds the **master tourism data** for version 1 of the chatbot.

## How data was collected (important)

We did **not** dump entire websites into the database.

Instead we:

1. Read public, authoritative pages (ASI, UNESCO, Wikivoyage, Incredible India).
2. Wrote our own short place descriptions for the app.
3. Saved coordinates and visitor facts where they were clearly published.
4. Marked fees/hours that can change as **verified_at** + source links (not permanent truth).
5. Stored every source in `content_sources` so we can re-check later.

## Files

| File | Purpose |
|------|---------|
| `../data/mahabalipuram.db` | SQLite database used by the Next.js app |
| `csv/*.csv` | Human-readable exports of the same tables |
| `../scripts/seed.ts` | Script that creates tables and inserts seed data |

## Re-seed the database

```bash
npm run db:seed
```

This recreates `data/mahabalipuram.db` from the seed script.
