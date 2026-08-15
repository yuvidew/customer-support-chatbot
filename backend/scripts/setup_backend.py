import os
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from dotenv import load_dotenv
from sqlalchemy import create_engine, text
from sqlalchemy.exc import OperationalError

from core.embeddings import EMBEDDING_MODEL, get_embeddings
from db import models
from db.database import Base, SessionLocal, engine
from documents.document_loader import load_pdf_document
from vector.vector_store import get_or_create_vector_store

load_dotenv()

DATABASE_NAME = os.getenv("POSTGRES_DB", "customer_support_agent")
DOCUMENT_PATH = os.getenv("DOCUMENT_PATH", "data/pdf.pdf")

ADMIN_DATABASE_URL = os.getenv(
    "ADMIN_DATABASE_URL",
    "postgresql+psycopg2://postgres:password@localhost:5432/postgres",
)


def create_database_if_not_exists():
    admin_engine = create_engine(
        ADMIN_DATABASE_URL,
        isolation_level="AUTOCOMMIT",
    )

    try:
        with admin_engine.connect() as connection:
            exists = connection.execute(
                text("SELECT 1 FROM pg_database WHERE datname = :database_name"),
                {"database_name": DATABASE_NAME},
            ).scalar()

            if exists:
                print(f"Database already exists: {DATABASE_NAME}")
                return

            connection.execute(text(f'CREATE DATABASE "{DATABASE_NAME}"'))
            print(f"Database created: {DATABASE_NAME}")
    except OperationalError as exc:
        raise SystemExit(
            "PostgreSQL is not reachable at the configured ADMIN_DATABASE_URL.\n"
            "Start or install PostgreSQL first, then run this command again:\n"
            ".\\.venv\\Scripts\\python.exe scripts\\setup_backend.py\n\n"
            "Current expected server: localhost:5432\n"
            "Check your .env values for ADMIN_DATABASE_URL, DATABASE_URL, and POSTGRES_DB."
        ) from exc


def create_tables():
    _ = models
    Base.metadata.create_all(bind=engine)
    print("Postgres tables created.")


def create_chroma_collection():
    vector_store = get_or_create_vector_store()
    data = vector_store.get(limit=1)

    if data.get("ids"):
        print("Chroma collection is ready.")
    else:
        print("Chroma collection created, but no documents found.")


def store_document_embeddings(file_path: str = DOCUMENT_PATH):
    chunks = load_pdf_document.invoke({"file_path": file_path})

    if not chunks:
        print(f"No document chunks found for Postgres sync: {file_path}")
        return

    contents = [chunk.page_content for chunk in chunks]
    embeddings = get_embeddings().embed_documents(contents)

    with SessionLocal() as session:
        document = (
            session.query(models.KnowledgeDocument)
            .filter(models.KnowledgeDocument.source_path == file_path)
            .one_or_none()
        )

        if document is None:
            document = models.KnowledgeDocument(
                source_path=file_path,
                source_type=Path(file_path).suffix.lstrip(".") or "unknown",
                chunk_count=len(chunks),
            )
            session.add(document)
            session.flush()
        else:
            document.chunk_count = len(chunks)
            document.updated_at = models.now_utc()
            session.query(models.DocumentChunk).filter(
                models.DocumentChunk.document_id == document.id
            ).delete(synchronize_session=False)
            session.flush()

        for index, (chunk, embedding) in enumerate(zip(chunks, embeddings)):
            session.add(
                models.DocumentChunk(
                    document_id=document.id,
                    chunk_index=index,
                    content=chunk.page_content,
                    chunk_metadata=chunk.metadata,
                    embedding=[float(value) for value in embedding],
                    embedding_model=EMBEDDING_MODEL,
                )
            )

        session.commit()

    print(f"Stored {len(chunks)} document chunks with embeddings in Postgres.")


def setup_backend():
    create_database_if_not_exists()
    create_tables()
    create_chroma_collection()
    store_document_embeddings()
    print("Backend setup complete.")


if __name__ == "__main__":
    setup_backend()
