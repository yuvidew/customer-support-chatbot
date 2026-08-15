from typing import TypedDict, List, Optional, Literal


class SupportState(TypedDict):
    # User input
    user_id: str
    conversation_id: str
    user_query: str

    # embeddings
    query_embedding = List[float]

    # Conversation
    chat_history: List[dict]

    # Agent reasoning
    intent: Optional[str]

    # Cache
    cache_hit: bool
    cache_score: Optional[float]

    # RAG
    retrieved_documents: List[dict]
    retrieval_score: Optional[float]

    # Agent response
    answer: Optional[str]

    # Escalation
    should_escalate: bool
    escalation_reason: Optional[str]

    # Ticket
    ticket_id: Optional[str]

    # Logging / observability
    tools_used: List[str]
    error: Optional[str]