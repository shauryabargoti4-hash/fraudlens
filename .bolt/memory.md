# Project memory

## Product intent & audience

- ClauseGuard: AI-powered insurance claim auditing tool. FastAPI backend + React frontend.
- Target use case: demo/exhibition (header-based RBAC, no real auth).
- Direction: new React frontend in `frontend-react/` replaces Streamlit; Streamlit remains until parity, then retire as a separate step.
- Positioned as a "premium Apple-inspired insurance intelligence product" — not a generic AI dashboard.

## Brand personality & voice

- Premium, editorial, Apple-inspired; crisp black typography on white, Swiss-style italic headings, Helvetica Neue/Inter.
- Hero copy on Overview: "Clarity beyond the claim." with fraud/policy-contradiction/loophole supporting text.

## Visual design & UX direction

- Strong visible glassmorphism: frosted panels/buttons with `backdrop-blur` on surfaces only, never on text; white background, ambient background orbs; 8px spacing system throughout.
- Horizontal glass navigation of five numbered tabs (01–05) with icons and equal spacing, clear active state; horizontally scrollable on mobile; stacked sections, touch-friendly, no page overflow.
- Contributor marquee: continuous right-to-left infinite loop at top (five names with dot separators), pauses on hover, disabled under reduced-motion.
- Live tabs: Overview, Document Analysis, Investigation History. Fraud Detection and Policy Intelligence are visible but rendered as disabled placeholders — no fake functionality for unfinished sections.
- Consistent loading, empty, error (with retry), and success states across screens.

## Decisions, constraints & rationale

- Backend (read-only reference): FastAPI + Uvicorn, port 8000, prefix `/api/v1`, Swagger at `/docs`. SQLite at `./storage/clauseguard.db` — do not migrate.
- Hard constraint: only modify `frontend-react/`; never touch `backend/`, `frontend/`, `streamlit_app.py`, `storage/`, `sample_data/`, `scripts/`, `tests/`, `requirements.txt`, Dockerfiles, docker-compose, ML/LangGraph workflows; no deletions/renames.
- Stack: React 18 + Vite 5 + TypeScript + Tailwind CSS 3 + lucide-react; Vite dev server on port 3000; API base via `VITE_API_BASE_URL` (default `http://127.0.0.1:8000/api/v1`); RBAC via `X-User-Role`/`X-User-Name` headers on every call.
- Architecture: typed schemas in `src/types/api.ts` mirroring Pydantic schemas; centralized service layer (`services/api.ts`, `system.ts`, `documents.ts`, `claims.ts`, `reports.ts`) with `getJson`/`postJson`/`putJson`/`delJson`; components organized under `layout/`, `glass/`, `navigation/`, `dashboard/`, `documents/`, `investigations/`. Original foundation `apiClient.ts` was removed as superseded by the service modules.
- Built and verified (tsc + production build pass), all three screens implemented with real data only:
  - Overview: hero, key metrics + system health from `/system/status`, risk distribution + recent activity from real claims, working quick actions.
  - Document Analysis: drag-and-drop upload with progress, validation matching backend types + 25 MB limit, Claim/Policy ID association; semantic search; grounded Q&A showing real answers, citations, page refs, match scores.
  - Investigation History: searchable/filterable claims table, audit report view (verdict, risk/confidence, calculations, fraud signals, loopholes, missing docs, verdict-change conditions), run analysis triggers real LangGraph pipeline, PDF export via real endpoint.
- Endpoint integration status: working — health, system status, claims list, claim analyze + fetch analysis, document upload/search/ask, PDF export by claim. Not wired (service layer already covers): policy CRUD, batch audit, verdict override, per-report PDF export, chunk listing, demo reset.
- Upload constraints: PDF/TXT/PNG/JPG/JPEG/TIFF, 25 MB max (client-side + backend validation).

## Open questions & assumptions

- Unbuilt tabs (Fraud Detection, Policy Intelligence) await a future phase; verify remaining endpoints then.
- Unresolved: whether/when to remove Streamlit and its docker-compose service; auth story beyond header-based RBAC.
- Contributor marquee spelling taken verbatim from user ("VEDANT POPLAITKAR") — confirm if uncertain.