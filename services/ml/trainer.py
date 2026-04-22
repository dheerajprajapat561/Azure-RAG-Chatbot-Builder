# ============================================================================
# EMBEDDING + FAISS TRAINER
# Generates sentence-transformer embeddings, builds a FAISS index per company,
# and persists it alongside the chunk metadata so the Node API can query it.
# ============================================================================

from __future__ import annotations

import json
import logging
import shutil
import time
from pathlib import Path
from typing import Optional

import faiss
import numpy as np
from sentence_transformers import SentenceTransformer

from config import settings
from chunker import Chunk

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Lazy-loaded model singleton
# ---------------------------------------------------------------------------

_model: Optional[SentenceTransformer] = None
_model_device: Optional[str] = None


def _resolve_device() -> str:
    configured = (settings.EMBEDDING_DEVICE or "auto").strip().lower()
    if configured in {"cpu", "cuda"}:
        return configured

    # Auto mode: prefer CUDA when available and enabled.
    if settings.USE_GPU:
        try:
            import torch

            if torch.cuda.is_available():
                return "cuda"
        except Exception:
            pass

    return "cpu"


def _get_model() -> SentenceTransformer:
    global _model, _model_device
    if _model is None:
        logger.info("Loading embedding model: %s", settings.EMBEDDING_MODEL)
        start = time.time()
        device = _resolve_device()
        _model = SentenceTransformer(settings.EMBEDDING_MODEL, device=device)
        _model_device = device
        logger.info("Model loaded in %.1fs on device=%s", time.time() - start, device)
    return _model


def get_runtime_info() -> dict:
    try:
        import torch

        gpu_available = torch.cuda.is_available()
        gpu_name = torch.cuda.get_device_name(0) if gpu_available else None
    except Exception:
        gpu_available = False
        gpu_name = None

    return {
        "model": settings.EMBEDDING_MODEL,
        "device": _model_device or _resolve_device(),
        "gpuAvailable": gpu_available,
        "gpuName": gpu_name,
    }


# ---------------------------------------------------------------------------
# Embedding
# ---------------------------------------------------------------------------


def embed_chunks(chunks: list[Chunk], batch_size: int | None = None) -> np.ndarray:
    """Embed a list of Chunk objects and return an (N, D) float32 array."""
    model = _get_model()
    texts = [c.content for c in chunks]
    bs = batch_size or settings.TRAINING_BATCH_SIZE

    logger.info("Embedding %d chunks (batch_size=%d)", len(texts), bs)
    start = time.time()

    embeddings = model.encode(
        texts,
        batch_size=bs,
        show_progress_bar=False,
        normalize_embeddings=True,
        convert_to_numpy=True,
    )

    elapsed = time.time() - start
    logger.info(
        "Embedded %d chunks in %.1fs (%.0f chunks/s)",
        len(texts), elapsed, len(texts) / max(elapsed, 0.001),
    )
    return embeddings.astype(np.float32)


# ---------------------------------------------------------------------------
# FAISS index management
# ---------------------------------------------------------------------------


def _index_path(company_id: str) -> Path:
    return settings.MODEL_DIR / company_id / "faiss.index"


def _meta_path(company_id: str) -> Path:
    return settings.MODEL_DIR / company_id / "chunks.json"


def _info_path(company_id: str) -> Path:
    return settings.MODEL_DIR / company_id / "info.json"


def build_faiss_index(embeddings: np.ndarray) -> faiss.Index:
    """Build a FAISS index suited to the data size.

    - < 10 000 vectors → flat (exact) L2 index
    - >= 10 000 vectors → IVF index with nlist = sqrt(N)
    """
    n, d = embeddings.shape

    if n < 10_000:
        index = faiss.IndexFlatIP(d)
        index.add(embeddings)
        logger.info("Built FlatIP index: %d vectors, dim=%d", n, d)
    else:
        nlist = int(np.sqrt(n))
        quantiser = faiss.IndexFlatIP(d)
        index = faiss.IndexIVFFlat(quantiser, d, nlist, faiss.METRIC_INNER_PRODUCT)
        index.train(embeddings)
        index.add(embeddings)
        index.nprobe = settings.INDEX_NPROBE
        logger.info("Built IVF index: %d vectors, dim=%d, nlist=%d", n, d, nlist)

    return index


def save_index(
    company_id: str,
    index: faiss.Index,
    chunks: list[Chunk],
    document_ids: list[str],
    extra_info: dict | None = None,
) -> Path:
    """Persist a FAISS index and its chunk metadata for a company."""
    out_dir = settings.MODEL_DIR / company_id
    out_dir.mkdir(parents=True, exist_ok=True)

    faiss.write_index(index, str(_index_path(company_id)))

    # Save chunk metadata (everything except the raw embedding)
    meta = []
    for i, chunk in enumerate(chunks):
        meta.append({
            "chunk_index": chunk.chunk_index,
            "content": chunk.content,
            "char_start": chunk.char_start,
            "char_end": chunk.char_end,
            "token_estimate": chunk.token_estimate,
            "document_id": document_ids[i] if i < len(document_ids) else None,
            **chunk.metadata,
        })
    _meta_path(company_id).write_text(json.dumps(meta, ensure_ascii=False), encoding="utf-8")

    # Save training info
    info = {
        "company_id": company_id,
        "total_chunks": len(chunks),
        "embedding_model": settings.EMBEDDING_MODEL,
        "embedding_dim": settings.EMBEDDING_DIMENSION,
        "trained_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        **(extra_info or {}),
    }
    _info_path(company_id).write_text(json.dumps(info, indent=2), encoding="utf-8")

    logger.info("Saved index for company %s: %d chunks", company_id, len(chunks))
    return out_dir


def load_index(company_id: str) -> tuple[faiss.Index, list[dict]] | None:
    """Load a previously saved FAISS index and chunk metadata."""
    idx_path = _index_path(company_id)
    meta_path_ = _meta_path(company_id)
    if not idx_path.exists() or not meta_path_.exists():
        return None

    index = faiss.read_index(str(idx_path))
    meta = json.loads(meta_path_.read_text(encoding="utf-8"))
    return index, meta


def delete_index(company_id: str) -> bool:
    """Delete the persisted FAISS index and metadata for a company."""
    company_dir = settings.MODEL_DIR / company_id
    if not company_dir.exists():
        return False

    shutil.rmtree(company_dir)
    logger.info("Deleted index for company %s", company_id)
    return True


def query_index(
    company_id: str,
    query: str,
    top_k: int = 10,
) -> list[dict]:
    """Embed a query and search the company's FAISS index."""
    loaded = load_index(company_id)
    if loaded is None:
        return []

    index, meta = loaded
    model = _get_model()
    query_vec = model.encode([query], normalize_embeddings=True, convert_to_numpy=True).astype(np.float32)

    scores, ids = index.search(query_vec, min(top_k, index.ntotal))
    results = []
    for score, idx in zip(scores[0], ids[0]):
        if idx < 0 or idx >= len(meta):
            continue
        entry = dict(meta[idx])
        entry["score"] = float(score)
        results.append(entry)

    return results
