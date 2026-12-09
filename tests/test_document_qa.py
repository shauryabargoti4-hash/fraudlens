"""Tests for the document Q&A endpoint and strict cross-document scoping.

Covers:
1. Grounded answer with correct citations and highlight_terms.
2. Unmatched / no-chunks scope returns grounded=False.
3. Endpoint returns HTTP 200.
4. Cross-document isolation: querying rent agreement never leaks health insurance chunks.
5. Keyword boost surfaces exact term matches under MockEmbeddingProvider.
"""

from pathlib import Path
import pytest
from fastapi.testclient import TestClient
from backend.models.document_chunk import DocumentChunk
from backend.services.embeddings_service import EmbeddingsService, MockEmbeddingProvider
from backend.services.vector_store import VectorStore


# ---------------------------------------------------------------------------
# Shared fixtures
# ---------------------------------------------------------------------------

@pytest.fixture
def isolated_vector_store(tmp_path: Path) -> VectorStore:
    """Isolated in-memory-equivalent VectorStore backed by a temp directory."""
    embeddings = EmbeddingsService(provider=MockEmbeddingProvider(dimension=64))
    vs = VectorStore(
        persist_directory=tmp_path / "qa_chroma",
        collection_name="qa_test_col",
        embeddings_service=embeddings,
    )
    vs.reset_collection()
    return vs


def _health_insurance_chunks():
    """Chunks from a health insurance policy (claim_document_id=10, policy_id=1)."""
    return [
        DocumentChunk(
            id=1001,
            claim_document_id=10,
            policy_id=1,
            claim_id=None,
            chunk_index=0,
            clause_or_section_ref="SEC-3.1",
            page_number=3,
            text="The deductible for inpatient hospital admission is $500 per episode. Hospitalization beyond 30 days is excluded from coverage.",
            metadata_json={"document_type": "policy_document", "filename": "apex_shield_policy.pdf"},
        ),
        DocumentChunk(
            id=1002,
            claim_document_id=10,
            policy_id=1,
            claim_id=None,
            chunk_index=1,
            clause_or_section_ref="SEC-4.2",
            page_number=4,
            text="Pre-existing conditions are covered after a waiting period of 24 months from policy inception.",
            metadata_json={"document_type": "policy_document", "filename": "apex_shield_policy.pdf"},
        ),
    ]


def _rent_agreement_chunks():
    """Chunks from a rent agreement (claim_document_id=20, policy_id=None)."""
    return [
        DocumentChunk(
            id=2001,
            claim_document_id=20,
            policy_id=None,
            claim_id=None,
            chunk_index=0,
            clause_or_section_ref="Clause 3",
            page_number=1,
            text="The monthly rent is INR 25,000 payable on or before the 5th of each month. A security deposit of three months' rent is required.",
            metadata_json={"document_type": "other", "filename": "rent_agreement.pdf"},
        ),
        DocumentChunk(
            id=2002,
            claim_document_id=20,
            policy_id=None,
            claim_id=None,
            chunk_index=1,
            clause_or_section_ref="Clause 7",
            page_number=2,
            text="Either party may terminate this rent agreement by giving 60 days written notice to the other party.",
            metadata_json={"document_type": "other", "filename": "rent_agreement.pdf"},
        ),
    ]


# ---------------------------------------------------------------------------
# 1. Cross-document isolation: rent query returns ONLY rent chunks
# ---------------------------------------------------------------------------

def test_scoped_query_returns_only_rent_chunks(isolated_vector_store: VectorStore):
    """Indexing two documents and querying with rent's claim_document_id returns
    zero health-insurance chunks (no cross-document contamination)."""
    all_chunks = _health_insurance_chunks() + _rent_agreement_chunks()
    isolated_vector_store.upsert_chunks(all_chunks)

    results = isolated_vector_store.query_scoped(
        query_text="rent deposit notice period",
        top_k=10,
        claim_document_id=20,  # rent agreement only
    )

    assert len(results) > 0, "Expected rent chunks to be returned"
    for r in results:
        assert r.document_id == 20, (
            f"Chunk {r.chunk_id} belongs to document_id={r.document_id}, "
            "but only document_id=20 (rent agreement) should be returned."
        )
        # Must never include health insurance chunk IDs
        assert r.chunk_id not in {1001, 1002}, (
            f"Health insurance chunk {r.chunk_id} leaked into rent-scoped results!"
        )


def test_scoped_query_returns_only_health_chunks(isolated_vector_store: VectorStore):
    """Querying with health policy's claim_document_id returns zero rent chunks."""
    isolated_vector_store.upsert_chunks(_health_insurance_chunks() + _rent_agreement_chunks())

    results = isolated_vector_store.query_scoped(
        query_text="deductible hospitalization coverage",
        top_k=10,
        claim_document_id=10,  # health policy only
    )

    assert len(results) > 0
    for r in results:
        assert r.document_id == 10, (
            f"Chunk {r.chunk_id} from document_id={r.document_id} leaked into health-policy scope!"
        )
        assert r.chunk_id not in {2001, 2002}, (
            f"Rent agreement chunk {r.chunk_id} leaked into health-policy scoped results!"
        )


# ---------------------------------------------------------------------------
# 2. No chunks for scope → empty list (not global fallback)
# ---------------------------------------------------------------------------

def test_scoped_query_nonexistent_document_returns_empty(isolated_vector_store: VectorStore):
    """Querying for a claim_document_id that has no indexed chunks returns []
    rather than falling back to global unscoped search."""
    isolated_vector_store.upsert_chunks(_health_insurance_chunks())  # only health doc indexed

    results = isolated_vector_store.query_scoped(
        query_text="rent deposit notice",
        top_k=5,
        claim_document_id=999,  # does not exist
    )

    assert results == [], (
        "Expected empty list for unrecognized document scope, "
        f"but got {len(results)} results (possible global fallback!)."
    )


# ---------------------------------------------------------------------------
# 3. Keyword boost surfaces exact term matches
# ---------------------------------------------------------------------------

def test_keyword_boost_surfaces_rent_term(isolated_vector_store: VectorStore):
    """Under MockEmbeddingProvider (random similarity), the keyword boost should
    place the chunk containing 'rent' at the top when querying 'rent'."""
    isolated_vector_store.upsert_chunks(_rent_agreement_chunks())

    results = isolated_vector_store.query_scoped(
        query_text="rent",
        top_k=5,
        claim_document_id=20,
    )

    assert len(results) >= 1
    # The chunk that explicitly mentions "rent" multiple times should rank first
    top_text = results[0].text.lower()
    assert "rent" in top_text, (
        f"Expected the top result to contain 'rent', but got: {top_text[:80]}"
    )


def test_keyword_boost_surfaces_deposit_term(isolated_vector_store: VectorStore):
    """Keyword 'deposit' should boost the rent chunk over the notice-period chunk."""
    isolated_vector_store.upsert_chunks(_rent_agreement_chunks())

    results = isolated_vector_store.query_scoped(
        query_text="security deposit amount",
        top_k=5,
        claim_document_id=20,
    )

    assert len(results) >= 1
    # Chunk 2001 mentions "security deposit"
    assert results[0].chunk_id == 2001, (
        f"Expected chunk 2001 (deposit) at top, got chunk {results[0].chunk_id}"
    )


# ---------------------------------------------------------------------------
# 4. query_scoped raises ValueError when no scope filter is provided
# ---------------------------------------------------------------------------

def test_query_scoped_requires_at_least_one_filter(isolated_vector_store: VectorStore):
    """query_scoped must raise ValueError when called with no scope filters at all."""
    isolated_vector_store.upsert_chunks(_health_insurance_chunks())
    with pytest.raises(ValueError, match="at least one scope filter"):
        isolated_vector_store.query_scoped(query_text="deductible", top_k=5)


# ---------------------------------------------------------------------------
# 5. HTTP endpoint tests (using FastAPI TestClient with conftest fixtures)
# ---------------------------------------------------------------------------

@pytest.fixture
def ask_client(client, tmp_path: Path):
    """TestClient that overrides VectorStore and LLMProvider with isolated test doubles."""
    from backend.api.v1.endpoints.documents import get_llm_provider_dep, get_vector_store_dep
    from backend.services.llm_provider import MockLLMProvider

    embeddings = EmbeddingsService(provider=MockEmbeddingProvider(dimension=64))
    test_vs = VectorStore(
        persist_directory=tmp_path / "api_chroma",
        collection_name="api_test_col",
        embeddings_service=embeddings,
    )
    test_vs.reset_collection()
    # Include an extra rent chunk that shares policy_id=1 with apex_shield_policy.pdf
    shared_policy_rent = DocumentChunk(
        id=2003,
        claim_document_id=None,
        policy_id=1,
        claim_id=None,
        chunk_index=2,
        clause_or_section_ref="Clause 9",
        page_number=2,
        text="Landlord and tenant agree the monthly rent increases by 5% upon renewal.",
        metadata_json={"document_type": "other", "filename": "rent_agreement.pdf"},
    )
    test_vs.upsert_chunks(_health_insurance_chunks() + _rent_agreement_chunks() + [shared_policy_rent])

    from backend.main import app
    app.dependency_overrides[get_vector_store_dep] = lambda: test_vs
    app.dependency_overrides[get_llm_provider_dep] = lambda: MockLLMProvider()
    yield client
    app.dependency_overrides.pop(get_vector_store_dep, None)
    app.dependency_overrides.pop(get_llm_provider_dep, None)


def test_ask_endpoint_returns_200(ask_client):
    """POST /api/v1/documents/ask returns HTTP 200."""
    resp = ask_client.post(
        "/api/v1/documents/ask",
        json={"question": "What is the deductible?", "top_k": 3, "claim_document_id": 10},
    )
    assert resp.status_code == 200


def test_ask_endpoint_grounded_answer_with_citations(ask_client):
    """When chunks exist for the given scope, grounded=True, citations & highlight_terms are populated."""
    resp = ask_client.post(
        "/api/v1/documents/ask",
        json={
            "question": "What is the deductible for hospitalization?",
            "top_k": 3,
            "claim_document_id": 10,
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data.get("grounded") is True
    assert data.get("model_used") == "mock-gemini-model"
    assert data.get("fallback_used") is False
    citations = data.get("citations") or []
    assert len(citations) > 0
    assert data.get("answer") is not None and len(data["answer"]) > 0
    assert "deductible" in citations[0].get("highlight_terms", [])
    # Sources must only come from health document (claim_document_id=10)
    for src in citations:
        assert src.get("document_id") == 10


def test_ask_endpoint_unmatched_scope_returns_grounded_false(ask_client):
    """When no chunks exist for the given scope, grounded=False is returned without global fallback."""
    resp = ask_client.post(
        "/api/v1/documents/ask",
        json={
            "question": "What are the lease terms?",
            "top_k": 5,
            "claim_document_id": 9999,
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data.get("grounded") is False
    assert "No indexed chunks found for the selected document" in data.get("answer", "")
    assert data.get("citations") == []
    assert data.get("sources") == []


def test_ask_endpoint_no_cross_document_leak_via_api(ask_client):
    """API endpoint must not return health insurance chunks when querying rent document scope."""
    resp = ask_client.post(
        "/api/v1/documents/ask",
        json={
            "question": "What is the security deposit and notice period?",
            "top_k": 5,
            "claim_document_id": 20,  # rent agreement only
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data.get("grounded") is True
    for src in data.get("citations", []):
        assert src.get("document_id") == 20, (
            f"Chunk from document_id={src.get('document_id')} leaked into rent-scoped API response!"
        )
        assert src.get("chunk_id") not in {1001, 1002}


def test_ask_endpoint_filename_scope_isolates_shared_policy(ask_client):
    """Querying with filename='rent_agreement.pdf' returns ONLY rent chunks, zero apex_shield_policy.pdf chunks."""
    resp = ask_client.post(
        "/api/v1/documents/ask",
        json={
            "question": "What is the monthly rent and deposit?",
            "top_k": 5,
            "filename": "rent_agreement.pdf",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data.get("grounded") is True
    citations = data.get("citations", [])
    assert len(citations) > 0
    for src in citations:
        assert src.get("filename") == "rent_agreement.pdf"
        assert src.get("chunk_id") not in {1001, 1002}
    # Keyword boost ensures 'rent' appears in top chunk
    assert "rent" in citations[0]["text"].lower()
    assert "rent" in citations[0].get("highlight_terms", [])
