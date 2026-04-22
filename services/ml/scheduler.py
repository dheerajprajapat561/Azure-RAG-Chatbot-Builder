# ============================================================================
# ML SCHEDULER — Background tasks for the Python ML service
# - Index optimization (rebuild flat→IVF when data grows)
# - Stale index cleanup
# - Model warm-up
# ============================================================================

from __future__ import annotations

import asyncio
import logging
import time
from pathlib import Path

from config import settings
from trainer import load_index, build_faiss_index, _index_path, _meta_path, _info_path

logger = logging.getLogger(__name__)

# Track optimization state per company
_last_optimized: dict[str, float] = {}
OPTIMIZE_INTERVAL = 6 * 3600  # 6 hours


async def optimize_indexes():
    """Check all company indexes and rebuild IVF if they've grown past the flat threshold."""
    model_dir = settings.MODEL_DIR
    if not model_dir.exists():
        return

    for company_dir in model_dir.iterdir():
        if not company_dir.is_dir():
            continue

        company_id = company_dir.name
        last = _last_optimized.get(company_id, 0)
        if time.time() - last < OPTIMIZE_INTERVAL:
            continue

        loaded = load_index(company_id)
        if loaded is None:
            continue

        index, meta = loaded
        n = index.ntotal

        # Only rebuild if over 10k vectors and currently using flat index
        import faiss
        if n >= 10_000 and not hasattr(index, 'nprobe'):
            logger.info("Optimizing index for %s: %d vectors → IVF", company_id, n)
            import numpy as np

            # Reconstruct all vectors
            try:
                vectors = np.zeros((n, settings.EMBEDDING_DIMENSION), dtype=np.float32)
                for i in range(n):
                    vectors[i] = index.reconstruct(i)

                new_index = build_faiss_index(vectors)
                faiss.write_index(new_index, str(_index_path(company_id)))
                logger.info("Index optimized for %s", company_id)
            except Exception as e:
                logger.warning("Index optimization failed for %s: %s", company_id, e)

        _last_optimized[company_id] = time.time()


async def cleanup_stale_indexes(max_age_days: int = 90):
    """Remove indexes for companies with no recent activity."""
    import json

    model_dir = settings.MODEL_DIR
    if not model_dir.exists():
        return

    cutoff = time.time() - max_age_days * 86400

    for company_dir in model_dir.iterdir():
        if not company_dir.is_dir():
            continue

        info_path = _info_path(company_dir.name)
        if not info_path.exists():
            continue

        try:
            info = json.loads(info_path.read_text(encoding="utf-8"))
            trained_at = info.get("trained_at", "")
            if trained_at:
                from datetime import datetime
                ts = datetime.fromisoformat(trained_at.replace("Z", "+00:00")).timestamp()
                if ts < cutoff:
                    logger.info("Cleaning stale index: %s (trained_at=%s)", company_dir.name, trained_at)
                    import shutil
                    shutil.rmtree(company_dir)
        except Exception as e:
            logger.warning("Cleanup check failed for %s: %s", company_dir.name, e)


async def warm_up_model():
    """Pre-load the embedding model so the first request is fast."""
    from trainer import _get_model
    _get_model()
    logger.info("Embedding model warmed up")


async def run_scheduler():
    """Main scheduler loop — runs every 5 minutes."""
    logger.info("ML scheduler started")

    # Warm up immediately
    await warm_up_model()

    while True:
        try:
            await optimize_indexes()
            await cleanup_stale_indexes()
        except Exception as e:
            logger.error("Scheduler error: %s", e, exc_info=True)

        await asyncio.sleep(300)  # 5 minutes
