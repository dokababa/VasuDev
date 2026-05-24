"""/api/good-news — positive global events."""

from fastapi import APIRouter

from services.gdelt_service import GDELTService

router = APIRouter(prefix="/api/good-news", tags=["good_news"])


@router.get("/")
async def good_news(timespan: str = "24h"):
    items = await GDELTService().get_good_news(timespan)
    return {"timespan": timespan, "items": items}
