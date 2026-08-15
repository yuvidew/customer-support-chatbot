from typing import Any

from pydantic import BaseModel, Field

class ChatRequest(BaseModel):
    user_id: str = Field(..., min_length=1)
    conversation_id: str = Field(..., min_length=1)
    message: str = Field(..., min_length=1)
    chat_history: list[dict[str, Any]] = []


class ChatResponse(BaseModel):
    answer: str | None
    confidence: float | None = None
    should_escalate: bool
    escalation_reason: str | None = None
    ticket_id: str | None = None
    cache_hit: bool
    cache_score: float | None = None
    retrieval_score: float | None = None
    tools_used: list[str] = []


class IngestResponse(BaseModel):
    message: str