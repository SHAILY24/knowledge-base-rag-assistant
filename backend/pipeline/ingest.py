"""Document ingestion pipeline: extract -> chunk -> embed -> store."""

import uuid
from dataclasses import dataclass

import chromadb

from rag.chunker import Chunk, chunk_text, extract_text
from rag.embedder import embed_texts
from pipeline.quality import run_quality_checks, QualityReport


@dataclass
class IngestResult:
    document_id: str
    filename: str
    chunks_created: int
    avg_chunk_size: int
    quality_checks: dict[str, int]


def ingest_document(
    file_bytes: bytes,
    filename: str,
    collection: chromadb.Collection,
) -> IngestResult:
    """Run the full ingestion pipeline for a single document."""
    document_id = uuid.uuid4().hex[:12]

    # 1. Extract text
    raw_text = extract_text(file_bytes, filename)
    if not raw_text.strip():
        raise ValueError(f"No text could be extracted from {filename}")

    # 2. Chunk
    chunks = chunk_text(raw_text, document_id, filename)
    if not chunks:
        raise ValueError(f"No valid chunks created from {filename}")

    # 3. Quality checks (filter and deduplicate)
    quality_report = run_quality_checks(chunks)
    clean_chunks = quality_report.clean_chunks

    if not clean_chunks:
        raise ValueError(f"All chunks were filtered out during quality checks for {filename}")

    # 4. Embed
    texts = [c.text for c in clean_chunks]
    embeddings = embed_texts(texts)

    # 5. Store in ChromaDB
    ids = [f"{document_id}_chunk_{c.chunk_index}" for c in clean_chunks]
    metadatas = [
        {
            "document_id": c.document_id,
            "filename": c.filename,
            "chunk_index": c.chunk_index,
            "char_count": c.char_count,
        }
        for c in clean_chunks
    ]

    collection.add(
        ids=ids,
        documents=texts,
        embeddings=embeddings,
        metadatas=metadatas,
    )

    avg_size = sum(c.char_count for c in clean_chunks) // len(clean_chunks)

    return IngestResult(
        document_id=document_id,
        filename=filename,
        chunks_created=len(clean_chunks),
        avg_chunk_size=avg_size,
        quality_checks={
            "duplicates_removed": quality_report.duplicates_removed,
            "empty_chunks_filtered": quality_report.empty_chunks_filtered,
        },
    )
