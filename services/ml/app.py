# ============================================================================
# ML TRAINING SERVICE — FastAPI Application
# Exposes endpoints for:
#   POST /train/file        — upload any file → extract, chunk, embed, index
#   POST /train/company     — full retrain from existing MongoDB chunks
#   POST /search            — query the FAISS index for a company
#   GET  /status/{company}  — get index status / info
#   GET  /health            — health check
# ============================================================================

from __future__ import annotations

import asyncio
import logging
import time
from typing import Optional

from fastapi import FastAPI, File, Form, UploadFile, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from config import settings
from pipeline import (
    train_from_file,
    train_company_full,
    search as faiss_search,
    notify_api_training_complete,
    TrainingResult,
)
from trainer import delete_index, load_index, get_runtime_info

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------

logging.basicConfig(
    level=settings.LOG_LEVEL.upper(),
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("ml-service")

# ---------------------------------------------------------------------------
# FastAPI app
# ---------------------------------------------------------------------------

app = FastAPI(
    title="Document Bot ML Training Service",
    version="1.0.0",
    description="Automatic model training from uploaded documents of any format.",
)


@app.on_event("startup")
async def startup_event():
    """Start background scheduler for index optimization."""
    from scheduler import run_scheduler
    asyncio.create_task(run_scheduler())
    logger.info("Background scheduler task created")


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Response models
# ---------------------------------------------------------------------------


class TrainResponse(BaseModel):
    success: bool
    data: dict


class SearchRequest(BaseModel):
    companyId: str
    query: str
    topK: int = 10


class SearchResponse(BaseModel):
    success: bool
    data: dict


class StatusResponse(BaseModel):
    success: bool
    data: dict


class DeleteModelResponse(BaseModel):
    success: bool
    data: dict


# ---------------------------------------------------------------------------
# HEALTH
# ---------------------------------------------------------------------------


@app.get("/health")
async def health():
    return {
        "status": "ok",
        "service": "ml-training",
        "runtime": get_runtime_info(),
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }


# ---------------------------------------------------------------------------
# TRAIN FROM FILE UPLOAD (any format)
# ---------------------------------------------------------------------------


def _run_training_and_notify(
    company_id: str,
    document_id: str,
    filename: str,
    file_bytes: bytes,
    mime_type: Optional[str],
):
    """Synchronous wrapper that runs in a thread and then fires the async callback."""
    result = train_from_file(company_id, filename, file_bytes, document_id, mime_type)
    # Fire notification in a fresh event loop (we're in a background thread)
    try:
        loop = asyncio.new_event_loop()
        loop.run_until_complete(notify_api_training_complete(company_id, document_id, result))
        loop.close()
    except Exception as exc:
        logger.warning("Callback notification failed: %s", exc)


@app.post("/train/file", response_model=TrainResponse)
async def train_file(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    companyId: str = Form(...),
    documentId: str = Form(...),
    sync: bool = Form(False),
):
    """Upload any file and automatically extract → chunk → embed → index.

    Supported formats: PDF, DOCX, XLSX, PPTX, CSV, TSV, JSON, HTML, RTF,
    TXT, Markdown, PNG/JPG/TIFF (OCR), and code files.

    Set `sync=true` to wait for completion, otherwise training runs in the background.
    """
    file_bytes = await file.read()
    if len(file_bytes) == 0:
        raise HTTPException(status_code=400, detail="Empty file uploaded.")

    filename = file.filename or "unnamed"
    mime_type = file.content_type

    if sync:
        result = train_from_file(companyId, filename, file_bytes, documentId, mime_type)
        await notify_api_training_complete(companyId, documentId, result)
        return TrainResponse(success=result.status == "completed", data={
            "companyId": result.company_id,
            "documentId": documentId,
            "totalChunks": result.total_chunks,
            "embeddingModel": result.embedding_model,
            "durationSeconds": result.duration_seconds,
            "status": result.status,
            "error": result.error,
        })

    # Background training
    background_tasks.add_task(
        _run_training_and_notify,
        companyId,
        documentId,
        filename,
        file_bytes,
        mime_type,
    )

    return TrainResponse(success=True, data={
        "companyId": companyId,
        "documentId": documentId,
        "status": "training_started",
        "message": "File accepted. Training is running in the background.",
    })


# ---------------------------------------------------------------------------
# FULL RETRAIN (all documents for a company)
# ---------------------------------------------------------------------------


class RetrainRequest(BaseModel):
    companyId: str


@app.post("/train/company", response_model=TrainResponse)
async def train_company(req: RetrainRequest, background_tasks: BackgroundTasks):
    """Rebuild the FAISS index from all existing MongoDB chunks for a company."""

    def _retrain():
        result = train_company_full(req.companyId)
        logger.info("Full retrain result: %s", result)

    background_tasks.add_task(_retrain)

    return TrainResponse(success=True, data={
        "companyId": req.companyId,
        "status": "retrain_started",
        "message": "Full retrain is running in the background.",
    })


# ---------------------------------------------------------------------------
# SEARCH
# ---------------------------------------------------------------------------


@app.post("/search", response_model=SearchResponse)
async def search_index(req: SearchRequest):
    """Query the FAISS index for a company and return top-K ranked results."""
    results = faiss_search(req.companyId, req.query, req.topK)
    return SearchResponse(success=True, data={
        "companyId": req.companyId,
        "query": req.query,
        "results": results,
        "count": len(results),
    })


# ---------------------------------------------------------------------------
# STATUS
# ---------------------------------------------------------------------------


@app.get("/status/{company_id}", response_model=StatusResponse)
async def index_status(company_id: str):
    """Get training index info for a company."""
    loaded = load_index(company_id)
    if loaded is None:
        return StatusResponse(success=True, data={
            "companyId": company_id,
            "indexed": False,
            "message": "No trained index found for this company.",
        })

    index, meta = loaded
    return StatusResponse(success=True, data={
        "companyId": company_id,
        "indexed": True,
        "totalChunks": index.ntotal,
        "metadataEntries": len(meta),
        "embeddingModel": settings.EMBEDDING_MODEL,
        "embeddingDimension": settings.EMBEDDING_DIMENSION,
    })


@app.delete("/model/{company_id}", response_model=DeleteModelResponse)
async def delete_company_model(company_id: str):
    """Delete the persisted FAISS index and metadata for a company."""
    deleted = delete_index(company_id)
    return DeleteModelResponse(success=True, data={
        "companyId": company_id,
        "deleted": deleted,
        "message": "Model deleted." if deleted else "No trained model found for this company.",
    })


# ---------------------------------------------------------------------------
# Supported formats info
# ---------------------------------------------------------------------------


@app.get("/formats")
async def supported_formats():
    """List all supported document formats."""
    return {
        "formats": [
            {"extension": ".pdf", "description": "PDF documents"},
            {"extension": ".docx", "description": "Microsoft Word (OOXML)"},
            {"extension": ".doc", "description": "Microsoft Word (legacy)"},
            {"extension": ".xlsx", "description": "Microsoft Excel (OOXML)"},
            {"extension": ".xls", "description": "Microsoft Excel (legacy)"},
            {"extension": ".pptx", "description": "Microsoft PowerPoint (OOXML)"},
            {"extension": ".ppt", "description": "Microsoft PowerPoint (legacy)"},
            {"extension": ".csv", "description": "Comma-separated values"},
            {"extension": ".tsv", "description": "Tab-separated values"},
            {"extension": ".json", "description": "JSON files"},
            {"extension": ".html/.htm", "description": "HTML pages"},
            {"extension": ".rtf", "description": "Rich Text Format"},
            {"extension": ".txt", "description": "Plain text"},
            {"extension": ".md", "description": "Markdown"},
            {"extension": ".xml/.yaml/.yml", "description": "Structured data formats"},
            {"extension": ".py/.js/.ts/.java", "description": "Source code files"},
            {"extension": ".png/.jpg/.jpeg/.tiff/.webp/.bmp", "description": "Images (OCR via Tesseract)"},
        ]
    }


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "app:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=True,
        log_level=settings.LOG_LEVEL,
    )
