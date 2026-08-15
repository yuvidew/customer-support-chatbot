import json
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from core.state import SupportState

from dotenv import load_dotenv

load_dotenv()

LOG_DIR = Path(os.getenv("LOG_DIR", "logs"))
TICKETS_FILE = LOG_DIR / "tickets.jsonl"
INTERACTIONS_FILE = LOG_DIR / "interactions.jsonl"


def _format_context(retrieved_documents: list[dict]) -> str:
    """Convert retrieved Chroma documents into prompt context."""

    context_parts = []

    for index, document in enumerate(retrieved_documents, start=1):
        content = document.get("content", "").strip()

        if content: 
            context_parts.append(f"Context {index}:\n{content}")


    return "\n\n".join(context_parts)

def _parse_llm_json(raw_response: str) -> dict:
    """Parse JSON returned by the LLM."""

    clean_response = raw_response.strip()

    if clean_response.startswith("```json"):
        clean_response = clean_response.removeprefix("```json").removesuffix("```").strip()
    elif clean_response.startswith("```"):
        clean_response = clean_response.removeprefix("```").removesuffix("```").strip()

    return json.loads(clean_response)

def _now_utc() -> str:
    return datetime.now(timezone.utc).isoformat()


def _append_tool(state: SupportState, tool_name: str) -> list[str]:
    tools_used = list(state.get("tools_used", []))

    if tool_name not in tools_used:
        tools_used.append(tool_name)

    return tools_used


def _write_jsonl(file_path: Path, data: dict[str, Any]) -> None:
    file_path.parent.mkdir(parents=True, exist_ok=True)

    with file_path.open("a", encoding="utf-8") as file:
        file.write(json.dumps(data, ensure_ascii=False) + "\n")
