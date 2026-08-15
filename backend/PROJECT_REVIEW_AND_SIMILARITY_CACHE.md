# Project Review And Similarity Cache Plan

## Target Project

Customer Support Agent:

- Handles customer FAQs from a PDF knowledge base.
- Uses RAG with ChromaDB for document retrieval.
- Uses Mistral AI through LangChain for final answers.
- Escalates questions it cannot answer.
- Logs conversations, answers, cache hits, retrieval scores, and escalations.
- Exposes the workflow through FastAPI.

Current intended stack:

- FastAPI
- LangChain
- LangGraph
- ChromaDB
- Mistral AI
- HuggingFace embeddings

## Current Project State

Files currently present:

- `requirements.txt`
- `AGENTS.md`
- `core/cache.py`
- `core/embeddings.py`
- `core/similarity.py`
- `core/state.py`
- `documents/document_loader.py`
- `nodes/nodes.py`
- `vector/vectore-store.py`
- `data/pdf.pdf`

The project is still in an early backend/RAG scaffold state. The PDF knowledge base exists and is readable. Using the correct path, `data/pdf.pdf`, it loads as 26 pages and splits into 38 chunks.

## What Works

- `requirements.txt` includes the main stack: FastAPI, LangChain, LangGraph, ChromaDB, Mistral integration, HuggingFace embeddings, PDF loading, and SQL packages.
- `core/embeddings.py` defines the HuggingFace embedding model.
- `core/similarity.py` has a valid cosine similarity function.
- `documents/document_loader.py` can load the PDF when called with `data/pdf.pdf`.
- `vector/vectore-store.py` has functions for building, loading, and checking a Chroma vector store.
- FastAPI, ChromaDB, LangChain, LangGraph, and LangChain Chroma import successfully.
- `langchain_mistralai` and `langchain_huggingface` are installed, but they import slowly in this environment.

## Current Blockers

1. `nodes/nodes.py` is syntactically broken.

   The file ends after this incomplete block:

   ```python
   if best_cache_item and best_score >= CACHE_THRESHOLD:
   ```

   Current syntax check result:

   ```text
   IndentationError: expected an indented block after 'if' statement on line 36
   ```

2. State key mismatch.

   `core/state.py` defines:

   ```python
   query_embedding
   ```

   But `create_embedding_node` returns:

   ```python
   query_embeddings
   ```

   This prevents later nodes from reading the embedding.

3. `query_embedding` has the wrong type.

   It is currently typed as:

   ```python
   query_embedding: str
   ```

   It should be:

   ```python
   query_embedding: list[float]
   ```

4. PDF path is wrong in two places.

   Current path:

   ```python
   data /pdf.pdf
   ```

   Correct path:

   ```python
   data/pdf.pdf
   ```

5. `vector/vectore-store.py` has a filename problem.

   The filename has both a typo and a hyphen:

   ```text
   vectore-store.py
   ```

   A normal Python import cannot use this cleanly. It should become:

   ```text
   vector_store.py
   ```

6. There is no FastAPI app yet.

   Missing expected file:

   ```text
   main.py
   ```

7. There is no LangGraph workflow assembly yet.

   Missing expected flow:

   ```text
   create embedding -> check similarity cache -> retrieve docs -> generate answer -> decide escalation -> log -> cache answer
   ```

8. There is no Mistral answer-generation node yet.

9. There is no ticket/escalation implementation yet.

10. There is no persistent logging implementation yet.

11. No Chroma vector database exists yet.

   I did not find a `vector_db` directory in the backend.

## Recommended Build Order

1. Fix syntax and state shape.
2. Fix the PDF path.
3. Rename `vector/vectore-store.py` to `vector/vector_store.py`.
4. Complete the similarity cache.
5. Add a retrieval node.
6. Add a Mistral answer node.
7. Add an escalation decision node.
8. Add logging.
9. Add FastAPI routes.
10. Add basic tests or smoke checks.

## Similarity Cache Design

The similarity cache should avoid calling retrieval and Mistral when a new question is semantically close to a previous answered question.

Flow:

1. Convert user query to embedding.
2. Compare query embedding against cached query embeddings.
3. If best score is above `CACHE_THRESHOLD`, return cached answer.
4. If not, continue to RAG retrieval and Mistral generation.
5. After a successful non-escalated answer, store the answer in cache.

Default cache behavior:

- In-memory cache for now.
- Configurable threshold with `CACHE_THRESHOLD`.
- Configurable max size with `CACHE_MAX_ITEMS`.
- Later this can be replaced by Redis, Postgres pgvector, Qdrant, or Chroma.

## Proposed Code Snippets

Do not apply these directly unless approved.

### `core/state.py`

```python
from typing import TypedDict, List, Optional


class SupportState(TypedDict, total=False):
    # User input
    user_id: str
    conversation_id: str
    user_query: str

    # Embeddings
    query_embedding: List[float]

    # Cache
    cache_hit: bool
    cache_score: Optional[float]

    # Conversation
    chat_history: List[dict]

    # Agent reasoning
    intent: Optional[str]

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
```

### `core/cache.py`

```python
import os
import time
from threading import Lock
from typing import Any

from dotenv import load_dotenv

from core.similarity import cosine_similarity

load_dotenv()


semantic_cache: list[dict[str, Any]] = []
CACHE_THRESHOLD = float(os.getenv("CACHE_THRESHOLD", "0.85"))
CACHE_MAX_ITEMS = int(os.getenv("CACHE_MAX_ITEMS", "200"))

_cache_lock = Lock()


def find_cached_answer(query_embedding: list[float]) -> dict[str, Any] | None:
    """Return the closest cached answer when similarity is high enough."""

    best_score = 0.0
    best_item: dict[str, Any] | None = None

    with _cache_lock:
        for item in semantic_cache:
            score = cosine_similarity(query_embedding, item["embedding"])
            if score > best_score:
                best_score = score
                best_item = item

    if best_item is None or best_score < CACHE_THRESHOLD:
        return None

    result = dict(best_item)
    result["score"] = best_score
    return result


def store_cached_answer(
    *,
    query: str,
    query_embedding: list[float],
    answer: str,
    retrieved_documents: list[dict] | None = None,
    retrieval_score: float | None = None,
) -> None:
    """Store a successful answer for future semantic-cache hits."""

    if not query.strip() or not query_embedding or not answer:
        return

    item = {
        "query": query,
        "embedding": [float(value) for value in query_embedding],
        "answer": answer,
        "retrieved_documents": retrieved_documents or [],
        "retrieval_score": retrieval_score,
        "created_at": time.time(),
    }

    with _cache_lock:
        semantic_cache.append(item)
        overflow = len(semantic_cache) - CACHE_MAX_ITEMS
        if overflow > 0:
            del semantic_cache[:overflow]
```

### `nodes/nodes.py`

```python
from core.cache import find_cached_answer, store_cached_answer
from core.embeddings import convert_prompt_embeddings
from core.state import SupportState


def _append_tool(state: SupportState, tool_name: str) -> list[str]:
    tools = list(state.get("tools_used", []))
    if tool_name not in tools:
        tools.append(tool_name)
    return tools


def create_embedding_node(state: SupportState) -> dict:
    """Create an embedding for the user query."""

    query_embedding = convert_prompt_embeddings(state["user_query"])

    return {
        "query_embedding": query_embedding,
        "tools_used": _append_tool(state, "embeddings"),
    }


def check_cache_node(state: SupportState) -> dict:
    """Return a cached answer when a semantically similar query exists."""

    query_embedding = state.get("query_embedding")

    if query_embedding is None:
        query_embedding = convert_prompt_embeddings(state["user_query"])

    cached_answer = find_cached_answer(query_embedding)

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
        "retrieved_documents": cached_answer.get("retrieved_documents", []),
        "retrieval_score": cached_answer.get("retrieval_score"),
        "should_escalate": False,
        "escalation_reason": None,
        "tools_used": _append_tool(state, "similarity_cache"),
    }


def write_cache_node(state: SupportState) -> dict:
    """Cache successful answers after the normal RAG path completes."""

    if state.get("answer") and not state.get("should_escalate", False):
        query_embedding = state.get("query_embedding")

        if query_embedding is None:
            query_embedding = convert_prompt_embeddings(state["user_query"])

        store_cached_answer(
            query=state["user_query"],
            query_embedding=query_embedding,
            answer=state["answer"],
            retrieved_documents=state.get("retrieved_documents", []),
            retrieval_score=state.get("retrieval_score"),
        )

        return {
            "query_embedding": query_embedding,
            "tools_used": _append_tool(state, "similarity_cache_write"),
        }

    return {}
```

### `documents/document_loader.py`

```python
from langchain_community.document_loaders import PyPDFLoader
from langchain_core.documents import Document
from langchain_core.tools import tool
from langchain_text_splitters import RecursiveCharacterTextSplitter


@tool
def load_pdf_document(file_path: str = "data/pdf.pdf") -> list[Document]:
    """Load a PDF document, split it into chunks, and return those chunks."""

    data = PyPDFLoader(file_path=file_path).load()

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=100,
    )

    return splitter.split_documents(data)
```

### `vector/vector_store.py`

```python
from pathlib import Path

from langchain_chroma import Chroma
from langchain_core.documents import Document

from core.embeddings import get_embeddings
from documents.document_loader import load_pdf_document

CHROMA_DIR = "vector_db"
COLLECTION_NAME = "customer_support_faq"


def build_vector_store(documents: list[Document]):
    embedding = get_embeddings()
    return Chroma.from_documents(
        documents=documents,
        embedding=embedding,
        persist_directory=CHROMA_DIR,
        collection_name=COLLECTION_NAME,
    )


def load_vector_store():
    embedding = get_embeddings()
    return Chroma(
        persist_directory=CHROMA_DIR,
        embedding_function=embedding,
        collection_name=COLLECTION_NAME,
    )


def get_retriever(vector_store, search_kwargs: dict | None = None):
    return vector_store.as_retriever(
        search_kwargs=search_kwargs or {"k": 3},
        search_type="similarity",
    )


def vector_store_has_data(vector_store) -> bool:
    try:
        data = vector_store.get(limit=1)
        return bool(data.get("ids"))
    except Exception:
        return False


def has_existing_vector_store() -> bool:
    if not Path(CHROMA_DIR).exists():
        return False

    return vector_store_has_data(load_vector_store())


def get_or_create_vector_store():
    if has_existing_vector_store():
        return load_vector_store()

    documents = load_pdf_document.invoke({"file_path": "data/pdf.pdf"})

    if not documents:
        raise ValueError("No documents found to build vector store.")

    return build_vector_store(documents)
```

## Next Source Changes To Apply After Approval

If approved, apply these source changes in this order:

1. Replace `core/state.py` with the corrected state shape.
2. Replace `core/cache.py` with the complete similarity-cache implementation.
3. Replace `nodes/nodes.py` with the completed node code.
4. Fix `documents/document_loader.py`.
5. Rename `vector/vectore-store.py` to `vector/vector_store.py` and apply the proposed vector-store code.
6. Add FastAPI and LangGraph files after the core RAG/cache path is stable.

## Verification Already Run

Commands run:

```text
python -B -m py_compile core\cache.py core\embeddings.py core\similarity.py core\state.py documents\document_loader.py nodes\nodes.py vector\vectore-store.py
```

Result:

```text
Failed: nodes.py has IndentationError on line 37.
```

Command run:

```text
python -B -m py_compile core\cache.py core\embeddings.py core\similarity.py core\state.py documents\document_loader.py vector\vectore-store.py
```

Result:

```text
Passed.
```

PDF check:

```text
data/pdf.pdf loads as 26 pages and 38 chunks.
```

Default loader check:

```text
load_pdf_document.invoke({}) fails because data /pdf.pdf is not a valid path.
```
