"""Politically loaded language filter.

Every AI-generated text passes through apply_neutrality() before it
reaches the user. The mapping intentionally errs toward neutral
descriptive terms used by major wire services.
"""

LOADED_LANGUAGE = {
    "illegal alien": "undocumented immigrant",
    "illegal aliens": "undocumented immigrants",
    "pro-abortion": "pro-choice",
    "anti-abortion": "pro-life",
    "climate denier": "climate skeptic",
    "climate deniers": "climate skeptics",
    "radical left": "progressive left",
    "radical right": "far right",
    "regime": "government",
    "freedom fighters": "armed group",
    "freedom fighter": "armed group member",
    "deep state": "government agencies",
    "mainstream media": "major news outlets",
    "globalist": "internationalist",
    "globalists": "internationalists",
    "leftist": "left-wing",
    "rightist": "right-wing",
}


def apply_neutrality(text: str) -> str:
    if not text:
        return text
    out = text
    for loaded, neutral in LOADED_LANGUAGE.items():
        out = out.replace(loaded, neutral)
        out = out.replace(loaded.title(), neutral.title())
        out = out.replace(loaded.capitalize(), neutral.capitalize())
    return out
