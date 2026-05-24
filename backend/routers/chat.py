"""/api/chat — Ask VasuDev freeform chat."""

from fastapi import APIRouter
from pydantic import BaseModel

from services.groq_service import GroqService

router = APIRouter(prefix="/api/chat", tags=["chat"])


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    message: str
    history: list[ChatMessage] = []


@router.post("/")
async def ask_vasudev(req: ChatRequest):
    reply = await GroqService().ask_vasudev(
        message=req.message,
        history=[m.model_dump() for m in req.history],
    )
    return {"reply": reply}
