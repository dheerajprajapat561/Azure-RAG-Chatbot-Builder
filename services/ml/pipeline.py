# ============================================================================
# TRAINING PIPELINE
# Orchestrates: extract → chunk → embed → build index for a company.
# Supports training from uploaded files or from MongoDB document chunks.
# ============================================================================

from __future__ import annotations

import logging
import time
from dataclasses import dataclass
from typing import Optional

import httpx
from pymongo import MongoClient
from pymongo.errors import ConfigurationError

from config import settings
from extractors import extract_text
from chunker import chunk_text, Chunk
from trainer import embed_chunks, build_faiss_index, save_index, load_index, query_index

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# MongoDB helpers
# ---------------------------------------------------------------------------

_mongo_client: Optional[MongoClient] = None


def _get_mongo() -> MongoClient:
    global _mongo_client
    if _mongo_client is None:
        _mongo_client = MongoClient(settings.MONGODB_URI)
    return _mongo_client


def _get_db():
    client = _get_mongo()
    try:
        default_db = client.get_default_database()
    except ConfigurationError:
        default_db = None

    return default_db or client[settings.MONGODB_DATABASE]


# ---------------------------------------------------------------------------
# Data classes
# ---------------------------------------------------------------------------


@dataclass
class TrainingResult:
    company_id: str
    total_documents: int
    total_chunks: int
    embedding_model: str
    duration_seconds: float
    status: str
    error: Optional[str] = None


# ---------------------------------------------------------------------------
# PIPELINE: train from uploaded file bytes
# ---------------------------------------------------------------------------


def train_from_file(
    company_id: str,
    filename: str,
    file_bytes: bytes,
    document_id: str,
    mime_type: Optional[str] = None,
) -> TrainingResult:
    """Extract, chunk, embed, and append to the company's FAISS index."""
    start = time.time()

    try:
        # 1. Extract
        text = extract_text(file_bytes, filename, mime_type)
        if not text.strip():
            return TrainingResult(
                company_id=company_id,
                total_documents=0,
                total_chunks=0,
                embedding_model=settings.EMBEDDING_MODEL,
                duration_seconds=time.time() - start,
                status="error",
                error="No text could be extracted from the file.",
            )

        # 2. Chunk
        chunks = chunk_text(
            text,
            max_chunk_tokens=settings.CHUNK_SIZE,
            overlap_tokens=settings.CHUNK_OVERLAP,
            metadata={"filename": filename, "document_id": document_id},
        )

        if not chunks:
            return TrainingResult(
                company_id=company_id,
                total_documents=0,
                total_chunks=0,
                embedding_model=settings.EMBEDDING_MODEL,
                duration_seconds=time.time() - start,
                status="error",
                error="Chunking produced zero chunks.",
            )

        # Cap chunk count per document
        chunks = chunks[: settings.MAX_CHUNKS_PER_DOC]

        # 3. Embed
        embeddings = embed_chunks(chunks)

        # 4. Build / merge index
        existing = load_index(company_id)
        if existing:
            import faiss
            import numpy as np

            old_index, old_meta = existing
            # Reconstruct old embeddings are not stored — rebuild from scratch
            # by loading the old index and adding new vectors
            old_index.add(embeddings)
            document_ids = [m.get("document_id", "") for m in old_meta] + [document_id] * len(chunks)
            all_chunks_meta = old_meta + [
                {
                    "chunk_index": c.chunk_index,
                    "content": c.content,
                    "char_start": c.char_start,
                    "char_end": c.char_end,
                    "token_estimate": c.token_estimate,
                    "document_id": document_id,
                    **c.metadata,
                }
                for c in chunks
            ]
            # Re-save
            import json
            from config import settings as s

            meta_path = s.MODEL_DIR / company_id / "chunks.json"
            meta_path.write_text(json.dumps(all_chunks_meta, ensure_ascii=False), encoding="utf-8")
            faiss.write_index(old_index, str(s.MODEL_DIR / company_id / "faiss.index"))
            logger.info("Appended %d chunks to existing index for company %s", len(chunks), company_id)
        else:
            index = build_faiss_index(embeddings)
            document_ids = [document_id] * len(chunks)
            save_index(company_id, index, chunks, document_ids)

        # 5. Also persist chunks to MongoDB for the Node RAG pipeline to use
        _persist_chunks_to_mongo(company_id, document_id, filename, chunks, embeddings)

        duration = time.time() - start
        logger.info(
            "Training from file completed: company=%s, doc=%s, chunks=%d, %.1fs",
            company_id, document_id, len(chunks), duration,
        )

        return TrainingResult(
            company_id=company_id,
            total_documents=1,
            total_chunks=len(chunks),
            embedding_model=settings.EMBEDDING_MODEL,
            duration_seconds=round(duration, 2),
            status="completed",
        )

    except Exception as exc:
        logger.error("Training from file failed: %s", exc, exc_info=True)
        return TrainingResult(
            company_id=company_id,
            total_documents=0,
            total_chunks=0,
            embedding_model=settings.EMBEDDING_MODEL,
            duration_seconds=round(time.time() - start, 2),
            status="error",
            error=str(exc),
        )


# ---------------------------------------------------------------------------
# PIPELINE: full retrain from all MongoDB documents for a company
# ---------------------------------------------------------------------------


def train_company_full(company_id: str) -> TrainingResult:
    """Rebuild the entire FAISS index for a company from its MongoDB chunks."""
    start = time.time()

    try:
        db = _get_db()
        cursor = db["documentchunks"].find(
            {"companyId": company_id},
            {"content": 1, "documentId": 1, "fileName": 1, "chunkIndex": 1, "pageNumber": 1},
        ).sort("chunkIndex", 1)

        raw_chunks: list[dict] = list(cursor)
        if not raw_chunks:
            return TrainingResult(
                company_id=company_id,
                total_documents=0,
                total_chunks=0,
                embedding_model=settings.EMBEDDING_MODEL,
                duration_seconds=round(time.time() - start, 2),
                status="completed",
                error="No existing chunks found for this company.",
            )

        chunks = [
            Chunk(
                content=rc["content"],
                chunk_index=rc.get("chunkIndex", i),
                char_start=0,
                char_end=len(rc["content"]),
                token_estimate=max(1, len(rc["content"]) // 4),
                metadata={
                    "filename": rc.get("fileName", ""),
                    "page_number": rc.get("pageNumber"),
                    "document_id": str(rc.get("documentId", "")),
                },
            )
            for i, rc in enumerate(raw_chunks)
        ]

        document_ids = [str(rc.get("documentId", "")) for rc in raw_chunks]

        embeddings = embed_chunks(chunks)
        index = build_faiss_index(embeddings)
        save_index(company_id, index, chunks, document_ids, extra_info={
            "total_documents": len(set(document_ids)),
        })

        duration = time.time() - start
        logger.info(
            "Full retrain completed: company=%s, chunks=%d, docs=%d, %.1fs",
            company_id, len(chunks), len(set(document_ids)), duration,
        )

        return TrainingResult(
            company_id=company_id,
            total_documents=len(set(document_ids)),
            total_chunks=len(chunks),
            embedding_model=settings.EMBEDDING_MODEL,
            duration_seconds=round(duration, 2),
            status="completed",
        )

    except Exception as exc:
        logger.error("Full retrain failed: %s", exc, exc_info=True)
        return TrainingResult(
            company_id=company_id,
            total_documents=0,
            total_chunks=0,
            embedding_model=settings.EMBEDDING_MODEL,
            duration_seconds=round(time.time() - start, 2),
            status="error",
            error=str(exc),
        )


# ---------------------------------------------------------------------------
# SEARCH: query the FAISS index directly
# ---------------------------------------------------------------------------


def search(company_id: str, query: str, top_k: int = 10) -> list[dict]:
    return query_index(company_id, query, top_k)


# ---------------------------------------------------------------------------
# MongoDB persistence
# ---------------------------------------------------------------------------


def _persist_chunks_to_mongo(
    company_id: str,
    document_id: str,
    filename: str,
    chunks: list[Chunk],
    embeddings,
):
    """Upsert chunks into MongoDB so the Node RAG pipeline also benefits."""
    import uuid

    db = _get_db()
    collection = db["documentchunks"]

    operations = []
    for i, chunk in enumerate(chunks):
        ext_id = str(uuid.uuid4())
        embedding_list = embeddings[i].tolist() if embeddings is not None else None
        operations.append({
            "updateOne": {
                "filter": {"companyId": company_id, "documentId": document_id, "chunkIndex": chunk.chunk_index},
                "update": {"$set": {
                    "externalId": ext_id,
                    "companyId": company_id,
                    "documentId": document_id,
                    "content": chunk.content,
                    "embedding": embedding_list,
                    "chunkIndex": chunk.chunk_index,
                    "fileName": filename,
                    "metadata": chunk.metadata,
                }},
                "upsert": True,
            }
        })

    if operations:
        from pymongo import UpdateOne

        bulk_ops = [
            UpdateOne(
                op["updateOne"]["filter"],
                op["updateOne"]["update"],
                upsert=op["updateOne"].get("upsert", False),
            )
            for op in operations
        ]
        result = collection.bulk_write(bulk_ops, ordered=False)
        logger.info(
            "Persisted %d chunks to MongoDB (upserted=%d, modified=%d)",
            len(chunks), result.upserted_count, result.modified_count,
        )


# ---------------------------------------------------------------------------
# Notify the Node API that training finished
# ---------------------------------------------------------------------------


async def notify_api_training_complete(
    company_id: str,
    document_id: str,
    result: TrainingResult,
):
    """POST back to the Node API so it can update document status."""
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            await client.post(
                f"{settings.API_CALLBACK_URL}/ml/training-complete",
                json={
                    "companyId": company_id,
                    "documentId": document_id,
                    "status": result.status,
                    "totalChunks": result.total_chunks,
                    "embeddingModel": result.embedding_model,
                    "durationSeconds": result.duration_seconds,
                    "error": result.error,
                },
            )
    except Exception as exc:
        logger.warning("Failed to notify Node API: %s", exc)
