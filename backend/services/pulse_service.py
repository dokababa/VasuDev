"""Pulse Score (0-100) algorithm.

Components:
  Volume   0-25  — articles today vs 30d baseline
  Tone     0-30  — GDELT AvgTone, inverted (negative tone = higher score)
  Severity 0-25  — Goldstein scale, inverted
  Disasters 0-20 — sum of active disaster weights, capped
"""

from .supabase_service import SupabaseService


class PulseService:
    def calculate(self, country_code: str, gdelt_data: dict, disaster_data: dict) -> dict:
        # Volume
        articles_today = gdelt_data.get("num_articles", 0)
        baseline = gdelt_data.get("baseline_30d_articles", max(articles_today, 1))
        volume_ratio = min(articles_today / max(baseline, 1), 5)
        volume_score = (volume_ratio / 5) * 25

        # Tone (GDELT AvgTone roughly -10 to +10)
        avg_tone = gdelt_data.get("avg_tone", 0) or 0
        tone_normalized = max(0, min(1, (-avg_tone + 10) / 20))
        tone_score = tone_normalized * 30

        # Severity (Goldstein: -10 conflict to +10 cooperation)
        goldstein = gdelt_data.get("goldstein_scale", 0) or 0
        severity_normalized = max(0, min(1, (-goldstein + 10) / 20))
        severity_score = severity_normalized * 25

        # Disasters
        disaster_score = 0
        for d in disaster_data.get(country_code, []):
            if d["type"] == "earthquake":
                disaster_score += min((d.get("magnitude") or 0) * 2, 8)
            elif d["type"] in {"volcano", "wildfire"}:
                disaster_score += 6
            elif d["type"] in {"storm", "flood"}:
                disaster_score += 4
        disaster_score = min(disaster_score, 20)

        total = min(round(volume_score + tone_score + severity_score + disaster_score), 100)

        if total <= 20:
            color, label = "#22c55e", "Quiet"
        elif total <= 40:
            color, label = "#84cc16", "Normal"
        elif total <= 60:
            color, label = "#eab308", "Elevated"
        elif total <= 80:
            color, label = "#f97316", "Significant"
        else:
            color, label = "#ef4444", "Critical"

        return {
            "total": total,
            "color": color,
            "label": label,
            "components": {
                "volume_score": round(volume_score),
                "tone_score": round(tone_score),
                "severity_score": round(severity_score),
                "disaster_score": round(disaster_score),
            },
        }

    async def get_history(self, country_code: str, days: int = 30) -> list:
        return await SupabaseService().get_pulse_history(country_code, days)

    async def get_baseline(self, country_code: str) -> float:
        history = await SupabaseService().get_pulse_history(country_code, 30)
        if not history:
            return 50.0
        return sum(h["pulse_score"] for h in history) / len(history)

    def find_quiet_stories(self, today_scores: dict, gdelt_data: dict) -> list:
        """Countries with high pulse but low article volume = underreported."""
        all_articles = [d.get("num_articles", 0) for d in gdelt_data.values()] or [0]
        median_coverage = sorted(all_articles)[len(all_articles) // 2] or 1

        quiet = []
        for code, score in today_scores.items():
            articles = gdelt_data.get(code, {}).get("num_articles", 0)
            if score["total"] > 55 and articles < median_coverage * 0.25:
                coverage_deficit = round((1 - articles / median_coverage) * 100)
                quiet.append({
                    "country_code": code,
                    "country_name": gdelt_data[code]["country_name"],
                    "pulse_score": score["total"],
                    "coverage_deficit": coverage_deficit,
                    "events": gdelt_data[code].get("top_events", []),
                })
        return sorted(quiet, key=lambda x: x["pulse_score"] * x["coverage_deficit"], reverse=True)
