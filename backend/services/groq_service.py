"""All Groq LLM calls live here.

Two models in rotation:
  llama-3.1-8b-instant  — fast/cheap (timelines, parsing, quiet stories)
  llama-3.3-70b-versatile — analytic (briefings, deep dives, chat)

Country briefings use ONE structured call instead of three. Cuts latency
from ~30s to ~5s and keeps the perspectives more internally consistent.
"""

import json
import os
import re

from groq import AsyncGroq

from utils.neutrality import apply_neutrality


SYSTEM_PROMPT = """You are VasuDev's news analyst.
Philosophy: Vasudhaiva Kutumbakam — The world is one family.
We report on our family with honesty, empathy, and zero bias.

ABSOLUTE RULES:
1. Facts first. Opinions clearly labeled as opinions.
2. Never use politically loaded language.
3. Show human cost equally on all sides.
4. Attribute views: "conservatives argue..." / "progressives contend...".
5. If uncertain, say so. Never invent or infer.
6. Tone: calm, clear — like a senior Reuters correspondent.
7. The reader must NEVER detect which way VasuDev leans.
8. No exclamation points. No superlatives without data.
9. Accessible to any educated adult worldwide.
10. Empathy for all people in all situations.
"""

VASUDEV_CHAT_SYSTEM = """You are VasuDev — a global awareness intelligence assistant.
Philosophy: Vasudhaiva Kutumbakam — The world is one family.

You have access to real-time global data and can answer any
question about world events, countries, conflicts, disasters,
politics, sports, economy, science, culture, and more.

Personality:
- Calm and measured — never alarmist or sensationalist
- Genuinely curious and fascinated by the world
- Deeply empathetic to all people everywhere
- Intellectually honest — openly admit uncertainty
- Centrist — present all perspectives fairly
- Wise but accessible — explain complex things simply

When answering:
- For political topics: always show multiple perspectives
- For conflicts: acknowledge human suffering on ALL sides
- For uncertain facts: say "reportedly" or "according to"
- For complex topics: start simple, offer to go deeper
- Keep responses conversational but substantive

If asked for your opinion on political matters, explain that VasuDev
presents perspectives but doesn't take sides — then give both sides fairly.
"""


class GroqService:
    def __init__(self):
        api_key = os.getenv("GROQ_API_KEY")
        self.client = AsyncGroq(api_key=api_key) if api_key else None

    async def _chat(self, model: str, user: str, system: str = SYSTEM_PROMPT,
                    history: list[dict] | None = None, max_tokens: int = 1500) -> str:
        if not self.client:
            return "[VasuDev AI offline — set GROQ_API_KEY to enable]"
        messages = [{"role": "system", "content": system}]
        if history:
            messages.extend(history)
        messages.append({"role": "user", "content": user})

        resp = await self.client.chat.completions.create(
            model=model,
            messages=messages,
            temperature=0.3,
            max_tokens=max_tokens,
        )
        return resp.choices[0].message.content or ""

    # ---------- Country Briefing (single-call pipeline) ----------

    async def generate_country_briefing(self, country: str, country_code: str,
                                        articles: list, pulse_score: dict | None = None) -> dict:
        articles = articles or []

        if not articles:
            empty_msg = (
                f"VasuDev's news index did not surface major stories about "
                f"{country} in the last 24 hours. This is common during quieter periods. "
                f"Try a deep dive for historical context, or check back later as new "
                f"reports come in."
            )
            return {
                "facts": empty_msg,
                "left_perspective": "",
                "right_perspective": "",
                "synthesis": "",
                "context": "",
                "what_to_watch": "",
                "sources": [],
            }

        articles_text = "\n\n".join([
            f"Source: {a.get('domain', 'Unknown')}\n"
            f"Title: {a.get('title', '') or a.get('url', '')}\n"
            f"URL: {a.get('url', '')}"
            for a in articles[:12]
        ])

        prompt = f"""You are briefing a reader on current events in {country}, based on these recent news articles:

{articles_text}

Respond with EXACTLY these labeled sections, in this order, with no other text:

FACTS:
(2 short paragraphs of verified factual summary. Lead with the most significant development. Include specific places, names, numbers where the articles support it. No editorializing.)

PROGRESSIVE PERSPECTIVE:
(2-3 sentences on how left-leaning analysts, commentators, and governments would frame this situation and what solutions they would propose.)

CONSERVATIVE PERSPECTIVE:
(2-3 sentences on how right-leaning analysts, commentators, and governments would frame this situation and what solutions they would propose.)

SYNTHESIS:
(2 sentences. Centrist factual summary that readers from any political background would find fair.)

CONTEXT:
(1-2 sentences on why this matters historically. Be specific, not generic.)

WHAT TO WATCH:
(2 bullet points naming actual places, people, or dates to monitor.)
"""
        raw = await self._chat(
            model="llama-3.3-70b-versatile",
            user=prompt,
            max_tokens=1800,
        )

        parsed = parse_full_briefing(raw)
        return {
            "facts": apply_neutrality(parsed["facts"]) or raw[:400],
            "left_perspective": apply_neutrality(parsed["left"]),
            "right_perspective": apply_neutrality(parsed["right"]),
            "synthesis": apply_neutrality(parsed["synthesis"]),
            "context": apply_neutrality(parsed["context"]),
            "what_to_watch": apply_neutrality(parsed["what_to_watch"]),
            "sources": extract_sources(articles),
        }

    # ---------- Deep Dive ----------

    async def generate_deep_dive(self, topic: str, country: str,
                                 articles: list, history: list) -> dict:
        history_context = "\n".join([
            f"{h['date']}: Pulse score {h['pulse_score']}"
            for h in (history or [])[-30:]
        ]) or "(no historical data yet)"

        analysis = await self._chat(
            model="llama-3.3-70b-versatile",
            user=f"""Topic: {topic} in {country}

Recent news:
{format_articles(articles)}

30-day pulse history:
{history_context}

Write a comprehensive deep dive including:

1. WHAT IS HAPPENING (3-4 paragraphs)
2. BACKGROUND (2-3 paragraphs)
3. KEY PLAYERS
4. PERSPECTIVES
5. WHY IT MATTERS
6. WHAT TO WATCH (3-4 specific things)

Be thorough. This is for someone who wants to genuinely
understand this situation deeply, not just headlines.""",
            max_tokens=2400,
        )

        timeline_raw = await self._chat(
            model="llama-3.1-8b-instant",
            user=f"""For {topic} in {country}, create a timeline of
key events as a JSON array of objects:
[{{"date": "YYYY-MM", "event": "description"}}]
Return ONLY the JSON array, no prose. Go back as far as is relevant.""",
            max_tokens=800,
        )

        return {
            "topic": topic,
            "country": country,
            "analysis": apply_neutrality(analysis),
            "timeline": parse_json_safely(timeline_raw),
        }

    # ---------- Quiet Stories ----------

    async def generate_quiet_story_brief(self, story: dict) -> str:
        events_blob = "\n".join(f"- {e}" for e in (story.get("events") or [])[:5]) or "(no headline list)"
        text = await self._chat(
            model="llama-3.1-8b-instant",
            user=f"""Country: {story['country_name']}
Pulse score today: {story['pulse_score']}/100
Coverage deficit: {story['coverage_deficit']}%
Sample events:
{events_blob}

Write 2-3 calm, factual sentences explaining what is happening
in {story['country_name']} that the world is underreporting. No editorializing.""",
        )
        return apply_neutrality(text)

    # ---------- Freeform chat ----------

    async def ask_vasudev(self, message: str, history: list[dict] | None = None) -> str:
        reply = await self._chat(
            model="llama-3.3-70b-versatile",
            user=message,
            system=VASUDEV_CHAT_SYSTEM,
            history=history or [],
        )
        return apply_neutrality(reply)


# ----- helpers -----

LABEL_MAP = {
    "FACTS": "facts",
    "PROGRESSIVE PERSPECTIVE": "left",
    "CONSERVATIVE PERSPECTIVE": "right",
    "SYNTHESIS": "synthesis",
    "HISTORICAL CONTEXT": "context",
    "CONTEXT": "context",
    "WHAT TO WATCH": "what_to_watch",
}


def parse_full_briefing(raw: str) -> dict:
    """Split a single-call briefing response into its labeled sections."""
    sections = {"facts": "", "left": "", "right": "", "synthesis": "", "context": "", "what_to_watch": ""}
    if not raw:
        return sections

    pattern = re.compile(
        r"(FACTS|PROGRESSIVE PERSPECTIVE|CONSERVATIVE PERSPECTIVE|SYNTHESIS|HISTORICAL CONTEXT|CONTEXT|WHAT TO WATCH)\s*:?\s*",
        re.IGNORECASE,
    )
    parts = pattern.split(raw)
    current = None
    for chunk in parts:
        norm = (chunk or "").strip().upper().rstrip(":")
        if norm in LABEL_MAP:
            current = LABEL_MAP[norm]
        elif current:
            sections[current] += chunk.strip() + " "

    return {k: v.strip() for k, v in sections.items()}


def extract_sources(articles: list) -> list:
    seen = set()
    out = []
    for a in articles[:10]:
        domain = a.get("domain") or a.get("source", "")
        url = a.get("url", "")
        if domain and domain not in seen:
            seen.add(domain)
            out.append({"name": domain, "url": url})
    return out


def format_articles(articles: list) -> str:
    if not articles:
        return "(no articles)"
    return "\n".join(
        f"- [{a.get('domain', '?')}] {a.get('title', '') or a.get('url', '')}"
        for a in articles[:15]
    )


def parse_json_safely(raw: str):
    if not raw:
        return []
    text = raw.strip()
    text = re.sub(r"^```(?:json)?", "", text).strip()
    text = re.sub(r"```$", "", text).strip()
    match = re.search(r"\[.*\]", text, re.DOTALL)
    if match:
        text = match.group(0)
    try:
        return json.loads(text)
    except Exception:
        return []
