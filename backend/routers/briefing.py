"""/api/briefing routes — Groq-generated country briefings (cached)."""

import traceback
from datetime import date

from fastapi import APIRouter, HTTPException

from services.gdelt_service import GDELTService
from services.groq_service import GroqService
from services.supabase_service import SupabaseService
from utils.constants import COUNTRY_NAMES

router = APIRouter(prefix="/api/briefing", tags=["briefing"])


@router.get("/{country_code}")
async def get_briefing(country_code: str):
    code = country_code.upper()
    if code not in COUNTRY_NAMES:
        raise HTTPException(status_code=404, detail=f"Unknown country code: {code}")

    supabase = SupabaseService()

    # 1) Cache lookup (best-effort — never block the user on Supabase)
    try:
        cached = await supabase.get_cached_briefing(code)
        if cached:
            cached["cached"] = True
            return cached
    except Exception as exc:  # noqa: BLE001
        print(f"[briefing] cache lookup failed for {code}: {exc}")

    # 2) Live generate — articles + single Groq call
    try:
        articles = await GDELTService().get_country_articles(code)
    except Exception as exc:  # noqa: BLE001
        print(f"[briefing] GDELT failed for {code}: {exc}")
        articles = []

    try:
        briefing = await GroqService().generate_country_briefing(
            country=COUNTRY_NAMES[code],
            country_code=code,
            articles=articles,
        )
    except Exception as exc:  # noqa: BLE001
        print(f"[briefing] Groq failed for {code}: {exc}")
        traceback.print_exc()
        raise HTTPException(
            status_code=502,
            detail=f"AI briefing generation failed: {exc}. Check GROQ_API_KEY and try again.",
        )

    # 3) Persist (best-effort)
    try:
        await supabase.cache_briefing(code, date.today(), briefing)
    except Exception as exc:  # noqa: BLE001
        print(f"[briefing] Supabase cache write failed for {code}: {exc}")

    briefing["cached"] = False
    return briefing
