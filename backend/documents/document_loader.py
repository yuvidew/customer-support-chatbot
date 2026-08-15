from pathlib import Path

from langchain_core.tools import tool
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter

@tool
def load_pdf_document(file_path : str = "data /pdf.pdf") -> str : 
    """
    Load a PDF document, split it into chunks, and return those chunks.
    """

    data = PyPDFLoader(file_path=file_path).load()

    # Split large PDF text into smaller chunks for embedding.
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=10
    )

    chunks = splitter.split_documents(data)

    return chunks
