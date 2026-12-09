# Project memory

## Product intent & audience

- ClauseGuard: AI-powered insurance claim auditing tool. FastAPI backend + frontend UI.
- Target use case: demo/exhibition (header-based RBAC with no real auth is acceptable for this audience).
- Direction: build a new React frontend in isolation; Streamlit remains until parity, then retire as a separate step.

## Brand personality & voice

- No explicit branding observed in the repo so far.

## Visual design & UX direction

- New frontend must mirror Streamlit flows: dashboard overview, document upload & search, claim analysis/audit report view.
- RBAC UI pattern: role switcher state via `useRoleContext`; every API call sends `X-User-Role` / `X-User-Name` headers like `frontend/api_client.py`.

## Decisions, constraints & rationale

- Backend (unchanged, read-only reference): FastAPI + Uvicorn, `backend/main.py`, port 8000, routers under `backend/api/v1/endpoints/`, prefix `/api/v1`, Swagger at `/docs`. SQLite at `./storage/clauseguard.db` — not Supabase/Postgres, do not migrate.
- API surface: policy CRUD + clause extraction; claim CRUD, analyze, batch-audit, analysis, verdict override; document upload/search/ask/chunks; report PDF export + override; health/status/reset-demo. PDF export returns binary — not plain JSON.
- Pipeline: PDF parsing (PyMuPDF/pdfplumber/pytesseract OCR), chunking, embeddings (Gemini or mock), ChromaDB; LangGraph analysis chain (retrieval → rule extraction → reviewer gate → analyzer → recommendation gate → report persistence).
- Repo protection (hard constraint): never modify `backend/`, `streamlit_app.py`, `frontend/`, API routes/schemas, SQLite DB, Dockerfiles, docker-compose.yml, `requirements.txt`, ML/LangGraph workflows; no deletions/renames; changes only inside `frontend-react/`.
- Approved architecture: `frontend-react/` with React 18 + Vite 5 + TypeScript + Tailwind CSS 3 + lucide-react, own `package.json`; Vite dev server pinned to port 3000 (CORS already allows it). API base `http://127.0.0.1:8000/api/v1`, overridable via `VITE_CLAUSEGUARD_API_URL`.
- Foundation built and verified (tsc + production build pass): config in `src/config.ts`; typed schemas in `src/types/api.ts` mirroring real Pydantic schemas and exact enum values; centralized `src/services/apiClient.ts` mirroring Streamlit client's endpoints, headers, and error handling — no invented endpoints/fields; hooks `useSystemStatus`, `useRoleContext`. Empty `components/`, `pages/`, `assets/` dirs pending first views (tooling drops empty dirs).
- Incremental approach: foundation first, dashboard views next — not yet implemented.

## Open questions & assumptions

- Next step pending user go-ahead: build dashboard views (system overview, upload & search, audit report) on the new foundation.
- Unresolved: whether/when to remove Streamlit and its docker-compose service; auth story beyond header-based RBAC; any specific visual/brand preferences (none expressed yet).