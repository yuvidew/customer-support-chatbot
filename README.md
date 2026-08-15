# customer-support-chatbot

Customer support chatbot with a FastAPI backend, React/Vite frontend, RAG retrieval, Mistral LLM integration, and escalation ticket handling.

## Structure

- `backend/` - FastAPI API, RAG graph, database models, vector store helpers, and LLM integration.
- `frontend/` - React chatbot landing page and floating chat widget.

## Run Locally

Backend:

```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
```

Frontend:

```powershell
cd frontend
npm.cmd run dev
```

Open:

```text
http://127.0.0.1:5173/
```

## Notes

Create `backend/.env` locally with your database and Mistral settings. Do not commit secrets.
