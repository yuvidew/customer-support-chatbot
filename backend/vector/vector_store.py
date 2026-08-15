from pathlib import Path
from langchain_chroma import Chroma
from langchain_core.documents import Document

from functools import lru_cache

from documents.document_loader import load_pdf_document
from core.embeddings import get_embeddings

CHROMA_DIR = "vector_db"
COLLECTION_NAME = "meeting_transcript"
EMBEDDING_MODEL  = "all-MiniLM-L6-v2"


def build_vector_store(documents : list[Document]):
    """
    Build a vector store from the provided documents.

    The vector store is a database that stores the embeddings of the documents,
    allowing for efficient similarity search.
    """

    embedding = get_embeddings()
    vector_store = Chroma.from_documents(
        documents=documents,
        embedding=embedding,
        persist_directory=CHROMA_DIR,
        collection_name=COLLECTION_NAME
    )

    return vector_store

@lru_cache(maxsize=1)
def load_vector_store():
    """
    Load the existing vector store from disk.

    This function retrieves the vector store that was previously built and persisted.
    """

    embedding = get_embeddings()
    vector_store = Chroma(
        persist_directory=CHROMA_DIR,
        embedding_function=embedding,
        collection_name=COLLECTION_NAME
    )

    return vector_store

def get_retriever(vector_store, search_kwargs: dict = {"k":3}):
    """
    Get a retriever from the vector store.

    The retriever is used to fetch relevant documents based on a query.
    """

    return vector_store.as_retriever(
        search_kwargs = search_kwargs,
        search_type = "similarity"
    )

# This function checks if the vector store has any data by attempting to retrieve a small number of documents. If it can retrieve at least one document, it returns True, indicating that the vector store has data. Otherwise, it returns False.
def vector_store_has_data(vector_store) -> bool:
    """
    Check if the Chroma collection already contains documents.
    """
    try:
        data = vector_store.get(limit=1)
        return bool(data.get("ids"))
    except:
        return False


# This is the main function that checks for an existing vector store and loads it if available.
def has_existing_vector_store() -> bool:
    """
   Check if a persisted vector store exists and has documents.
    """
    if not Path(CHROMA_DIR).exists():
        return False

    vector_store = load_vector_store()
    return vector_store_has_data(vector_store)

# This function either loads an existing vector store or creates a new one from provided documents. If no existing vector store is found and no documents are provided, it raises a ValueError.
def get_or_create_vector_store():
    """
    Load existing vector store if available.
    Otherwise build a new one from documents.
    """
    
    if has_existing_vector_store():
        return load_vector_store()

    documents = load_pdf_document.invoke({
        "file_path" : "data/pdf.pdf"
    })


    if documents is None:
        raise ValueError("No existing vector store found. Pass documents to build one.")

    return build_vector_store(documents)
