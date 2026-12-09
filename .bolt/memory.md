# Project memory

## Product intent & audience

- ClauseGuard: AI-powered insurance claim auditing tool. FastAPI backend + frontend UI.
- Target use case: demo/exhibition (header-based RBAC with no real auth is acceptable for this audience).
- User wants to develop a new frontend separately without disturbing the existing backend; read-only audit completed and awaiting approval.

## Brand personality & voice

- No explicit branding observed in the repo so far.

## Visual design & UX direction

- Current UI is a Streamlit dashboard (`streamlit_app.py`) with core flows: dashboard overview, document upload & search, claim analysis/audit report view.
- Any new frontend should mirror these flows and the backend's RBAC model (send `X-User-Role` / `X-User-Name` headers like `frontend/api_client.py` does).

## Decisions, constraints & rationale

- Backend: FastAPI + Uvicorn, entry `backend/main.py`, port 8000, app `backend.main:app`. Routers under `backend/api/v1/endpoints/` (system, policies, claims, documents, reports), prefix `/api/v1`; Swagger at `/docs`.
- API surface: policy CRUD + clause extraction; claim CRUD, analyze, batch-audit, analysis, verdict override; document upload/search/ask/chunks; report PDF export + override; health/status/reset-demo.
- Database: SQLite via SQLAlchemy at `./storage/clauseguard.db` — NOT Supabase/Postgres. Do not migrate or create a DB.
- Document pipeline: PDF parsing (PyMuPDF/pdfplumber/pytesseract OCR), clause chunking, embeddings (Gemini or mock), ChromaDB vector store. AI workflow: LangGraph claim analysis chain (retrieval → rule extraction → reviewer gate → analyzer → recommendation gate → report persistence).
- Existing frontend is Streamlit (port 8501), not React; no JS project exists (no package.json/vite config). Only dependency file: `requirements.txt`.
- No frontend/backend conflicts: CORS already whitelists `localhost:3000` and Streamlit ports; ports 3000/5173 free; docker-compose wires only backend + Streamlit.
- Agreed direction: build React app in isolated folder (proposed `frontend-react/`, Vite + TypeScript) with its own `package.json`; consume `http://localhost:8000/api/v1` unchanged; leave Streamlit until parity, then retire as separate step.
- Constraint: no edits/creates to backend, no API changes, no dependency installs into existing project.

## Open questions & assumptions

- Awaiting user approval of the React/Vite/TS proposal in `frontend-react/` before creating anything.
- Unresolved: whether to remove/retire Streamlit and its docker-compose service later; frontend stack preferences beyond the proposed Vite + TS; desired auth story beyond header-based RBAC.