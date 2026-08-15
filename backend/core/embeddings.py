import os
from functools import lru_cache

from langchain_huggingface import HuggingFaceEmbeddings

EMBEDDING_MODEL = "all-MiniLM-L6-v2"

os.environ.setdefault("HF_HUB_OFFLINE", "1")
os.environ.setdefault("TRANSFORMERS_OFFLINE", "1")

@lru_cache(maxsize=1)
def get_embeddings():
    """
    Create the embedding model used to convert document text into vectors.

    The vector store cannot search raw text directly. It first turns each text
    chunk into a numeric embedding, then compares those embeddings during search.
    """

    return HuggingFaceEmbeddings(
        model_name = EMBEDDING_MODEL,
        model_kwargs = {
            "device" : "cpu",
            "local_files_only" : True,
        },
    )

def convert_prompt_embeddings(prompt: str) -> list[float]:
    """Convert a user query into an embedding vector."""

    if not isinstance(prompt, str) or not prompt.strip():
        raise ValueError("Prompt must be a non-empty string")

    clean_prompt = " ".join(prompt.strip().split())
    embeddings = get_embeddings().embed_query(clean_prompt)

    return [float(value) for value in embeddings]
