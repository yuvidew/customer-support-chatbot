import os
import uuid
import time
import httpx

from pathlib import Path


from dotenv import load_dotenv

from core.state import SupportState
from core.embeddings import convert_prompt_embeddings
from core.cache import CACHE_THRESHOLD, semantic_cache
from core.similarity import cosine_similarity
from core.cache import find_cached_answer
from llm.mistral import get_llm

from db.repository import (
    db_session,
    get_or_create_conversation,
    log_interaction_in_db,
    save_message,
    find_cached_answer_from_db,
    save_answer_to_cache,
    create_ticket_in_db,
)

from utils.helper import _format_context, _parse_llm_json, _now_utc, _append_tool, _write_jsonl

from vector.vector_store import get_or_create_vector_store

load_dotenv()

ESCALATION_CONFIDENCE_THRESHOLD = float(
    os.getenv("ESCALATION_CONFIDENCE_THRESHOLD", "0.65")
)
LOG_DIR = Path(os.getenv("LOG_DIR", "logs"))
CACHE_MAX_ITEMS = int(os.getenv("CACHE_MAX_ITEMS", "200"))

TICKETS_FILE = LOG_DIR / "tickets.jsonl"
INTERACTIONS_FILE = LOG_DIR / "interactions.jsonl"




def create_embedding_node(state: SupportState) -> dict:
    """Create embedding for the user query."""

    user_query = (state.get("user_query") or "").strip()

    if not user_query:
        raise ValueError("user_query is required")

    query_embedding = convert_prompt_embeddings(user_query)

    tools_used = list(state.get("tools_used", []))

    if "embedding_model" not in tools_used:
        tools_used.append("embedding_model")

    return {
        "query_embedding": query_embedding,
        "tools_used": tools_used,
    }

def check_cache_node(state: SupportState) -> dict:
    """Compare query embedding with cached embeddings."""

    query_embedding = state.get('query_embedding')

    if query_embedding is None:
        query_embedding = convert_prompt_embeddings(state["user_query"])

    with db_session() as db:
        cached_answer = find_cached_answer_from_db(
            db=db,
            query_embedding=query_embedding,
            threshold=CACHE_THRESHOLD
        )

    if cached_answer is None:
        return {
            "query_embedding": query_embedding,
            "cache_hit": False,
            "cache_score": None,
        }

    return {
        "query_embedding": query_embedding,
        "cache_hit": True,
        "cache_score": cached_answer["score"],
        "answer": cached_answer["answer"],
        "confidence": cached_answer.get("confidence"),
        "retrieval_score": cached_answer.get("retrieval_score"),
        "retrieved_documents": cached_answer.get("retrieved_documents", []),
        "should_escalate": False,
        "escalation_reason": None,
    }


def retrieve_documents_node(state: SupportState) -> dict:
    """Get relevant FAQ chunks from ChromeDB."""

    user_query = state["user_query"]

    vector_store = get_or_create_vector_store()

    results = vector_store.similarity_search_with_score(
        query=user_query,
        k=3,
    )

    retrieved_documents = []
    best_score = None

    for document, score in results:
        retrieved_documents.append({
            "content": document.page_content,
            "metadata": document.metadata,
            "score": float(score)
        })

        if best_score is None or score < best_score:
            best_score = float(score)

    tools_used = list(state.get("tools_used", []))
    tools_used.append("chroma_retriever")

    return {
        "retrieved_documents": retrieved_documents,
        "retrieval_score": best_score,
        "tools_used": tools_used
    }


def generate_answer_node(state: SupportState) -> dict:
     """Use Mistral AI to answer from retrieved documents"""

     llm = get_llm()

     user_query = state.get("user_query")

     retrieve_documents = state.get("retrieved_documents")
     context = _format_context(retrieved_documents=retrieve_documents)

     tools_used = list(state.get("tools_used", []))
     tools_used.append("mistral_ai")

     if not context:
        return {
            "answer": "I do not have enough information to answer this question. I will escalate this to the support team.",
            "should_escalate": True,
            "escalation_reason": "No relevant knowledge base context was retrieved.",
            "tools_used": tools_used,
        }

     prompt = f"""
        You are a helpful customer support agent for HelpDeskPro.

        Answer the user's question using ONLY the provided knowledge base context.
        Do not make up facts. If the context does not contain enough information, say that you do not have enough information and mark the issue for escalation.

        Rules:
        - Be clear and concise.
        - If the answer has steps, use bullet points.
        - Do not mention internal document chunks, embeddings, vector stores, or retrieval.
        - If the question needs human support, account access, billing verification, refund approval, or information missing from the context, set should_escalate to true.
        - Return only valid JSON. Do not wrap it in markdown.

        User question:
        {user_query}

        Knowledge base context:
        {context}

        Return JSON in this exact format:
        {{
        "answer": "Your customer-facing answer here.",
        "confidence": 0.0,
        "should_escalate": false,
        "escalation_reason": null
        }}
     """

     try:
        response = llm.invoke(prompt)
        raw_response = response.content
     
     except httpx.HTTPStatusError as exc:
        status_code = exc.response.status_code if exc.response else None

        if status_code == 503:
            reason = "Mistral AI service is temporarily unavailable."
        elif status_code == 401:
            reason = "Mistral API key is invalid."
        else:
            reason = f"Mistral API error: {status_code}"

        return {
            "answer": "I am unable to generate a reliable answer right now. I will escalate this to the support team.",
            "confidence": 0.0,
            "should_escalate": True,
            "escalation_reason": reason,
            "error": str(exc),
            "tools_used": tools_used,
        }

     except Exception as exc:
        return {
            "answer": "I am unable to generate a reliable answer right now. I will escalate this to the support team.",
            "confidence": 0.0,
            "should_escalate": True,
            "escalation_reason": "Answer generation failed.",
            "error": str(exc),
            "tools_used": tools_used,
        }
     try:
        parsed_response = _parse_llm_json(raw_response)
     except Exception:
        return {
            "answer": "I could not generate a reliable answer. I will escalate this to the support team.",
            "confidence": 0.0,
            "should_escalate": True,
            "escalation_reason": "Mistral response was not valid JSON.",
            "error": raw_response,
            "tools_used": tools_used,
        }

     return {
            "answer": parsed_response.get("answer"),
            "confidence": float(parsed_response.get("confidence", 0.0)),
            "should_escalate": parsed_response.get("should_escalate") is True,
            "escalation_reason": parsed_response.get("escalation_reason"),
            "tools_used": tools_used,
        }


def check_escalation_node(state: SupportState) -> dict:
    """Decide if the answer is confident enough or should be escalated"""

    tools_used = list(state.get("tools_used", []))
    tools_used.append("escalation_checker")

    answer = state.get("answer")
    confidence = float(state.get("confidence", 0.0) or 0.0)
    should_escalate = bool(state.get("should_escalate", False))
    escalation_reason = state.get("escalation_reason")

    if not answer:
        return {
            "should_escalate": True,
            "escalation_reason": "No answer was generated.",
            "confidence": confidence,
            "tools_used": tools_used,
        }

    if should_escalate:
        return {
            "should_escalate": True,
            "escalation_reason": escalation_reason or "Answer generation requested escalation.",
            "tools_used": tools_used,
        }

    if confidence < ESCALATION_CONFIDENCE_THRESHOLD:
        return {
            "should_escalate": True,
            "escalation_reason": (
                f"Answer confidence {confidence:.2f} is below "
                f"threshold {ESCALATION_CONFIDENCE_THRESHOLD:.2f}."
            ),
            "tools_used": tools_used,
        }

    return {
        "should_escalate": False,
        "escalation_reason": None,
        "confidence": confidence,
        "tools_used": tools_used,
    }

def create_ticket_node(state: SupportState) -> dict:
    """Create an escalation ticket when the agent cannot answer."""

    if not state.get("should_escalate", False):
        return {
            "ticket_id": state.get("ticket_id"),
        }

    with db_session() as db:
        ticket = create_ticket_in_db(db, state)
        ticket_id = ticket.id

    tools_used = list(state.get("tools_used", []))

    if "db_ticket_creator" not in tools_used:
        tools_used.append("db_ticket_creator")

    return {
        "ticket_id": ticket_id,
        "tools_used": tools_used,
    }

def log_interaction_node(state: SupportState) -> dict:
    """Log the full customer-support interaction."""

    with db_session() as db: 
        get_or_create_conversation(
            db=db,
            conversation_id= state["conversation_id"],
            user_id=state["user_id"]
        )

        save_message(
            db=db,
            conversation_id=state["conversation_id"],
            role="user",
            content=state["user_query"]
        )

        if state.get("answer"):
            save_message(
                db=db,
                conversation_id=state["conversation_id"],
                role="assistant",
                content=state["answer"],
            )

        log_interaction_in_db(db, state)

    tools_used = list(state.get("tools_used", []))
    tools_used.append("db_interaction_logger")

    

    return {
        "tools_used": tools_used,
    }

def save_to_cache_node(state: SupportState) -> dict:
    """Save successful answers to similarity cache."""

    if state.get("cache_hit", False):
        return {}

    if state.get("should_escalate", False):
        return {}

    if not state.get("answer"):
        return {}

    with db_session() as db:
        save_answer_to_cache(db, state)

    tools_used = list(state.get("tools_used", []))
    tools_used.append("db_similarity_cache_write")

    return {
        "tools_used": tools_used,
    }
    
