# OceanWatch

**Integrated platform for crowdsourced ocean hazard reporting and social media analytics.**

Citizens, fishers and volunteers report what they see on the coast (high waves, storm surge, swell surge/Kallakkadal, coastal flooding, erosion, rip currents, abnormal sea behaviour, tsunami signs, oil spills) with a map pin and a photo or video. The platform also listens to social media, reads posts in English and seven Indian languages, and combines both signals into hotspots on a live map. Officials verify reports and turn hotspots into public alerts.

Built for the Indian coastline (incl. Andaman & Nicobar and Lakshadweep), in the spirit of the INCOIS early-warning workflow.

---

## Features

| Area | What it does |
|---|---|
| **Citizen reporting** | Hazard type, severity 1–5, map pin or GPS, time observed, description, photo/video upload. Form in English, Hindi and Tamil. |
| **Offline-first** | A service worker caches the app shell; reports made offline (or before signing in) are queued on the device, including a compressed photo, and sync automatically when the connection returns. Each report carries a client ID so re-syncs never create duplicates. |
| **Roles** | Citizen, official, analyst, admin. Officials verify/reject reports and issue alerts; analysts see the review queue, analytics and exports. |
| **Reporter credibility** | Starts at 50 %; +5 % per verified report, −10 % per rejected one. Credibility weights a report's influence on hotspots. |
| **Social media NLP** | Language detection by script; hazard classification (Naive Bayes + keyword boosting, trained on a multilingual seed corpus); distress/calm tone; urgency; rumour/misinformation risk; place extraction from a 41-place coastal gazetteer; trending terms and hashtags. |
| **Hotspot detection** | Weighted DBSCAN over citizen reports and geolocated posts (verified reports count double; rumour-risk posts are discounted; reach boosts weight). Each hotspot gets a level — watch, warning or alert — and a dominant hazard. |
| **Alerts** | Warning/alert-level hotspots are auto-drafted into alerts. Officials issue, discard or write their own; issued alerts appear on the public map and in the alert band. Alerts expire automatically. |
| **Dashboard** | Live map on a bundled coast chart that needs no API key (reports, posts, heat layer, hotspot rings, alert areas), situation panel, social analytics (mentions per hour, hazard mix, tone, languages, trending terms), searchable feed, a "check a post" analyser, review queue. Refreshes every 20 s. |
| **Data out** | CSV and GeoJSON export of reports for GIS tools (QGIS, ArcGIS). Full REST API with OpenAPI docs at `/docs`. |
| **Live sources** | Built-in simulated stream for demos; an X (Twitter) API v2 connector that switches on with a bearer token; a generic ingest endpoint any other connector can push to. |

## Quick start

Needs Python 3.10+.

```bash
cd oceanwatch
python -m venv .venv
# Windows: .venv\Scripts\activate      macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python run.py
```

Open **http://localhost:8000**. On first start the database is seeded with demo accounts, ~45 citizen reports and 36 hours of social media history; a simulated stream then adds new posts every 20 seconds.

**Demo accounts** (password `demo1234`): `citizen@demo.in`, `official@demo.in`, `analyst@demo.in`. The sign-in dialog has one-click buttons for each.

API docs: **http://localhost:8000/docs**

To start fresh, stop the server and delete `oceanwatch.db*`.

### Run the tests

```bash
python -m pytest -q
```

## A five-minute demo

1. **Situation map** — the red band shows the storm-surge alert already issued for Odisha. Hotspots on the right are ranked by score; click one to fly to it. Toggle *Social posts* to see individual posts.
2. **Report a hazard** — switch the form to हिन्दी or தமிழ், pick a hazard, tap the map, add a photo, send. Turn your network off (browser dev tools → Offline) and send another: it is queued, and the header shows it waiting. Turn the network back on and it syncs.
3. **Sign in as the official** → **Review**. Verify or reject reports (the reporter's credibility changes). Issue one of the auto-drafted alerts and watch it appear in the alert band and on the map.
4. **Social signals** — filter to *Possible rumours only* to see posts like "NASA says a 100 feet tsunami…". Paste your own text into *Check a post*.

## Architecture

```
            ┌──────────────── browser (static/) ────────────────┐
            │  Leaflet map · Chart.js · offline queue · SW cache │
            └───────────────▲───────────────────────┬───────────┘
                            │ JSON / multipart      │
┌───────────────────────────┴───────────────────────▼──────────────────────────┐
│ FastAPI  app/main.py                                                         │
│   auth.py      PBKDF2 passwords, bearer tokens, role checks                  │
│   nlp.py       language · hazard classifier · tone · urgency · rumour · place│
│   analytics.py ingestion · weighted DBSCAN hotspots · stats · auto-alerts    │
│   simulator.py synthetic multilingual stream   connectors.py  X API v2        │
│   db.py        SQLite (WAL)                     gazetteer.py  coastal places  │
└──────────────────────────────────────────────────────────────────────────────┘
```

No ML framework, GIS server or message queue is required: everything runs from one Python process with SQLite, so it starts on a laptop. The modules are separated so each piece can be swapped for production infrastructure (see below).

### Project layout

```
app/
  main.py           API routes, background stream, static hosting
  config.py         environment settings
  db.py             schema and query helpers
  auth.py           accounts, sessions, roles
  nlp.py            text analytics pipeline
  training_data.py  labelled multilingual corpus + hazard keywords
  gazetteer.py      coastal place names (with native-script aliases)
  analytics.py      ingestion, hotspots, statistics, alert drafting
  simulator.py      demo social stream
  connectors.py     X (Twitter) live connector
  seed.py           demo data
static/             index.html, app.js, styles.css, sw.js, vendor/ (Leaflet, Chart.js, fonts)
scripts/push_posts.py  example external connector
tests/test_api.py      API and NLP tests
```

## API overview

| Method & path | Who | Purpose |
|---|---|---|
| `POST /api/auth/register` · `/login` · `/logout`, `GET /api/auth/me` | anyone | Accounts and sessions |
| `POST /api/reports` (multipart) | signed in | Submit a report (`hazard_type, severity, lat, lon, description, observed_at, client_id, media`) |
| `GET /api/reports` | public | List reports (`hours, status, hazard_type, mine`) |
| `POST /api/reports/{id}/review` | official | `{"status": "verified" \| "rejected", "note"}` |
| `GET /api/social/posts` | public | Analysed posts (`hours, hazard_type, min_relevance, rumours_only, place`) |
| `POST /api/social/ingest` | staff or `X-Ingest-Key` | Push raw posts from any connector |
| `POST /api/social/analyse` | public | Run the NLP pipeline on one text |
| `POST /api/social/simulate` | staff | Add simulated posts |
| `GET /api/hotspots` · `/api/stats` · `/api/heatmap` | public | Analytics |
| `GET /api/alerts`, `POST /api/alerts`, `POST /api/alerts/{id}/issue\|cancel` | public / official | Alerts |
| `GET /api/export/reports.csv` · `.geojson` | staff | Data export |

## Configuration

| Variable | Default | Meaning |
|---|---|---|
| `OCEANWATCH_DB` | `./oceanwatch.db` | SQLite file |
| `OCEANWATCH_UPLOADS` | `./uploads` | Where report photos/videos are stored |
| `OCEANWATCH_SEED_DEMO` | `1` | Seed demo data into an empty database |
| `OCEANWATCH_SIMULATE_STREAM` | `1` | Generate simulated posts in the background |
| `OCEANWATCH_SIMULATE_INTERVAL` | `20` | Seconds between simulated batches |
| `OCEANWATCH_HOTSPOT_EPS_KM` | `30` | Clustering radius |
| `OCEANWATCH_HOTSPOT_MIN_WEIGHT` | `3.0` | Weight needed to form a hotspot |
| `OCEANWATCH_AUTO_ALERT_SCORE` | `12.0` | Score at which a hotspot becomes a *warning* (×1.5 with a verified report → *alert*) |
| `OCEANWATCH_INGEST_KEY` | – | Shared secret for `POST /api/social/ingest` |
| `X_BEARER_TOKEN` | – | Enables the X (Twitter) recent-search connector (polled every ~5 min) |
| `OCEANWATCH_MAX_UPLOAD_BYTES` | 8 MB | Attachment size limit |

## How the analytics work

**Hazard classifier.** A multinomial Naive Bayes over word unigrams and bigrams, trained at start-up on `training_data.py` (~110 labelled posts across English, romanised Hindi, Hindi, Tamil, Malayalam, Bengali, Telugu, Kannada and Odia). A curated list of strong hazard terms per class adds a fixed bonus, which keeps it reliable with a small corpus. *Relevance* is 1 − P(not a hazard). Add labelled posts to the corpus to improve it.

**Tone, urgency, rumour risk.** Lexicon and rule based: distress vs calm words in several languages; urgency from words like *help/SOS/trapped/मदद/உதவி* plus exclamation and capitals; rumour risk from phrases such as "forward this", "NASA says", implausible wave heights, and missing location.

**Hotspots.** Every report and geolocated post becomes a weighted point:
- report: `severity/3 × (0.5 + reporter credibility) × (2 if verified)`; rejected reports are ignored
- post: `0.5 × relevance × (1 − rumour risk) × (1 + log10(1 + likes + 2·shares))`

Points are merged into ~2 km cells, then clustered with weighted DBSCAN (radius 30 km). The cluster's total weight is its score.

## Known limitations and how to take it further

- **Classifier accuracy** is good on the hazard vocabulary it knows but is not a trained deep model. For production, fine-tune a multilingual transformer (e.g. IndicBERT or MuRIL) on labelled posts and replace `HazardClassifier` — the rest of the pipeline only needs `classify(text)`.
- **Live social feeds**: only X is wired in, and it needs a paid API tier; it has not been exercised against the live API in this build. Other platforms can push to `/api/social/ingest` (see `scripts/push_posts.py`).
- **Base map**: the default coast chart is bundled (Natural Earth coastline, public domain), so the map needs no API key and works offline. The optional street map uses OpenStreetMap's public tiles (no key, but needs internet).
- **Scale**: SQLite and in-process clustering comfortably handle tens of thousands of posts a day. For national scale, move to PostgreSQL + PostGIS, run clustering as a scheduled job, and put ingestion behind a queue.
- **Notifications**: issued alerts appear in the app; SMS/push/IVR delivery (e.g. via the national CAP alerting system) is not included.
- **Security**: tokens are bearer tokens in local storage; serve behind HTTPS and add rate limiting before public deployment.
