"""GDELT 2.0 API integration.

GDELT is free, public, no API key required, and updates every 15 minutes.
Docs: https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/
"""

import asyncio
import csv
import io
import zipfile
from collections import defaultdict
from typing import Optional

import httpx

from utils.cache import TTLCache
from utils.constants import COUNTRY_NAMES


class GDELTService:
    BASE_URL = "https://api.gdeltproject.org/api/v2"
    GKG_LAST_UPDATE = "http://data.gdeltproject.org/gdeltv2/lastupdate.txt"

    # Match GDELT's own 15-minute refresh cycle
    cache = TTLCache(ttl=900)

    async def _get_json(self, url: str, params: dict) -> dict:
        async with httpx.AsyncClient() as client:
            r = await client.get(url, params=params, timeout=15)
            try:
                return r.json()
            except Exception:
                return {}

    async def get_country_articles(self, country: str, timespan: str = "24h") -> list:
        """Get recent articles about a country."""
        cache_key = f"articles_{country}_{timespan}"
        if cached := self.cache.get(cache_key):
            return cached

        url = f"{self.BASE_URL}/doc/doc"
        params = {
            "query": f"sourcecountry:{country} OR {country}",
            "mode": "artlist",
            "maxrecords": 25,
            "timespan": timespan,
            "sort": "HybridRel",
            "format": "json",
        }
        data = await self._get_json(url, params)
        articles = data.get("articles", [])
        self.cache.set(cache_key, articles)
        return articles

    async def get_country_tone(self, country: str, timespan: str = "30d") -> dict:
        """Tone timeline for a country."""
        url = f"{self.BASE_URL}/doc/doc"
        params = {
            "query": country,
            "mode": "timelinetone",
            "timespan": timespan,
            "format": "json",
        }
        return await self._get_json(url, params)

    async def get_all_countries_daily_summary(self) -> dict:
        """Pull the latest GKG file and aggregate by source country.

        Called by the daily snapshot job. Returns
            { "US": {country_name, num_articles, avg_tone, goldstein_scale,
                      top_themes, articles, top_events, country_name}, ... }
        """
        cache_key = "all_countries_daily_summary"
        if cached := self.cache.get(cache_key):
            return cached

        # The lastupdate file lists three URLs (export, mentions, gkg)
        async with httpx.AsyncClient() as client:
            try:
                r = await client.get(self.GKG_LAST_UPDATE, timeout=15)
                lines = r.text.strip().splitlines()
                gkg_url = next((ln.split()[-1] for ln in lines if "gkg" in ln.lower()), None)
                if not gkg_url:
                    return {}
                zip_bytes = (await client.get(gkg_url, timeout=60)).content
            except Exception as exc:  # noqa: BLE001
                print(f"GDELT fetch failed: {exc}")
                return {}

        try:
            zf = zipfile.ZipFile(io.BytesIO(zip_bytes))
            csv_name = zf.namelist()[0]
            with zf.open(csv_name) as fh:
                reader = csv.reader(io.TextIOWrapper(fh, encoding="utf-8", errors="ignore"), delimiter="\t")
                rows = list(reader)
        except Exception as exc:  # noqa: BLE001
            print(f"GDELT parse failed: {exc}")
            return {}

        # GKG schema columns we care about (positional, see GKG 2.0 docs):
        # 0 GKGRECORDID, 1 V21DATE, 4 V2SourceCommonName, 7 V1Locations,
        # 15 V15Tone, 9 V2Themes
        per_country = defaultdict(lambda: {
            "num_articles": 0,
            "tone_sum": 0.0,
            "themes": defaultdict(int),
            "articles": [],
        })

        for row in rows:
            if len(row) < 16:
                continue
            try:
                locations_field = row[9] if len(row) > 9 else ""
                themes_field = row[7] if len(row) > 7 else ""
                tone_field = row[15] if len(row) > 15 else ""
                source = row[3] if len(row) > 3 else ""
                title = row[4] if len(row) > 4 else ""
                url = row[5] if len(row) > 5 else ""
            except IndexError:
                continue

            country_codes = self._extract_country_codes(locations_field)
            if not country_codes:
                continue
            try:
                avg_tone = float(tone_field.split(",")[0]) if tone_field else 0.0
            except ValueError:
                avg_tone = 0.0

            themes = [t.split(",")[0] for t in themes_field.split(";") if t][:5]

            for code in country_codes:
                bucket = per_country[code]
                bucket["num_articles"] += 1
                bucket["tone_sum"] += avg_tone
                for t in themes:
                    bucket["themes"][t] += 1
                if len(bucket["articles"]) < 25 and title:
                    bucket["articles"].append({
                        "domain": source,
                        "title": title,
                        "url": url,
                        "tone": avg_tone,
                    })

        out = {}
        for code, agg in per_country.items():
            n = max(agg["num_articles"], 1)
            top_themes = sorted(agg["themes"].items(), key=lambda x: x[1], reverse=True)[:5]
            out[code] = {
                "country_code": code,
                "country_name": COUNTRY_NAMES.get(code, code),
                "num_articles": agg["num_articles"],
                "avg_tone": agg["tone_sum"] / n,
                "goldstein_scale": 0,  # GKG doesn't carry Goldstein directly
                "top_themes": [t[0] for t in top_themes],
                "articles": agg["articles"],
                "top_events": [a["title"] for a in agg["articles"][:5]],
            }

        self.cache.set(cache_key, out, ttl=3600)
        return out

    @staticmethod
    def _extract_country_codes(locations_field: str) -> set[str]:
        """GKG V1Locations is `;`-separated, each entry comma-separated.
        Country code (FIPS) sits at index 2 of each entry.
        """
        codes = set()
        for entry in locations_field.split(";"):
            parts = entry.split("#")
            if len(parts) < 4:
                continue
            country = parts[2].strip()
            if country and len(country) == 2:
                codes.add(country.upper())
        return codes

    async def get_breaking_news(self) -> list:
        """Last 2 hours of high-attention global events."""
        url = f"{self.BASE_URL}/doc/doc"
        params = {
            "query": "conflict OR disaster OR election OR crisis",
            "mode": "artlist",
            "maxrecords": 50,
            "timespan": "2h",
            "sort": "DateDesc",
            "format": "json",
        }
        data = await self._get_json(url, params)
        return data.get("articles", [])

    async def get_good_news(self, timespan: str = "24h") -> list:
        """Filter to genuinely positive global events."""
        url = f"{self.BASE_URL}/doc/doc"
        params = {
            "query": "cooperation OR agreement OR peace OR breakthrough OR recovery",
            "mode": "artlist",
            "maxrecords": 25,
            "timespan": timespan,
            "format": "json",
        }
        data = await self._get_json(url, params)
        articles = data.get("articles", [])
        return [a for a in articles if float(a.get("tone", 0) or 0) > 2]
