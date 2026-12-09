"""ChromaDB Vector Store Integration for ClauseGuard.

Provides persistent vector indexing, metadata-filtered similarity search, and
maintenance operations for DocumentChunk entities.
"""

from pathlib import Path
import re
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field
import chromadb
from chromadb.config import Settings as ChromaSettings
from backend.core.config import get_settings, Settings
from backend.core.logging_config import logger
from backend.models.document_chunk import DocumentChunk
from backend.services.embeddings_service import EmbeddingsService, get_embeddings_service


class VectorSearchResult(BaseModel):
    """Normalized search result retrieved from ChromaDB."""

    chunk_id: int
    text: str
    document_id: Optional[int] = None
    document_type: str = "other"
    policy_id: Optional[int] = None
    claim_id: Optional[int] = None
    clause_or_section_ref: Optional[str] = None
    page_number: int = 1
    chunk_index: int = 0
    distance: Optional[float] = None
    similarity_score: Optional[float] = None
    metadata: Dict[str, Any] = Field(default_factory=dict)
    filename: Optional[str] = None


class VectorStore:
    """Manages persistent ChromaDB vector storage, chunk upsert, and metadata-filtered retrieval."""

    def __init__(
        self,
        persist_directory: Optional[Path] = None,
        collection_name: Optional[str] = None,
        embeddings_service: Optional[EmbeddingsService] = None,
        settings: Optional[Settings] = None,
    ):
        self.settings = settings or get_settings()
        self.persist_directory = Path(persist_directory or self.settings.chroma_dir).resolve()
        self.collection_name = collection_name or self.settings.chroma_collection_name
        self.embeddings_service = embeddings_service or get_embeddings_service()

        self.persist_directory.mkdir(parents=True, exist_ok=True)
        self._client = chromadb.PersistentClient(
            path=str(self.persist_directory),
            settings=ChromaSettings(anonymized_telemetry=False, is_persistent=True),
        )
        self._collection = None

    def get_collection(self) -> chromadb.Collection:
        """Retrieves or creates the target ChromaDB collection."""
        if self._collection is None:
            self._collection = self._client.get_or_create_collection(
                name=self.collection_name,
                metadata={"hnsw:space": "cosine"},
            )
        return self._collection

    def _normalize_metadata(self, chunk: DocumentChunk) -> Dict[str, Any]:
        """Normalizes DocumentChunk metadata into ChromaDB-compatible primitive scalar types."""
        meta = {
            "chunk_id": int(chunk.id),
            "claim_document_id": int(chunk.claim_document_id or 0),
            "policy_id": int(chunk.policy_id or 0),
            "claim_id": int(chunk.claim_id or 0),
            "chunk_index": int(chunk.chunk_index),
            "clause_or_section_ref": str(chunk.clause_or_section_ref or ""),
            "page_number": int(chunk.page_number),
            "document_type": str(chunk.metadata_json.get("document_type", "other")),
            "filename": str(chunk.metadata_json.get("filename", "")),
            "char_count": int(len(chunk.text)),
        }
        return meta

    def upsert_chunk(self, chunk: DocumentChunk) -> str:
        """Index or update a single DocumentChunk vector."""
        vec_id = f"chunk_{chunk.id}"
        embedding = self.embeddings_service.embed_text(chunk.text)
        metadata = self._normalize_metadata(chunk)

        collection = self.get_collection()
        collection.upsert(
            ids=[vec_id],
            embeddings=[embedding],
            documents=[chunk.text],
            metadatas=[metadata],
        )
        return vec_id

    def upsert_chunks(self, chunks: List[DocumentChunk]) -> int:
        """Index or update a batch of DocumentChunks in ChromaDB."""
        if not chunks:
            return 0

        ids = [f"chunk_{c.id}" for c in chunks]
        texts = [c.text for c in chunks]
        metadatas = [self._normalize_metadata(c) for c in chunks]
        embeddings = self.embeddings_service.embed_batch(texts)

        collection = self.get_collection()
        collection.upsert(
            ids=ids,
            embeddings=embeddings,
            documents=texts,
            metadatas=metadatas,
        )
        logger.info(f"Successfully upserted {len(chunks)} chunks into ChromaDB '{self.collection_name}'")
        return len(chunks)

    def count(self) -> int:
        """Total number of vectors in the collection."""
        return self.get_collection().count()

    @staticmethod
    def _extract_tokens(text: str) -> set[str]:
        """Extract normalized alphanumeric tokens, filtering common stopwords."""
        stopwords = {
            "the", "and", "for", "are", "was", "were", "with", "this", "that",
            "from", "have", "has", "had", "does", "did", "not", "into", "any",
            "can", "will", "about", "there", "what", "when", "where", "which",
            "who", "how", "why", "per", "all", "its", "their", "our", "your",
        }
        all_tokens = re.findall(r"[a-z0-9]{2,}", (text or "").lower())
        filtered = {t for t in all_tokens if len(t) > 2 and t not in stopwords}
        return filtered or set(all_tokens)

    def _keyword_boost_rerank(
        self,
        results: List[VectorSearchResult],
        query_text: str,
        boost_weight: float = 0.5,
    ) -> List[VectorSearchResult]:
        """Boost and re-rank results by keyword overlap between query and chunk text.

        Computes normalized term overlap between query tokens and chunk text,
        adding a weighted boost to similarity_score so exact term matches (e.g.
        "rent", "deposit", "notice", "deductible") surface at the top even under
        MockEmbeddingProvider.
        """
        query_terms = self._extract_tokens(query_text)
        if not query_terms:
            return results

        scored: List[tuple[int, float, VectorSearchResult]] = []
        for r in results:
            chunk_words = self._extract_tokens(r.text)
            overlap = len(query_terms & chunk_words)
            if overlap > 0:
                boost = boost_weight * (overlap / len(query_terms))
                r.similarity_score = min(1.0, (r.similarity_score or 0.0) + boost)
            scored.append((overlap, r.similarity_score or 0.0, r))

        # Sort primarily by whether keywords overlap & boosted similarity_score
        scored.sort(key=lambda item: (item[0] > 0, item[1]), reverse=True)
        return [item[2] for item in scored]

    @staticmethod
    def _build_where_filter(
        claim_document_id: Optional[int] = None,
        filename: Optional[str] = None,
        policy_id: Optional[int] = None,
        claim_id: Optional[int] = None,
        document_type: Optional[str] = None,
    ) -> Optional[Dict[str, Any]]:
        """Build a ChromaDB `where` metadata filter from optional scope arguments."""
        filter_conditions: List[Dict[str, Any]] = []
        if claim_document_id is not None:
            filter_conditions.append({"claim_document_id": {"$eq": int(claim_document_id)}})
        if filename is not None and filename.strip():
            filter_conditions.append({"filename": {"$eq": filename.strip()}})
        if policy_id is not None:
            filter_conditions.append({"policy_id": {"$eq": int(policy_id)}})
        if claim_id is not None:
            filter_conditions.append({"claim_id": {"$eq": int(claim_id)}})
        if document_type is not None and document_type.strip():
            filter_conditions.append({"document_type": {"$eq": document_type.strip()}})

        if not filter_conditions:
            return None
        return filter_conditions[0] if len(filter_conditions) == 1 else {"$and": filter_conditions}

    def query_similar(
        self,
        query_text: str,
        top_k: int = 5,
        where: Optional[Dict[str, Any]] = None,
        claim_document_id: Optional[int] = None,
        filename: Optional[str] = None,
        policy_id: Optional[int] = None,
        claim_id: Optional[int] = None,
        document_type: Optional[str] = None,
        strict_scope: bool = True,
        apply_keyword_boost: bool = True,
    ) -> List[VectorSearchResult]:
        """Perform semantic similarity search with optional metadata filtering.

        When any filter (`where` or explicit scope args) is provided, strict scoping
        is enforced: this method NEVER falls back to unscoped global collection search.
        """
        collection = self.get_collection()
        total_items = collection.count()
        if total_items == 0:
            return []

        effective_where = where
        if effective_where is None:
            effective_where = self._build_where_filter(
                claim_document_id=claim_document_id,
                filename=filename,
                policy_id=policy_id,
                claim_id=claim_id,
                document_type=document_type,
            )

        # Fetch extra candidates when keyword-boost reranking is active so exact-term
        # matches inside the scoped subset are not missed by random mock embeddings.
        candidate_k = min(max(top_k * 5, 50), total_items) if apply_keyword_boost else min(top_k, total_items)
        query_vec = self.embeddings_service.embed_query(query_text)

        query_kwargs: Dict[str, Any] = {
            "query_embeddings": [query_vec],
            "n_results": candidate_k,
            "include": ["documents", "metadatas", "distances"],
        }
        if effective_where:
            query_kwargs["where"] = effective_where

        try:
            results = collection.query(**query_kwargs)
        except Exception as e:
            logger.error(f"ChromaDB query failed with filter {effective_where}: {e}")
            # Strictly NEVER fall back to unscoped global collection search when filtered.
            return []

        search_results: List[VectorSearchResult] = []
        if not results or not results.get("ids") or not results["ids"][0]:
            return []

        ids = results["ids"][0]
        docs = results["documents"][0] if results.get("documents") else [""] * len(ids)
        metas = results["metadatas"][0] if results.get("metadatas") else [{}] * len(ids)
        distances = results["distances"][0] if results.get("distances") else [0.0] * len(ids)

        for chunk_vec_id, doc_text, meta, dist in zip(ids, docs, metas, distances):
            chunk_id_int = meta.get("chunk_id")
            if chunk_id_int is None:
                try:
                    chunk_id_int = int(chunk_vec_id.replace("chunk_", ""))
                except Exception:
                    chunk_id_int = 0

            # Cosine distance to similarity score: similarity = 1 - distance (bounded 0–1)
            similarity = max(0.0, min(1.0, 1.0 - (dist if dist is not None else 0.0)))

            search_results.append(
                VectorSearchResult(
                    chunk_id=chunk_id_int,
                    text=doc_text,
                    document_id=meta.get("claim_document_id") if meta.get("claim_document_id") != 0 else None,
                    document_type=meta.get("document_type", "other"),
                    policy_id=meta.get("policy_id") if meta.get("policy_id") != 0 else None,
                    claim_id=meta.get("claim_id") if meta.get("claim_id") != 0 else None,
                    clause_or_section_ref=meta.get("clause_or_section_ref") or None,
                    page_number=meta.get("page_number", 1),
                    chunk_index=meta.get("chunk_index", 0),
                    distance=dist,
                    similarity_score=similarity,
                    metadata=meta,
                    filename=meta.get("filename") or None,
                )
            )

        if apply_keyword_boost and search_results:
            search_results = self._keyword_boost_rerank(search_results, query_text)

        return search_results[:top_k]

    def query_scoped(
        self,
        query_text: str,
        top_k: int = 5,
        claim_document_id: Optional[int] = None,
        filename: Optional[str] = None,
        policy_id: Optional[int] = None,
        claim_id: Optional[int] = None,
        document_type: Optional[str] = None,
    ) -> List[VectorSearchResult]:
        """Strictly scoped semantic search — NEVER falls back to global collection search.

        At least one scope filter must be provided. Returns an empty list (not global results)
        when no chunks exist for the specified scope, preventing cross-document contamination.
        """
        where = self._build_where_filter(
            claim_document_id=claim_document_id,
            filename=filename,
            policy_id=policy_id,
            claim_id=claim_id,
            document_type=document_type,
        )

        if not where:
            raise ValueError(
                "query_scoped requires at least one scope filter "
                "(claim_document_id, filename, policy_id, claim_id, or document_type)."
            )

        return self.query_similar(
            query_text=query_text,
            top_k=top_k,
            where=where,
            strict_scope=True,
            apply_keyword_boost=True,
        )

    def query_document_chunks(
        self,
        query_text: str,
        claim_document_id: Optional[int] = None,
        filename: Optional[str] = None,
        top_k: int = 5,
    ) -> List[VectorSearchResult]:
        """Strictly scoped search retrieving chunks for a single document (by ID and/or filename)."""
        return self.query_scoped(
            query_text=query_text,
            top_k=top_k,
            claim_document_id=claim_document_id,
            filename=filename,
        )

    def query_policy_chunks(
        self, query_text: str, policy_id: int, top_k: int = 5
    ) -> List[VectorSearchResult]:
        """Strictly scoped search retrieving relevant policy clauses for a specific policy."""
        return self.query_scoped(
            query_text=query_text,
            top_k=top_k,
            policy_id=policy_id,
        )

    def query_claim_chunks(
        self, query_text: str, claim_id: int, top_k: int = 5
    ) -> List[VectorSearchResult]:
        """Strictly scoped search retrieving relevant chunks for a specific claim."""
        return self.query_scoped(
            query_text=query_text,
            top_k=top_k,
            claim_id=claim_id,
        )

    def query_by_document_type(
        self,
        query_text: str,
        doc_type: str,
        policy_id: Optional[int] = None,
        claim_id: Optional[int] = None,
        claim_document_id: Optional[int] = None,
        filename: Optional[str] = None,
        top_k: int = 5,
    ) -> List[VectorSearchResult]:
        """Retrieve chunks filtered by document_type and optional document/policy/claim scope."""
        return self.query_scoped(
            query_text=query_text,
            top_k=top_k,
            claim_document_id=claim_document_id,
            filename=filename,
            policy_id=policy_id,
            claim_id=claim_id,
            document_type=doc_type,
        )

    def delete_chunk_vector(self, chunk_id: int) -> None:
        """Deletes a vector corresponding to a specific DocumentChunk ID."""
        vec_id = f"chunk_{chunk_id}"
        collection = self.get_collection()
        collection.delete(ids=[vec_id])

    def delete_document_vectors(self, claim_document_id: int) -> None:
        """Deletes all vectors belonging to a specific claim document."""
        collection = self.get_collection()
        collection.delete(where={"claim_document_id": int(claim_document_id)})

    def delete_policy_vectors(self, policy_id: int) -> None:
        """Deletes all vectors belonging to a policy."""
        collection = self.get_collection()
        collection.delete(where={"policy_id": int(policy_id)})

    def delete_claim_vectors(self, claim_id: int) -> None:
        """Deletes all vectors belonging to a claim."""
        collection = self.get_collection()
        collection.delete(where={"claim_id": int(claim_id)})

    def reset_collection(self) -> None:
        """Deletes and re-creates the collection for testing/maintenance."""
        try:
            self._client.delete_collection(name=self.collection_name)
        except Exception:
            pass
        self._collection = None
        self.get_collection()


def get_vector_store(
    persist_directory: Optional[Path] = None,
    collection_name: Optional[str] = None,
    embeddings_service: Optional[EmbeddingsService] = None,
) -> VectorStore:
    """Factory creating configured VectorStore instance."""
    return VectorStore(
        persist_directory=persist_directory,
        collection_name=collection_name,
        embeddings_service=embeddings_service,
    )
