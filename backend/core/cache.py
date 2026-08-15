import os

from dotenv import load_dotenv

from core.similarity import cosine_similarity

load_dotenv()


# Temporary in-memory cache. Later this can be replaced with Redis or Qdrant.
semantic_cache: list[dict] = []
CACHE_THRESHOLD = float(os.getenv("CACHE_THRESHOLD", "0.85"))


def find_cached_answer(query_embedding: list[float]) -> dict:
    """Return the closest cached answer when similarity is high enough."""

    best_score = 0.0
    best_cache_item = None

    for cache_item  in semantic_cache:
        score = cosine_similarity(
            query_embedding,
            cache_item["embedding"]
        )

        if score > best_score:
            best_score = score
            best_cache_item = cache_item

    if best_cache_item is None or best_score < CACHE_THRESHOLD:
        return None

    cached_answer = dict(best_cache_item)
    cached_answer["score"] = best_score

    return cached_answer