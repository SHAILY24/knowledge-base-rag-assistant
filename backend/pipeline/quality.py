"""Data quality checks for document chunks."""

import logging
from dataclasses import dataclass

from rag.chunker import Chunk


logger = logging.getLogger(__name__)

MIN_CHUNK_CHARS = 50


@dataclass
class QualityReport:
    clean_chunks: list[Chunk]
    duplicates_removed: int
    empty_chunks_filtered: int


def run_quality_checks(chunks: list[Chunk]) -> QualityReport:
    """Filter out low-quality chunks and deduplicate."""
    original_count = len(chunks)

    # 1. Filter chunks that are too short
    valid_chunks = [c for c in chunks if len(c.text.strip()) >= MIN_CHUNK_CHARS]
    empty_filtered = original_count - len(valid_chunks)

    # 2. Deduplicate by exact text match (keep first occurrence)
    seen: set[str] = set()
    deduped: list[Chunk] = []
    for chunk in valid_chunks:
        normalized = chunk.text.strip()
        if normalized not in seen:
            seen.add(normalized)
            deduped.append(chunk)
    duplicates_removed = len(valid_chunks) - len(deduped)

    logger.info(
        "Quality check: %d chunks -> %d clean (removed %d empty, %d duplicates)",
        original_count,
        len(deduped),
        empty_filtered,
        duplicates_removed,
    )

    return QualityReport(
        clean_chunks=deduped,
        duplicates_removed=duplicates_removed,
        empty_chunks_filtered=empty_filtered,
    )
