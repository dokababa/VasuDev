"""/api/quiet-stories — underreported high-pulse countries."""

from datetime import date

from fastapi import APIRouter

from services.supabase_service import SupabaseService

router = APIRouter(prefix="/api/quiet-stories", tags=["quiet_stories"])


@router.get("/")
async def list_quiet_stories(target_date: str | None = None):
    target = date.fromisoformat(target_date) if target_date else None
    return await SupabaseService().get_quiet_stories(target)
