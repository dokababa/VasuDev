"""/api/deep-dive — in-depth analysis of a country/topic."""

from fastapi import APIRouter, HTTPException

from services.gdelt_service import GDELTService
from services.groq_service import GroqService
from services.pulse_service import PulseService
from services.supabase_service import SupabaseService
from utils.constants import COUNTRY_NAMES

router = APIRouter(prefix="/api/deep-dive", tags=["deep_dive"])


@router.get("/{country_code}")
async def deep_dive(country_code: str, topic: str | None = None):
    code = country_code.upper()
    if code not in COUNTRY_NAMES:
        raise HTTPException(status_code=404, detail="Unknown country code")

    country_name = COUNTRY_NAMES[code]
    actual_topic = topic or f"current situation in {country_name}"
    topic_key = f"{code}::{actual_topic.lower()[:150]}"

    supabase = SupabaseService()
    cached = await supabase.get_cached_deep_dive(topic_key)
    if cached:
        cached["cached"] = True
        return cached

    articles = await GDELTService().get_country_articles(code)
    history = await PulseService().get_history(code, 30)

    result = await GroqService().generate_deep_dive(
        topic=actual_topic,
        country=country_name,
        articles=articles,
        history=history,
    )

    await supabase.cache_deep_dive(
        topic_key=topic_key,
        country_code=code,
        topic=actual_topic,
        analysis=result["analysis"],
        timeline=result["timeline"],
        key_players=[],
        related_countries=[],
    )

    result["cached"] = False
    return result
