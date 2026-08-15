from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from db.database import SessionLocal
from db.models import InteractionLog, Ticket
from graph.builder import build_graph
from schemas import ChatRequest, ChatResponse, IngestResponse
from scripts.setup_backend import create_chroma_collection, store_document_embeddings


app = FastAPI(
    title="Customer Support Agent API",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

support_graph = build_graph()

@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "customer-support-agent",
    }


@app.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest):
    try:
        result = support_graph.invoke({
            "user_id": request.user_id,
            "conversation_id": request.conversation_id,
            "user_query": request.message,
            "chat_history": request.chat_history,
            "tools_used": [],
        })

        return ChatResponse(
            answer=result.get("answer"),
            confidence=result.get("confidence"),
            should_escalate=result.get("should_escalate", False),
            escalation_reason=result.get("escalation_reason"),
            ticket_id=result.get("ticket_id"),
            cache_hit=result.get("cache_hit", False),
            cache_score=result.get("cache_score"),
            retrieval_score=result.get("retrieval_score"),
            tools_used=result.get("tools_used", []),
        )

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=str(exc),
        ) from exc


@app.get("/tickets")
def get_tickets():
    db = SessionLocal()

    try:
        tickets = db.query(Ticket).order_by(Ticket.created_at.desc()).all()

        return [
            {
                "id": ticket.id,
                "conversation_id": ticket.conversation_id,
                "user_id": ticket.user_id,
                "user_query": ticket.user_query,
                "answer": ticket.answer,
                "reason": ticket.reason,
                "status": ticket.status,
                "priority": ticket.priority,
                "confidence": ticket.confidence,
                "created_at": ticket.created_at,
            }
            for ticket in tickets
        ]

    finally:
        db.close()


@app.get("/logs")
def get_logs():
    db = SessionLocal()

    try:
        logs = db.query(InteractionLog).order_by(InteractionLog.created_at.desc()).all()

        return [
            {
                "id": log.id,
                "user_id": log.user_id,
                "conversation_id": log.conversation_id,
                "user_query": log.user_query,
                "answer": log.answer,
                "cache_hit": log.cache_hit,
                "cache_score": log.cache_score,
                "retrieval_score": log.retrieval_score,
                "should_escalate": log.should_escalate,
                "escalation_reason": log.escalation_reason,
                "ticket_id": log.ticket_id,
                "tools_used": log.tools_used,
                "error": log.error,
                "created_at": log.created_at,
            }
            for log in logs
        ]

    finally:
        db.close()


@app.post("/ingest", response_model=IngestResponse)
def ingest_documents():
    try:
        create_chroma_collection()
        store_document_embeddings()

        return IngestResponse(
            message="Documents ingested into ChromaDB and Postgres."
        )

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=str(exc),
        ) from exc
