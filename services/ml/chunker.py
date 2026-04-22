# ============================================================================
# SEMANTIC CHUNKER
# Splits extracted text into overlapping chunks sized for embedding models,
# using sentence-boundary-aware splitting for higher retrieval accuracy.
# ============================================================================

from __future__ import annotations

import logging
import re
from dataclasses import dataclass, field

logger = logging.getLogger(__name__)

_SENTENCE_RE = re.compile(
    r"(?<=[.!?])\s+(?=[A-Z\u00C0-\u024F\d\[])"  # sentence boundaries
    r"|(?<=\n)\n+"                                 # double newlines
)


@dataclass
class Chunk:
    content: str
    chunk_index: int
    char_start: int
    char_end: int
    token_estimate: int
    metadata: dict = field(default_factory=dict)


def _estimate_tokens(text: str) -> int:
    """Rough token count (avg 4 chars per token for English)."""
    return max(1, len(text) // 4)


def split_into_sentences(text: str) -> list[str]:
    """Split text into sentence-like segments."""
    parts = _SENTENCE_RE.split(text)
    return [p.strip() for p in parts if p.strip()]


def chunk_text(
    text: str,
    max_chunk_tokens: int = 512,
    overlap_tokens: int = 64,
    metadata: dict | None = None,
) -> list[Chunk]:
    """Chunk text with sentence-boundary-aware splitting and token-based sizing.

    Args:
        text: Full document text.
        max_chunk_tokens: Maximum estimated tokens per chunk.
        overlap_tokens: Token overlap between consecutive chunks.
        metadata: Extra metadata attached to every chunk.

    Returns:
        List of Chunk objects.
    """
    if not text.strip():
        return []

    sentences = split_into_sentences(text)
    if not sentences:
        return []

    max_chars = max_chunk_tokens * 4
    overlap_chars = overlap_tokens * 4

    chunks: list[Chunk] = []
    current_sentences: list[str] = []
    current_len = 0
    char_offset = 0

    for sentence in sentences:
        sentence_len = len(sentence)

        if current_len + sentence_len > max_chars and current_sentences:
            # Emit chunk
            chunk_text_str = " ".join(current_sentences)
            chunks.append(Chunk(
                content=chunk_text_str,
                chunk_index=len(chunks),
                char_start=char_offset,
                char_end=char_offset + len(chunk_text_str),
                token_estimate=_estimate_tokens(chunk_text_str),
                metadata=dict(metadata or {}),
            ))

            # Compute overlap: keep trailing sentences that fit within overlap_chars
            overlap_sentences: list[str] = []
            overlap_len = 0
            for s in reversed(current_sentences):
                if overlap_len + len(s) > overlap_chars:
                    break
                overlap_sentences.insert(0, s)
                overlap_len += len(s) + 1  # +1 for space

            char_offset += len(chunk_text_str) - overlap_len
            current_sentences = overlap_sentences
            current_len = overlap_len

        current_sentences.append(sentence)
        current_len += sentence_len + 1

    # Final chunk
    if current_sentences:
        chunk_text_str = " ".join(current_sentences)
        chunks.append(Chunk(
            content=chunk_text_str,
            chunk_index=len(chunks),
            char_start=char_offset,
            char_end=char_offset + len(chunk_text_str),
            token_estimate=_estimate_tokens(chunk_text_str),
            metadata=dict(metadata or {}),
        ))

    logger.info(
        "Chunked %d chars into %d chunks (max_tokens=%d, overlap=%d)",
        len(text), len(chunks), max_chunk_tokens, overlap_tokens,
    )
    return chunks
