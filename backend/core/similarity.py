import numpy as np

def cosine_similarity(a: list[float], b: list[float]) -> float:
    """Compare two embeddings and return similarity from -1 to 1."""

    if len(a) != len(b):
        raise ValueError("Embeddings must have the same length")

    vector_a = np.array(a, dtype=np.float32)
    vector_b = np.array(b, dtype=np.float32)

    norm_a = np.linalg.norm(vector_a)
    norm_b = np.linalg.norm(vector_b)

    if norm_a == 0 or norm_b == 0:
        return 0.0

    similarity = np.dot(vector_a, vector_b) / (norm_a * norm_b)

    return float(similarity)
