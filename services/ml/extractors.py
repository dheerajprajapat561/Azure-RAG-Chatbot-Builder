# ============================================================================
# UNIVERSAL DOCUMENT EXTRACTOR
# Reads text from any common document format: PDF, DOCX, XLSX, PPTX, CSV,
# JSON, HTML, RTF, TXT, Markdown, images (OCR), and more.
# ============================================================================

from __future__ import annotations

import csv
import io
import json
import logging
import mimetypes
from pathlib import Path
from typing import Optional

import chardet

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Plain text / markdown / code
# ---------------------------------------------------------------------------

def _extract_text(raw: bytes, encoding: Optional[str] = None) -> str:
    if encoding is None:
        detected = chardet.detect(raw[:8192])
        encoding = detected.get("encoding") or "utf-8"
    try:
        return raw.decode(encoding)
    except (UnicodeDecodeError, LookupError):
        return raw.decode("utf-8", errors="replace")


# ---------------------------------------------------------------------------
# PDF
# ---------------------------------------------------------------------------

def _extract_pdf(raw: bytes) -> str:
    # Try pdfplumber first (better table/layout handling)
    try:
        import pdfplumber

        texts: list[str] = []
        with pdfplumber.open(io.BytesIO(raw)) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text() or ""
                tables = page.extract_tables() or []
                for table in tables:
                    for row in table:
                        cells = [str(c or "") for c in row]
                        page_text += "\n" + " | ".join(cells)
                texts.append(page_text)
        text = "\n\n".join(texts).strip()
        if text:
            return text
    except Exception as exc:
        logger.debug("pdfplumber failed, trying PyPDF2: %s", exc)

    # Fallback to PyPDF2
    from PyPDF2 import PdfReader

    reader = PdfReader(io.BytesIO(raw))
    pages = [page.extract_text() or "" for page in reader.pages]
    return "\n\n".join(pages).strip()


# ---------------------------------------------------------------------------
# DOCX (Word)
# ---------------------------------------------------------------------------

def _extract_docx(raw: bytes) -> str:
    from docx import Document as DocxDocument

    doc = DocxDocument(io.BytesIO(raw))
    paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]

    # Also extract from tables
    for table in doc.tables:
        for row in table.rows:
            cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
            if cells:
                paragraphs.append(" | ".join(cells))

    return "\n\n".join(paragraphs)


# ---------------------------------------------------------------------------
# XLSX / XLS (Excel)
# ---------------------------------------------------------------------------

def _extract_xlsx(raw: bytes) -> str:
    import openpyxl

    wb = openpyxl.load_workbook(io.BytesIO(raw), read_only=True, data_only=True)
    parts: list[str] = []
    for sheet_name in wb.sheetnames:
        ws = wb[sheet_name]
        parts.append(f"## Sheet: {sheet_name}")
        for row in ws.iter_rows(values_only=True):
            cells = [str(c) if c is not None else "" for c in row]
            if any(cells):
                parts.append(" | ".join(cells))
    wb.close()
    return "\n".join(parts)


# ---------------------------------------------------------------------------
# PPTX (PowerPoint)
# ---------------------------------------------------------------------------

def _extract_pptx(raw: bytes) -> str:
    from pptx import Presentation

    prs = Presentation(io.BytesIO(raw))
    parts: list[str] = []
    for i, slide in enumerate(prs.slides, 1):
        slide_texts: list[str] = []
        for shape in slide.shapes:
            if shape.has_text_frame:
                for paragraph in shape.text_frame.paragraphs:
                    line = paragraph.text.strip()
                    if line:
                        slide_texts.append(line)
        if slide_texts:
            parts.append(f"--- Slide {i} ---\n" + "\n".join(slide_texts))
    return "\n\n".join(parts)


# ---------------------------------------------------------------------------
# CSV / TSV
# ---------------------------------------------------------------------------

def _extract_csv(raw: bytes, delimiter: str = ",") -> str:
    text = _extract_text(raw)
    reader = csv.reader(io.StringIO(text), delimiter=delimiter)
    rows = [" | ".join(row) for row in reader if any(cell.strip() for cell in row)]
    return "\n".join(rows)


# ---------------------------------------------------------------------------
# JSON
# ---------------------------------------------------------------------------

def _extract_json(raw: bytes) -> str:
    data = json.loads(raw)
    return json.dumps(data, indent=2, ensure_ascii=False, default=str)


# ---------------------------------------------------------------------------
# HTML
# ---------------------------------------------------------------------------

def _extract_html(raw: bytes) -> str:
    from bs4 import BeautifulSoup

    soup = BeautifulSoup(raw, "lxml")
    # Remove script and style tags
    for tag in soup(["script", "style", "nav", "footer", "header"]):
        tag.decompose()
    return soup.get_text(separator="\n", strip=True)


# ---------------------------------------------------------------------------
# RTF
# ---------------------------------------------------------------------------

def _extract_rtf(raw: bytes) -> str:
    from striprtf.striprtf import rtf_to_text

    return rtf_to_text(_extract_text(raw))


# ---------------------------------------------------------------------------
# Image (OCR via Tesseract if available, else skip)
# ---------------------------------------------------------------------------

def _extract_image(raw: bytes) -> str:
    try:
        from PIL import Image
        import pytesseract

        img = Image.open(io.BytesIO(raw))
        return pytesseract.image_to_string(img).strip()
    except Exception as exc:
        logger.warning("OCR extraction failed (pytesseract may not be installed): %s", exc)
        return ""


# ---------------------------------------------------------------------------
# DISPATCHER
# ---------------------------------------------------------------------------

_MIME_MAP: dict[str, callable] = {
    "application/pdf": _extract_pdf,
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": _extract_docx,
    "application/msword": _extract_docx,
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": _extract_xlsx,
    "application/vnd.ms-excel": _extract_xlsx,
    "application/vnd.openxmlformats-officedocument.presentationml.presentation": _extract_pptx,
    "application/vnd.ms-powerpoint": _extract_pptx,
    "application/rtf": _extract_rtf,
    "text/rtf": _extract_rtf,
    "text/html": _extract_html,
    "application/xhtml+xml": _extract_html,
    "text/csv": lambda raw: _extract_csv(raw, ","),
    "text/tab-separated-values": lambda raw: _extract_csv(raw, "\t"),
    "application/json": _extract_json,
    "image/png": _extract_image,
    "image/jpeg": _extract_image,
    "image/tiff": _extract_image,
    "image/webp": _extract_image,
    "image/bmp": _extract_image,
}

_TEXT_MIMES = {
    "text/plain",
    "text/markdown",
    "text/x-python",
    "text/x-java",
    "text/javascript",
    "application/x-yaml",
    "text/yaml",
    "text/xml",
    "application/xml",
}


def extract_text(raw: bytes, filename: str, mime_type: Optional[str] = None) -> str:
    """Extract readable text from any supported file format.

    Args:
        raw: The raw file bytes.
        filename: Original filename (used for MIME detection fallback).
        mime_type: Explicit MIME type if known.

    Returns:
        Extracted text as a single string.
    """
    if not mime_type:
        mime_type, _ = mimetypes.guess_type(filename)
        mime_type = mime_type or "application/octet-stream"

    mime_type = mime_type.lower().split(";")[0].strip()

    # Plain text family
    if mime_type in _TEXT_MIMES:
        return _extract_text(raw)

    # Known extractors
    extractor = _MIME_MAP.get(mime_type)
    if extractor:
        try:
            return extractor(raw)
        except Exception as exc:
            logger.error("Extractor for %s failed: %s", mime_type, exc, exc_info=True)
            raise ValueError(f"Failed to extract text from {mime_type}: {exc}") from exc

    # Extension-based fallback
    ext = Path(filename).suffix.lower()
    ext_map = {
        ".pdf": _extract_pdf,
        ".docx": _extract_docx,
        ".doc": _extract_docx,
        ".xlsx": _extract_xlsx,
        ".xls": _extract_xlsx,
        ".pptx": _extract_pptx,
        ".ppt": _extract_pptx,
        ".csv": lambda r: _extract_csv(r, ","),
        ".tsv": lambda r: _extract_csv(r, "\t"),
        ".json": _extract_json,
        ".html": _extract_html,
        ".htm": _extract_html,
        ".rtf": _extract_rtf,
        ".png": _extract_image,
        ".jpg": _extract_image,
        ".jpeg": _extract_image,
        ".tiff": _extract_image,
        ".tif": _extract_image,
        ".webp": _extract_image,
        ".bmp": _extract_image,
    }
    extractor = ext_map.get(ext)
    if extractor:
        try:
            return extractor(raw)
        except Exception as exc:
            logger.error("Extension-based extractor for %s failed: %s", ext, exc, exc_info=True)
            raise ValueError(f"Failed to extract text from {ext}: {exc}") from exc

    # Last resort: treat as raw text
    try:
        return _extract_text(raw)
    except Exception:
        raise ValueError(f"Unsupported file format: {mime_type} ({filename})")
