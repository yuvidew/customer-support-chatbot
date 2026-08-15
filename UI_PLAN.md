# Customer Support Agent UI Plan

## Backend Read Summary

The backend is a FastAPI service for a RAG customer-support agent. It exposes:

- `GET /health` for service status.
- `POST /chat` for customer chat messages.
- `GET /tickets` for escalated support tickets.
- `GET /logs` for interaction history and observability.
- `POST /ingest` to ingest the PDF knowledge base into ChromaDB/Postgres.

The `/chat` route runs a LangGraph workflow:

1. Create an embedding for the user query.
2. Check the Postgres-backed similarity cache.
3. Retrieve relevant chunks from ChromaDB.
4. Generate an answer with Mistral.
5. Decide whether escalation is required.
6. Create a ticket when escalated.
7. Log the full interaction.
8. Cache successful non-escalated answers.

## UI Goal

Build an internal customer-support console with a customer chat surface, ticket review, interaction logs, and knowledge-base ingestion controls. The UI should make the agent answer usable while also exposing enough operational detail for debugging RAG quality.

## Recommended First Version

Use a single-page app with four main views:

- **Chat**
  - Message composer for customer questions.
  - Persistent `user_id` and `conversation_id` controls.
  - Chat transcript with user and assistant messages.
  - Response metadata panel showing confidence, escalation status, ticket ID, cache hit, cache score, retrieval score, and tools used.
  - Clear loading, error, and retry states.

- **Tickets**
  - Table of escalated tickets from `GET /tickets`.
  - Columns: created time, status, priority, user, conversation, query, reason, confidence.
  - Detail drawer for full question, answer, escalation reason, and related conversation ID.
  - Filters for status, priority, user ID, and date.

- **Logs**
  - Table of interactions from `GET /logs`.
  - Columns: created time, user, conversation, cache hit, retrieval score, escalation, ticket ID, error.
  - Detail drawer showing question, answer, tools used, scores, and error.
  - Useful for debugging cache misses, low-confidence answers, and Mistral failures.

- **Knowledge Base**
  - Health check card using `GET /health`.
  - Ingest button using `POST /ingest`.
  - Last ingest result message.
  - Warning that ingestion may be slow because embeddings are generated locally.

## API Client Contract

### Send Chat Message

Target: `POST /chat`

Request:

```json
{
  "user_id": "user_123",
  "conversation_id": "conv_123",
  "message": "How can I reset my password?",
  "chat_history": []
}
```

Response fields to display:

```json
{
  "answer": "string or null",
  "confidence": 0.82,
  "should_escalate": false,
  "escalation_reason": null,
  "ticket_id": null,
  "cache_hit": false,
  "cache_score": null,
  "retrieval_score": 0.82,
  "tools_used": ["embedding_model", "chroma_retriever", "mistral_ai"]
}
```

### Tickets

Target: `GET /tickets`

Display ticket rows with:

- `id`
- `conversation_id`
- `user_id`
- `user_query`
- `answer`
- `reason`
- `status`
- `priority`
- `confidence`
- `created_at`

### Logs

Target: `GET /logs`

Display interaction rows with:

- `id`
- `user_id`
- `conversation_id`
- `user_query`
- `answer`
- `cache_hit`
- `cache_score`
- `retrieval_score`
- `should_escalate`
- `escalation_reason`
- `ticket_id`
- `tools_used`
- `error`
- `created_at`

## UX Details

- Make Chat the first screen; this is the main workflow.
- Keep dashboard styling quiet and dense, not marketing-style.
- Use tabs or a left sidebar for Chat, Tickets, Logs, and Knowledge Base.
- Use badges for `cache_hit`, `should_escalate`, `status`, and `priority`.
- Use a compact score component for confidence, cache score, and retrieval score.
- Show escalated chat responses with a ticket badge and reason.
- Preserve the current conversation in local state so follow-up messages stay grouped under one `conversation_id`.
- Generate a default `user_id` and `conversation_id` if the operator does not enter them.

## Frontend Implementation Plan

1. Scaffold a frontend app at `frontend/`.
2. Add environment config for `VITE_API_BASE_URL`, defaulting to `http://localhost:8000`.
3. Create a typed API client for `/health`, `/chat`, `/tickets`, `/logs`, and `/ingest`.
4. Build base layout with sidebar navigation and responsive content area.
5. Implement Chat view and response metadata panel.
6. Implement Tickets table and detail drawer.
7. Implement Logs table and detail drawer.
8. Implement Knowledge Base health and ingestion controls.
9. Add loading, empty, and error states for every API call.
10. Run against the local FastAPI server and test the full chat-to-ticket path.

## Backend Gaps To Consider Before UI Polish

- There are no endpoints yet to update ticket status or priority.
- There is no endpoint to fetch a single conversation with messages.
- `chat_history` is accepted by `/chat`, but the current backend flow logs messages from the database path and does not appear to use chat history in answer generation.
- The API returns full ticket/log lists with no pagination, filtering, or sorting parameters.
- `/ingest` is a long-running operation but currently behaves like a normal synchronous request.
- The backend allows all CORS origins, which is fine for local development but should be tightened for deployment.

## Suggested Backend Additions For A Better UI

- `GET /conversations/{conversation_id}/messages`
- `PATCH /tickets/{ticket_id}` for status and priority updates.
- `GET /tickets?status=open&limit=50&offset=0`
- `GET /logs?conversation_id=...&limit=50&offset=0`
- Async ingest job endpoints: `POST /ingest/jobs` and `GET /ingest/jobs/{job_id}`.
- Optional auth before using this outside local development.
