"""/api/events — unified live feed (news + disasters + sports)."""

from datetime import datetime

from fastapi import APIRouter

from services.disaster_service import DisasterService
from services.gdelt_service import GDELTService
from services.sports_service import SportsService

router = APIRouter(prefix="/api/events", tags=["events"])


@router.get("/breaking")
async def breaking():
    """Most recent global high-attention events."""
    return await GDELTService().get_breaking_news()


@router.get("/feed")
async def feed(category: str = "all"):
    """Merged event feed for the mobile/desktop scrollable list."""
    gdelt = GDELTService()
    out: list[dict] = []

    if category in {"all", "politics", "conflict"}:
        for a in await gdelt.get_breaking_news():
            out.append({
                "id": a.get("url"),
                "category": "conflict" if "conflict" in (a.get("title") or "").lower() else "politics",
                "category_emoji": "⚠️" if "conflict" in (a.get("title") or "").lower() else "🏛️",
                "country_name": a.get("sourcecountry") or "",
                "country_code": (a.get("sourcecountry") or "")[:2].upper(),
                "title": a.get("title"),
                "url": a.get("url"),
                "source": a.get("domain"),
                "timestamp": a.get("seendate"),
            })

    if category in {"all", "disaster"}:
        all_disasters = await DisasterService().get_all_active()
        for code, items in all_disasters.items():
            for d in items[:5]:
                out.append({
                    "id": d.get("url") or d.get("title"),
                    "category": "disaster",
                    "category_emoji": "🌋",
                    "country_code": code,
                    "country_name": code,
                    "title": d.get("title"),
                    "url": d.get("url"),
                    "source": "USGS/NASA/NOAA",
                    "timestamp": datetime.utcnow().isoformat(),
                })

    if category in {"all", "sports"}:
        for s in (await SportsService().todays_events())[:10]:
            out.append({
                "id": s.get("idEvent"),
                "category": "sports",
                "category_emoji": "⚽",
                "country_code": (s.get("strCountry") or "")[:2].upper(),
                "country_name": s.get("strCountry"),
                "title": s.get("strEvent"),
                "url": None,
                "source": "TheSportsDB",
                "timestamp": s.get("strTimestamp"),
            })

    if category == "good_news":
        for a in await gdelt.get_good_news():
            out.append({
                "id": a.get("url"),
                "category": "good_news",
                "category_emoji": "🌱",
                "country_name": a.get("sourcecountry") or "",
                "country_code": (a.get("sourcecountry") or "")[:2].upper(),
                "title": a.get("title"),
                "url": a.get("url"),
                "source": a.get("domain"),
                "timestamp": a.get("seendate"),
            })

    return {"category": category, "items": out}
