"""TheSportsDB free-tier integration.

Used for the optional Sports event layer on the feed.
"""

from datetime import date

import httpx

from utils.cache import TTLCache


class SportsService:
    # The "3" key is documented as the free public test key
    BASE_URL = "https://www.thesportsdb.com/api/v1/json/3"
    cache = TTLCache(ttl=600)

    async def todays_events(self, sport: str = "Soccer") -> list:
        cache_key = f"sports_{sport}_{date.today().isoformat()}"
        if cached := self.cache.get(cache_key):
            return cached

        url = f"{self.BASE_URL}/eventsday.php"
        params = {"d": date.today().isoformat(), "s": sport}
        async with httpx.AsyncClient() as client:
            try:
                r = await client.get(url, params=params, timeout=10)
                data = r.json()
            except Exception:
                return []

        events = data.get("events") or []
        self.cache.set(cache_key, events)
        return events
