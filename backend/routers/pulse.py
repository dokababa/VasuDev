"""/api/pulse routes — live + historical pulse scores."""

from datetime import date

from fastapi import APIRouter, HTTPException

from services.disaster_service import DisasterService
from services.gdelt_service import GDELTService
from services.pulse_service import PulseService
from services.supabase_service import SupabaseService
from utils.constants import VASUDEV_LAUNCH_DATE

router = APIRouter(prefix="/api/pulse", tags=["pulse"])


@router.get("/current")
async def get_current_pulse():
    """All country pulse scores computed live."""
    gdelt = GDELTService()
    disasters = DisasterService()
    pulse_svc = PulseService()

    gdelt_data = await gdelt.get_all_countries_daily_summary()
    disaster_data = await disasters.get_all_active()

    scores = {}
    for code, data in gdelt_data.items():
        s = pulse_svc.calculate(code, data, disaster_data)
        scores[code] = {
            "country_code": code,
            "country_name": data["country_name"],
            "pulse_score": s["total"],
            "color": s["color"],
            "label": s["label"],
            "components": s["components"],
            "num_articles": data.get("num_articles", 0),
            "avg_tone": data.get("avg_tone", 0),
        }
    return {"date": str(date.today()), "data": list(scores.values())}


@router.get("/history/{country_code}")
async def get_pulse_history(country_code: str, days: int = 30):
    """Last `days` of pulse scores for one country."""
    return await PulseService().get_history(country_code.upper(), days)


@router.get("/snapshot/{date_str}")
async def get_historical_snapshot(date_str: str):
    """Pulse map for any specific date (Time Machine)."""
    try:
        requested = date.fromisoformat(date_str)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD.")

    launch = date.fromisoformat(VASUDEV_LAUNCH_DATE)
    if requested < launch:
        return {
            "status": "before_launch",
            "message": f"VasuDev launched on {VASUDEV_LAUNCH_DATE}. No data exists before this date.",
            "launch_date": VASUDEV_LAUNCH_DATE,
            "countries_with_data": 0,
            "data": [],
        }

    snapshot = await SupabaseService().get_snapshot_for_date(date_str)
    if not snapshot:
        return {
            "status": "no_data",
            "message": f"No snapshot found for {date_str}. Data may still be processing.",
            "launch_date": VASUDEV_LAUNCH_DATE,
            "countries_with_data": 0,
            "data": [],
        }

    return {
        "status": "ok",
        "date": date_str,
        "countries_with_data": len(snapshot),
        "data": snapshot,
    }


@router.get("/top")
async def get_top_countries(limit: int = 10):
    """Highest pulse countries today (from Supabase snapshot)."""
    return await SupabaseService().get_top_countries_today(limit)


@router.get("/global")
async def get_global_pulse():
    """Single number — average of today's snapshot, weighted by article volume."""
    snapshot = await SupabaseService().get_snapshot_for_date(str(date.today()))
    if not snapshot:
        # Fall back to live calc if today's snapshot hasn't been saved yet
        live = await get_current_pulse()
        snapshot = live["data"]

    total_weight = 0
    weighted_sum = 0
    for row in snapshot:
        w = max(row.get("num_articles", 1) or 1, 1)
        weighted_sum += row["pulse_score"] * w
        total_weight += w
    avg = round(weighted_sum / total_weight) if total_weight else 0
    return {"global_pulse": avg, "date": str(date.today()), "countries": len(snapshot)}
