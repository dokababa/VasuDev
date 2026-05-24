# VasuDev — Deploy Guide

End-to-end setup from clone to "live in a browser."

---

## 0. Prerequisites

- Python 3.11+
- Node 18+
- A free Supabase account (https://supabase.com)
- A free Groq account (https://console.groq.com)

---

## 1. Get the code

```bash
git clone https://github.com/<you>/vasudev.git
cd vasudev
```

---

## 2. Provision Supabase

1. Create a new Supabase project. Note the `Project URL` and the `anon` API key.
2. Open the SQL Editor in the Supabase dashboard and run:

```sql
CREATE TABLE pulse_history (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    country_code CHAR(2) NOT NULL,
    country_name VARCHAR(100) NOT NULL,
    date DATE NOT NULL,
    pulse_score INTEGER NOT NULL CHECK (pulse_score BETWEEN 0 AND 100),
    volume_score INTEGER,
    tone_score INTEGER,
    severity_score INTEGER,
    disaster_score INTEGER,
    avg_tone DECIMAL(5,2),
    num_articles INTEGER,
    top_themes TEXT[],
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(country_code, date)
);

CREATE TABLE briefing_cache (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    country_code CHAR(2) NOT NULL,
    date DATE NOT NULL,
    facts TEXT NOT NULL,
    left_perspective TEXT NOT NULL,
    right_perspective TEXT NOT NULL,
    synthesis TEXT NOT NULL,
    context TEXT NOT NULL,
    what_to_watch TEXT NOT NULL,
    sources JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(country_code, date)
);

CREATE TABLE deep_dive_cache (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    topic_key VARCHAR(200) NOT NULL UNIQUE,
    country_code CHAR(2),
    topic TEXT NOT NULL,
    full_analysis TEXT NOT NULL,
    timeline JSONB,
    key_players JSONB,
    related_countries TEXT[],
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE quiet_stories (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    date DATE NOT NULL,
    country_code CHAR(2) NOT NULL,
    country_name VARCHAR(100) NOT NULL,
    pulse_score INTEGER NOT NULL,
    coverage_deficit INTEGER NOT NULL,
    summary TEXT NOT NULL,
    why_ignored TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(date, country_code)
);

CREATE INDEX idx_pulse_history_country ON pulse_history(country_code);
CREATE INDEX idx_pulse_history_date ON pulse_history(date DESC);
CREATE INDEX idx_briefing_cache_country_date ON briefing_cache(country_code, date);
```

---

## 3. Backend — local

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your GROQ_API_KEY, SUPABASE_URL, SUPABASE_KEY
uvicorn main:app --reload --port 8000
```

Visit http://localhost:8000 — you should see the VasuDev tagline JSON.

---

## 4. Frontend — local

```bash
cd ../frontend
npm install
npm run dev
```

Visit http://localhost:3000 — Vite proxies `/api/*` to the backend automatically.

---

## 5. First daily snapshot

The historical map + charts need at least one snapshot to exist. Run:

```bash
cd backend
python -m scheduler.daily_snapshot
```

This will:
1. Pull the latest GDELT GKG file
2. Pull active disasters from USGS / NASA / NOAA
3. Compute a pulse score per country
4. Persist to `pulse_history`
5. Pre-generate briefings for the top 20 highest-pulse countries
6. Save up to 10 quiet stories

You can rerun it any time — it upserts on `(country_code, date)`.

---

## 6. Deploy frontend → Vercel

```bash
cd frontend
npm install -g vercel
vercel
# Set env var in Vercel dashboard:
#   VITE_API_BASE = https://<your-backend>.onrender.com/api
```

Build command: `npm run build`. Output directory: `dist`.

---

## 7. Deploy backend → Render

1. Push your repo to GitHub.
2. Render dashboard → **New Web Service** → connect repo.
3. Settings:
   - Root directory: `backend`
   - Build command: `pip install -r requirements.txt`
   - Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
4. Environment variables:
   - `GROQ_API_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_KEY`
   - `FRONTEND_URL` = your Vercel URL

---

## 8. Cron the daily snapshot → Render

1. Render dashboard → **New Cron Job**.
2. Same repo, root directory `backend`.
3. Build command: `pip install -r requirements.txt`
4. Command: `python -m scheduler.daily_snapshot`
5. Schedule: `45 23 * * *` (daily at 23:45 UTC)
6. Add the same three env vars.

---

## 9. Verify

- `GET https://<backend>/health` → `{"status": "healthy"}`
- `GET https://<backend>/api/pulse/current` → list of country pulse scores
- Front page should render the live world map within ~2s

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| Empty map | GDELT GKG fetch failed | Re-run `python -m scheduler.daily_snapshot` and check logs |
| `[VasuDev AI offline]` | `GROQ_API_KEY` missing | Add to `.env` / Render env |
| 500 on `/api/briefing/...` | Supabase table missing | Re-run step 2 SQL |
| Time Machine always says "no_data" | Snapshot job has never run | See step 5 |
| Tiles look broken | CartoDB tile server | Try `light` / `satellite` toggle |

Vasudhaiva Kutumbakam.
