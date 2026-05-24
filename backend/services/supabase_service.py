"""All Supabase persistence lives here.

The client is sync but each call is small enough that we keep the
async signatures for symmetry with the rest of the service layer.
"""

import os
from datetime import date, timedelta
from typing import Optional

from supabase import Client, create_client


class SupabaseService:
    _client: Optional[Client] = None

    def __init__(self):
        url = os.getenv("SUPABASE_URL")
        key = os.getenv("SUPABASE_KEY")
        if not url or not key:
            # Run without DB — endpoints will return graceful empty results
            self.client = None
            return
        if SupabaseService._client is None:
            SupabaseService._client = create_client(url, key)
        self.client = SupabaseService._client

    # ---------- pulse_history ----------

    async def upsert_pulse_snapshot(self, country_code: str, country_name: str,
                                    date: date, pulse_score: int, components: dict,
                                    avg_tone: float, num_articles: int, top_themes: list):
        if not self.client:
            return
        self.client.table("pulse_history").upsert({
            "country_code": country_code,
            "country_name": country_name,
            "date": str(date),
            "pulse_score": pulse_score,
            **components,
            "avg_tone": avg_tone,
            "num_articles": num_articles,
            "top_themes": top_themes,
        }).execute()

    async def get_pulse_history(self, country_code: str, days: int = 30) -> list:
        if not self.client:
            return []
        since = str(date.today() - timedelta(days=days))
        result = self.client.table("pulse_history") \
            .select("date, pulse_score, volume_score, tone_score, severity_score, disaster_score") \
            .eq("country_code", country_code) \
            .gte("date", since) \
            .order("date", desc=False) \
            .execute()
        return result.data or []

    async def get_snapshot_for_date(self, date_str: str) -> list:
        if not self.client:
            return []
        result = self.client.table("pulse_history") \
            .select("country_code, country_name, pulse_score, avg_tone, num_articles") \
            .eq("date", date_str) \
            .execute()
        return result.data or []

    async def get_top_countries_today(self, limit: int = 10) -> list:
        if not self.client:
            return []
        result = self.client.table("pulse_history") \
            .select("country_code, country_name, pulse_score") \
            .eq("date", str(date.today())) \
            .order("pulse_score", desc=True) \
            .limit(limit) \
            .execute()
        return result.data or []

    # ---------- briefing_cache ----------

    async def get_cached_briefing(self, country_code: str) -> Optional[dict]:
        if not self.client:
            return None
        result = self.client.table("briefing_cache") \
            .select("*") \
            .eq("country_code", country_code) \
            .eq("date", str(date.today())) \
            .execute()
        return result.data[0] if result.data else None

    async def cache_briefing(self, country_code: str, briefing_date: date, briefing: dict):
        if not self.client:
            return
        self.client.table("briefing_cache").upsert({
            "country_code": country_code,
            "date": str(briefing_date),
            **briefing,
        }).execute()

    # ---------- deep_dive_cache ----------

    async def get_cached_deep_dive(self, topic_key: str) -> Optional[dict]:
        if not self.client:
            return None
        result = self.client.table("deep_dive_cache") \
            .select("*") \
            .eq("topic_key", topic_key) \
            .execute()
        return result.data[0] if result.data else None

    async def cache_deep_dive(self, topic_key: str, country_code: str, topic: str,
                              analysis: str, timeline: list, key_players: list,
                              related_countries: list):
        if not self.client:
            return
        self.client.table("deep_dive_cache").upsert({
            "topic_key": topic_key,
            "country_code": country_code,
            "topic": topic,
            "full_analysis": analysis,
            "timeline": timeline,
            "key_players": key_players,
            "related_countries": related_countries,
        }).execute()

    # ---------- quiet_stories ----------

    async def get_quiet_stories(self, target_date: Optional[date] = None) -> list:
        if not self.client:
            return []
        target = target_date or date.today()
        result = self.client.table("quiet_stories") \
            .select("*") \
            .eq("date", str(target)) \
            .order("pulse_score", desc=True) \
            .limit(10) \
            .execute()
        return result.data or []

    async def save_quiet_story(self, story_date: date, story: dict, summary: str):
        if not self.client:
            return
        self.client.table("quiet_stories").upsert({
            "date": str(story_date),
            "country_code": story["country_code"],
            "country_name": story["country_name"],
            "pulse_score": story["pulse_score"],
            "coverage_deficit": story["coverage_deficit"],
            "summary": summary,
        }).execute()
