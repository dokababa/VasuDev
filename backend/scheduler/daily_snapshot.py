"""Daily cron — snapshot every country's pulse score to Supabase.

Run by Render cron or locally via:
    cd backend && python -m scheduler.daily_snapshot
"""

import asyncio
import os
import sys
from datetime import date
from pathlib import Path

# Allow running from anywhere — make sibling imports work
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from dotenv import load_dotenv  # noqa: E402

load_dotenv()

from services.disaster_service import DisasterService  # noqa: E402
from services.gdelt_service import GDELTService  # noqa: E402
from services.groq_service import GroqService  # noqa: E402
from services.pulse_service import PulseService  # noqa: E402
from services.supabase_service import SupabaseService  # noqa: E402


async def run_daily_snapshot():
    today = date.today()
    print(f"[snapshot] starting for {today}")

    gdelt = GDELTService()
    disasters = DisasterService()
    pulse_svc = PulseService()
    supabase = SupabaseService()
    groq = GroqService()

    all_gdelt_data = await gdelt.get_all_countries_daily_summary()
    active_disasters = await disasters.get_all_active()
    print(f"[snapshot] gdelt:{len(all_gdelt_data)} disasters:{sum(len(v) for v in active_disasters.values())}")

    today_scores: dict[str, dict] = {}
    for country_code, gdelt_data in all_gdelt_data.items():
        score = pulse_svc.calculate(country_code, gdelt_data, active_disasters)
        today_scores[country_code] = score
        try:
            await supabase.upsert_pulse_snapshot(
                country_code=country_code,
                country_name=gdelt_data["country_name"],
                date=today,
                pulse_score=score["total"],
                components=score["components"],
                avg_tone=gdelt_data.get("avg_tone", 0),
                num_articles=gdelt_data.get("num_articles", 0),
                top_themes=gdelt_data.get("top_themes", []),
            )
        except Exception as exc:  # noqa: BLE001
            print(f"[snapshot] upsert failed for {country_code}: {exc}")

    quiet = pulse_svc.find_quiet_stories(today_scores, all_gdelt_data)
    for story in quiet[:10]:
        try:
            summary = await groq.generate_quiet_story_brief(story)
            await supabase.save_quiet_story(today, story, summary)
        except Exception as exc:  # noqa: BLE001
            print(f"[snapshot] quiet story failed for {story['country_code']}: {exc}")

    top_20 = sorted(today_scores.items(), key=lambda x: x[1]["total"], reverse=True)[:20]
    for country_code, score in top_20:
        try:
            gdelt_data = all_gdelt_data[country_code]
            briefing = await groq.generate_country_briefing(
                country=gdelt_data["country_name"],
                country_code=country_code,
                articles=gdelt_data["articles"],
                pulse_score=score,
            )
            await supabase.cache_briefing(country_code, today, briefing)
        except Exception as exc:  # noqa: BLE001
            print(f"[snapshot] briefing failed for {country_code}: {exc}")

    print(f"[snapshot] done — {len(all_gdelt_data)} countries processed")


if __name__ == "__main__":
    asyncio.run(run_daily_snapshot())
