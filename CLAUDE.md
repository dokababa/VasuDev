# CLAUDE.md — Codebase Tour

A quick map of what lives where, for humans and for Claude Code.

## Philosophy

VasuDev exists to report on the world like family: honest, calm, multi-perspective.
Two rules you must not break:

1. **Every AI output passes through `apply_neutrality()`** before reaching a user.
2. **Every political topic shows multiple perspectives** — never collapse to one.

If you add a new AI endpoint, those two are non-negotiable.

---

## Backend (FastAPI)

```
backend/
├── main.py                       FastAPI app + CORS + router includes
├── routers/
│   ├── pulse.py                  /api/pulse/* — live + historical scores
│   ├── briefing.py               /api/briefing/{code} — cached Groq briefing
│   ├── chat.py                   /api/chat/ — Ask VasuDev
│   ├── events.py                 /api/events/* — unified feed
│   ├── deep_dive.py              /api/deep-dive/{code}
│   ├── quiet_stories.py          /api/quiet-stories/
│   └── good_news.py              /api/good-news/
├── services/
│   ├── gdelt_service.py          GDELT 2.0 — news data
│   ├── disaster_service.py       USGS + NASA EONET + NOAA
│   ├── sports_service.py         TheSportsDB
│   ├── groq_service.py           All LLM calls + 3-step briefing pipeline
│   ├── pulse_service.py          Pulse score algorithm + quiet-story detection
│   └── supabase_service.py       All database I/O
├── scheduler/
│   └── daily_snapshot.py         Cron entry — runs once a day, snapshots everything
└── utils/
    ├── cache.py                  Tiny in-memory TTL cache (used by services)
    ├── neutrality.py             Loaded-language filter
    └── constants.py              Launch date, category list, country code → name
```

### Pulse score formula

`pulse_service.calculate(country_code, gdelt_data, disaster_data)`

| Component | Range | Source |
|-----------|-------|--------|
| Volume    | 0-25  | today's articles vs 30-day baseline |
| Tone      | 0-30  | inverted GDELT AvgTone |
| Severity  | 0-25  | inverted Goldstein scale |
| Disasters | 0-20  | sum of active disaster weights |
| **Total** | 0-100 | bucketed into Quiet / Normal / Elevated / Significant / Critical |

### Caching strategy

- **GDELT / disaster API**: 15-30 min in-memory cache (`utils/cache.py`).
- **Briefings**: one row per `(country_code, date)` in `briefing_cache` — generated once a day by the snapshot job, lazily on first hit otherwise.
- **Deep dives**: cached by `topic_key`. Re-run them by deleting the row.

---

## Frontend (React PWA)

```
frontend/src/
├── App.jsx                       Routes + responsive shell (mobile vs desktop)
├── index.jsx + index.css         Entry + design system
├── pages/
│   ├── Home.jsx                  Desktop: map + sidebar
│   ├── Country.jsx               Deep-link to a country
│   ├── Topic.jsx                 Hosts DeepDivePanel
│   ├── Explore.jsx               Category-filtered feed
│   └── QuietStories.jsx          Underreported high-pulse countries
├── components/
│   ├── Header/                   Brand + global pulse + breaking ticker
│   ├── Map/                      WorldMap, MobileMapView, TimeMachine, markers
│   ├── Sidebar/                  CountryPanel (desktop) + MobileBottomSheet
│   ├── Feed/                     LiveFeed, FeedItem, CategoryFilter
│   ├── Chat/                     AskVasuDev + ChatMessage
│   ├── DeepDive/                 Long-form analysis + Timeline + RelatedEvents
│   └── Shared/                   PulseScore, LoadingSpinner, ErrorBoundary, ShareCard
├── hooks/                        usePulseData, useEvents, useGroq, useMediaQuery, useSupabase
├── store/
│   └── vasudevStore.js           Zustand — single global store
└── utils/                        colorScale, pulseLabel, shareCard, constants
```

### Responsive split

`useMediaQuery('(max-width: 767px)')` chooses between `<Home />` (desktop) and `<MobileApp />` (bottom-tabs).

Desktop: full map, click → right sidebar.
Mobile: mini map (40vh) + scrollable country list, click → bottom sheet.

### Empty-state handling (Time Machine)

The launch date constant is the same on both ends:

- Backend: `utils/constants.py` → `VASUDEV_LAUNCH_DATE = "2026-05-22"`
- Frontend: `utils/constants.js` → `VASUDEV_LAUNCH_DATE = new Date("2026-05-22")`

The `TimeMachine.jsx` and `PulseHistory.jsx` components both render explicit
"VasuDev launched on May 22 2026 — we're just getting started" messages
instead of broken charts.

---

## Conventions

- **Async by default** in the backend. Services use `httpx.AsyncClient`.
- **No comments explaining `what`** — let the code do that. Comments only when a
  reader couldn't guess the *why* (e.g. "GKG V1Locations sits at index 9").
- **Centroids, not GeoJSON.** We plot circles per country to keep the bundle <500KB.
  If you need shapes, drop a `world.geojson` into `frontend/public/` and swap
  `CircleMarker` for `GeoJSON` in `WorldMap.jsx`.
- **Neutrality first.** New AI endpoints must call `apply_neutrality()` before
  returning text.

---

## Adding a new feature

1. New API → add a router under `backend/routers/` and `include_router` it in `main.py`.
2. New AI call → add the prompt + Groq call to `groq_service.py`, always passing
   the result through `apply_neutrality()`.
3. New UI element → add a component under the matching folder. Reuse the design
   tokens from `index.css` (`#0a0a0f`, `#22c55e`, Syne/Inter/Space Mono).
4. New persisted data → add the table to `DEPLOY.md` step 2 and the CRUD
   methods to `supabase_service.py`.

Vasudhaiva Kutumbakam. Build something worthy of that.
