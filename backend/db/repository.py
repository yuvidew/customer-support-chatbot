from contextlib import contextmanager

from core.similarity import cosine_similarity
from db.database import SessionLocal
from db.models import (
    Conversation,
    InteractionLog,
    Message,
    SimilarityCache,
    Ticket,
    User,
)

@contextmanager
def db_session():
    db = SessionLocal()
    try:
        yield db
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

def get_or_create_user(db, user_id : str):
    user = db.query(User).filter(User.id == user_id).one_or_none()

    if user is None:
        user = User(id=user_id)
        db.add(user)
        db.flush()

    return user

def get_or_create_conversation(db, conversation_id: str, user_id: str):
    get_or_create_user(db, user_id)

    conversation = (
        db.query(Conversation)
        .filter(Conversation.id == conversation_id)
        .one_or_none()
    )

    if conversation is None:
        conversation = Conversation(
            id = conversation_id,
            user_id = user_id
        )

        db.add(conversation)
        db.flush()

    return conversation

def save_message(db, conversation_id: str, role: str, content : str):
    message = Message(
        conversation_id = conversation_id,
        role = role,
        content = content,
    )

    db.add(message)
    db.flush()

    return message

def find_cached_answer_from_db(
        db, 
        query_embedding : list[float],
        threshold : float
    ):

    cache_items = db.query(SimilarityCache).all()

    best_item = None
    best_score = 0.0

    for item in cache_items:
        score = cosine_similarity(query_embedding, item.query_embedding)

        if score > best_score:
            best_score = score
            best_item = item

    if best_item is None or best_score < threshold:
        return None

    best_item.hit_count += 1

    return {
        "answer": best_item.answer,
        "score": best_score,
        "confidence": best_item.confidence,
        "retrieval_score": best_item.retrieval_score,
        "retrieved_documents": best_item.retrieved_documents or [],
    }

def save_answer_to_cache(db, state: dict):

    cache_item = SimilarityCache(
        query=state["user_query"],
        query_embedding=state["query_embedding"],
        answer=state["answer"],
        confidence=state.get("confidence"),
        retrieval_score=state.get("retrieval_score"),
        retrieved_documents=state.get("retrieved_documents", []),
    )

    db.add(cache_item)
    db.flush()

    return cache_item

def create_ticket_in_db(db, state: dict):
    user_id = state.get("user_id")
    conversation_id = state.get("conversation_id")

    if user_id and conversation_id:
        get_or_create_conversation(
            db=db,
            conversation_id=conversation_id,
            user_id=user_id,
        )

    ticket = Ticket(
        conversation_id=conversation_id,
        user_id=user_id,
        user_query=state["user_query"],
        answer=state.get("answer"),
        reason=state.get("escalation_reason") or "Agent could not answer confidently.",
        status="open",
        priority="normal",
        confidence=state.get("confidence"),
    )

    db.add(ticket)
    db.flush()

    return ticket

def log_interaction_in_db(db, state: dict):
    log = InteractionLog(
        user_id=state.get("user_id"),
        conversation_id=state.get("conversation_id"),
        user_query=state["user_query"],
        answer=state.get("answer"),
        cache_hit=state.get("cache_hit", False),
        cache_score=state.get("cache_score"),
        retrieval_score=state.get("retrieval_score"),
        should_escalate=state.get("should_escalate", False),
        escalation_reason=state.get("escalation_reason"),
        ticket_id=state.get("ticket_id"),
        tools_used=state.get("tools_used", []),
        retrieved_documents=state.get("retrieved_documents", []),
        error=state.get("error"),
    )

    db.add(log)
    db.flush()

    return log