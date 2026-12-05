# OceanWatch

**Integrated platform for crowdsourced ocean hazard reporting and social media analytics.**
VTU mini project (BAI586), CMR Institute of Technology, Bengaluru.

Citizens report coastal hazards (high waves, storm surge, swell surge/Kallakkadal, coastal flooding, erosion, rip currents, abnormal sea behaviour, tsunami signs, oil spills) with a map pin and a photo. The platform also reads social media posts in English and seven Indian languages, combines both signals into hotspots on a live map, and lets officials verify reports and issue public alerts.

## Live demo

- **Site:** deployed on Vercel (see the repository's *About* panel for the URL)
- **Backend:** Supabase (Postgres, Auth, Storage, Edge Functions, pg_cron), region ap-south-1 (Mumbai)
- **Demo accounts** (password `demo1234`): `citizen@demo.in`, `official@demo.in`, `analyst@demo.in`

Open the yellow **Demo guide** for a five-step walkthrough: send a report, report without a connection, trigger a hazard event, verify and issue an alert, and spot rumours.

## Architecture

```
 Browser (Vercel static site: web/)
   │  HTML/CSS/JS · Leaflet map · Chart.js · service worker + offline report queue
   │  /api/*  ── Vercel rewrite ──►  Supabase Edge Function "api" (Deno, supabase/functions/api)
   │                                   ├─ Supabase Auth     sign-up, sign-in, session refresh
   │                                   ├─ Postgres ow_*     reports, social posts, alerts, profiles
   │                                   ├─ Storage ow-media  report photos and videos
   │                                   └─ engine.js         NLP · hotspot clustering · statistics
   └─ pg_cron (every 2 min) ─ pg_net ─► /api/internal/tick  simulated social feed, alert upkeep
```

| Folder | What it is |
|---|---|
| `web/` | The deployed frontend (Vercel project root). `static/client.js` talks to the API; `static/app.js` is the dashboard. |
| `supabase/functions/api/` | The API. `app.ts` routes and database access, `engine.js` the analytics engine, `data.js` the training corpus and gazetteer (generated from `server/app`). `dist/app.js` is the bundled module the deployed function imports. |
| `supabase/migrations/` | Database schema, row-level security, storage bucket and the pg_cron schedule. |
| `server/` | Reference implementation in Python (FastAPI + SQLite) with the pytest suite. Run it locally with `pip install -r requirements.txt && python run.py`. |
| `scripts/parity.mjs` | Checks that the JavaScript engine gives the same results as the Python engine. |

## Security model

- Browsers never talk to the database directly: every table has row-level security enabled with no policies, and only the Edge Function's service role can read or write.
- Passwords are handled by Supabase Auth. Protected routes verify the user's access token and role (citizen, official, analyst, admin).
- Officials verify reports and issue alerts; analysts can view the review queue and export data.
- The cron secret is generated inside the database and is not in this repository.

## Deploying your own copy

1. Create a Supabase project and apply the two migrations in `supabase/migrations/` (replace the project ref in the scheduler migration and in `web/vercel.json`).
2. Deploy the function: `supabase functions deploy api --no-verify-jwt`.
3. Seed demo data once: `select public.ow_call_api('/internal/seed');` in the SQL editor.
4. Import this repository into Vercel with **Root Directory** set to `web` and no build command.

## Tests

```bash
cd server && pip install -r requirements.txt && python -m pytest -q   # 16 API and NLP tests
cd .. && node scripts/parity.mjs <texts.json>                         # JS engine vs Python engine
```
