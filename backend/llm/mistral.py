import os

from dotenv import load_dotenv
from langchain_mistralai import ChatMistralAI

load_dotenv()

MISTRAL_MODEL = os.getenv("MISTRAL_AI_MODEL", "mistral-small-latest")
MISTRAL_API_KEY = os.getenv("MISTRAL_API_KEY")
MISTRAL_AI_TEMPERATURE = float(os.getenv("MISTRAL_AI_TEMPERATURE", "0.1"))


def get_llm():
    if not MISTRAL_API_KEY:
        raise ValueError("MISTRAL_API_KEY is missing in .env")

    return ChatMistralAI(
        model_name=MISTRAL_MODEL,
        api_key=MISTRAL_API_KEY.strip(),
        temperature=MISTRAL_AI_TEMPERATURE,
        timeout=30,
        max_retries=1,
    )