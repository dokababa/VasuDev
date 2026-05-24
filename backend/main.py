"""FastAPI entrypoint for VasuDev backend."""

import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

from routers import briefing, chat, deep_dive, events, good_news, pulse, quiet_stories  # noqa: E402

app = FastAPI(
    title="VasuDev API",
    description="Vasudhaiva Kutumbakam — The world is one family.",
    version="1.0.0",
)

frontend_url = os.getenv("FRONTEND_URL", "http://localhost:3000")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend_url, "http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(pulse.router)
app.include_router(briefing.router)
app.include_router(chat.router)
app.include_router(events.router)
app.include_router(deep_dive.router)
app.include_router(quiet_stories.router)
app.include_router(good_news.router)


@app.get("/")
async def root():
    return {
        "name": "VasuDev",
        "tagline": "Vasudhaiva Kutumbakam — The world is one family.",
        "status": "ok",
    }


@app.get("/health")
async def health():
    return {"status": "healthy"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=int(os.getenv("PORT", "8000")), reload=True)
