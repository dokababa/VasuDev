---
title: VasuDev
emoji: 🌍
colorFrom: green
colorTo: blue
sdk: docker
app_port: 8000
pinned: true
license: mit
short_description: Vasudhaiva Kutumbakam — The world is one family.
---

# VasuDev

> **Vasudhaiva Kutumbakam — The world is one family.**

VasuDev is a global news intelligence platform. A single page where anyone can:

- See what's happening anywhere in the world right now
- Read a fair, balanced briefing on any country with left + right + synthesis perspectives
- Ask freeform questions about world events
- Go deep on any conflict, country, or topic
- Watch how the world's pulse has changed over time
- Discover stories nobody else is covering

## Tech

| Layer | Choice |
|-------|--------|
| Frontend | React + Vite + Tailwind + Leaflet + Zustand |
| Backend | FastAPI (Python 3.11+) |
| Database | Supabase (PostgreSQL, free tier) |
| AI | Groq (Llama 3.3 70B / Llama 3.1 8B) |
| News data | GDELT 2.0 (free, no key) |
| Disasters | USGS + NASA EONET + NOAA (all free) |
| Sports | TheSportsDB (free tier) |
| Hosting | Vercel (frontend) + Render (backend) + Supabase (db) |

Total infra cost: **$0**.

## Project structure

```
vasudev/
├── README.md / DEPLOY.md / CLAUDE.md
├── backend/         FastAPI app + services + daily snapshot
└── frontend/        React PWA
```

See `CLAUDE.md` for a tour of the codebase and `DEPLOY.md` for setup.
