"""Disaster/natural event aggregation across USGS + NASA EONET + NOAA.

All three are free, public, no API key required.
"""

from collections import defaultdict
from datetime import datetime, timedelta

import httpx

from utils.cache import TTLCache


class DisasterService:
    USGS_URL = "https://earthquake.usgs.gov/fdsnws/event/1/query"
    EONET_URL = "https://eonet.gsfc.nasa.gov/api/v3/events"
    NOAA_URL = "https://api.weather.gov/alerts/active"

    cache = TTLCache(ttl=1800)  # 30 min — disasters don't change minute to minute

    async def get_all_active(self) -> dict:
        """Return { country_code: [ {type, magnitude, lat, lon, title, ...} ] }."""
        cache_key = "active_disasters"
        if cached := self.cache.get(cache_key):
            return cached

        quakes, eonet, noaa = await self._gather()

        bucket: dict[str, list] = defaultdict(list)

        for q in quakes:
            country = self._reverse_geocode(q["lat"], q["lon"])
            if country:
                bucket[country].append(q)

        for e in eonet:
            country = self._reverse_geocode(e["lat"], e["lon"])
            if country:
                bucket[country].append(e)

        for alert in noaa:
            bucket["US"].append(alert)

        self.cache.set(cache_key, dict(bucket))
        return dict(bucket)

    async def _gather(self) -> tuple[list, list, list]:
        async with httpx.AsyncClient() as client:
            quakes_task = self._quakes(client)
            eonet_task = self._eonet(client)
            noaa_task = self._noaa(client)
            results = []
            for coro in (quakes_task, eonet_task, noaa_task):
                try:
                    results.append(await coro)
                except Exception as exc:  # noqa: BLE001
                    print(f"disaster source failed: {exc}")
                    results.append([])
            return results[0], results[1], results[2]

    async def _quakes(self, client: httpx.AsyncClient) -> list:
        start = (datetime.utcnow() - timedelta(days=1)).strftime("%Y-%m-%d")
        params = {
            "format": "geojson",
            "starttime": start,
            "minmagnitude": 4.5,
            "orderby": "time",
        }
        r = await client.get(self.USGS_URL, params=params, timeout=15)
        data = r.json()
        out = []
        for f in data.get("features", []):
            props = f.get("properties", {})
            geom = f.get("geometry", {}).get("coordinates", [0, 0, 0])
            out.append({
                "type": "earthquake",
                "magnitude": props.get("mag"),
                "title": props.get("title"),
                "url": props.get("url"),
                "time": props.get("time"),
                "lon": geom[0],
                "lat": geom[1],
            })
        return out

    async def _eonet(self, client: httpx.AsyncClient) -> list:
        params = {"status": "open", "limit": 100, "days": 7}
        r = await client.get(self.EONET_URL, params=params, timeout=15)
        data = r.json()
        out = []
        for e in data.get("events", []):
            categories = [c.get("title", "").lower() for c in e.get("categories", [])]
            geoms = e.get("geometry", [])
            if not geoms:
                continue
            latest = geoms[-1]
            coords = latest.get("coordinates", [0, 0])
            kind = "storm"
            for c in categories:
                if "volcano" in c:
                    kind = "volcano"
                elif "wildfire" in c or "fire" in c:
                    kind = "wildfire"
                elif "storm" in c or "cyclone" in c:
                    kind = "storm"
                elif "flood" in c:
                    kind = "flood"
            out.append({
                "type": kind,
                "title": e.get("title"),
                "url": (e.get("sources") or [{}])[0].get("url"),
                "lon": coords[0] if len(coords) > 0 else 0,
                "lat": coords[1] if len(coords) > 1 else 0,
            })
        return out

    async def _noaa(self, client: httpx.AsyncClient) -> list:
        try:
            r = await client.get(self.NOAA_URL, timeout=15,
                                 headers={"User-Agent": "VasuDev (contact@vasudev.app)"})
            data = r.json()
        except Exception:
            return []
        out = []
        for f in data.get("features", [])[:50]:
            props = f.get("properties", {})
            event = (props.get("event") or "").lower()
            kind = "storm"
            if "flood" in event:
                kind = "flood"
            elif "fire" in event:
                kind = "wildfire"
            out.append({
                "type": kind,
                "title": props.get("headline") or props.get("event"),
                "url": props.get("@id"),
            })
        return out

    @staticmethod
    def _reverse_geocode(lat: float, lon: float) -> str | None:
        """Very rough lat/lon → country code lookup.

        We deliberately keep this offline (no third-party geocoder) so the
        backend has no extra dependencies. Returns None when the bounding
        box is ambiguous (ocean, polar, contested regions).
        """
        if lat is None or lon is None:
            return None
        # Crude boxes for the most disaster-prone regions.
        boxes = [
            ("US", 24, 50, -125, -66),
            ("CA", 49, 70, -141, -52),
            ("MX", 14, 33, -118, -86),
            ("JP", 30, 46, 129, 146),
            ("PH", 5, 21, 117, 127),
            ("ID", -11, 6, 95, 141),
            ("CL", -56, -17, -76, -66),
            ("PE", -19, -0, -82, -68),
            ("IT", 35, 48, 6, 19),
            ("TR", 35, 43, 25, 45),
            ("GR", 34, 42, 19, 28),
            ("IN", 6, 36, 68, 98),
            ("CN", 18, 54, 73, 135),
            ("NZ", -48, -33, 165, 179),
            ("AU", -45, -10, 110, 155),
            ("RU", 41, 78, 19, 180),
        ]
        for code, lat_lo, lat_hi, lon_lo, lon_hi in boxes:
            if lat_lo <= lat <= lat_hi and lon_lo <= lon <= lon_hi:
                return code
        return None
