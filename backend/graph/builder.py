from langgraph.graph import START, END, StateGraph

from nodes.nodes import (
    create_embedding_node,
    check_cache_node,
    retrieve_documents_node,
    generate_answer_node,
    check_escalation_node,
    create_ticket_node,
    log_interaction_node,
    save_to_cache_node
)

from core.state import SupportState

def route_after_cache(state: SupportState) -> str:
    if state.get("cache_hit", False):
        return "cache_hit"

    return "cache_miss"

def route_after_escalation_check(state: SupportState) -> str:
    if state.get("should_escalate", False):
        return "escalate"

    return "answer_ok"

def build_graph():
    graph = StateGraph(SupportState)

    # nodes
    graph.add_node("create_embedding_node", create_embedding_node)
    graph.add_node("check_cache_node", check_cache_node)
    graph.add_node("retrieve_documents_node", retrieve_documents_node)
    graph.add_node("generate_answer_node", generate_answer_node)
    graph.add_node("check_escalation_node", check_escalation_node)
    graph.add_node("create_ticket_node", create_ticket_node)
    graph.add_node("log_interaction_node", log_interaction_node)
    graph.add_node("save_to_cache_node", save_to_cache_node)

    # Entry point
    graph.set_entry_point("create_embedding_node")

    # edges
    graph.add_edge("create_embedding_node", "check_cache_node")
    graph.add_edge("retrieve_documents_node", "generate_answer_node")
    graph.add_edge("generate_answer_node", "check_escalation_node")
    graph.add_edge("create_ticket_node", "log_interaction_node")
    graph.add_edge("save_to_cache_node", "log_interaction_node")
    graph.add_edge("log_interaction_node", END)

    # Conditional edges
    graph.add_conditional_edges(
        "check_cache_node",
        route_after_cache,
        {
            "cache_hit": "log_interaction_node",
            "cache_miss" : "retrieve_documents_node",
        },
    )

    graph.add_conditional_edges(
        "check_escalation_node",
        route_after_escalation_check,
        {
            "escalate": "create_ticket_node",
            "answer_ok": "save_to_cache_node",
        },
    )

    return graph.compile()
