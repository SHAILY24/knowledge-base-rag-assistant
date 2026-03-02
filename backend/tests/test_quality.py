"""Tests for the data quality module."""

from rag.chunker import Chunk
from pipeline.quality import run_quality_checks


def _make_chunk(text: str, index: int = 0) -> Chunk:
    return Chunk(
        text=text,
        document_id="doc1",
        filename="test.txt",
        chunk_index=index,
        char_count=len(text),
    )


def test_empty_chunks_filtered():
    chunks = [
        _make_chunk("x" * 100, 0),
        _make_chunk("tiny", 1),  # too short
        _make_chunk("y" * 200, 2),
    ]
    report = run_quality_checks(chunks)
    assert len(report.clean_chunks) == 2
    assert report.empty_chunks_filtered == 1


def test_duplicates_removed():
    text = "a" * 100
    chunks = [
        _make_chunk(text, 0),
        _make_chunk(text, 1),  # exact duplicate
        _make_chunk("b" * 100, 2),
    ]
    report = run_quality_checks(chunks)
    assert len(report.clean_chunks) == 2
    assert report.duplicates_removed == 1


def test_all_valid_chunks_pass():
    chunks = [_make_chunk(f"chunk number {i} " * 20, i) for i in range(5)]
    report = run_quality_checks(chunks)
    assert len(report.clean_chunks) == 5
    assert report.duplicates_removed == 0
    assert report.empty_chunks_filtered == 0


def test_empty_input():
    report = run_quality_checks([])
    assert len(report.clean_chunks) == 0
    assert report.duplicates_removed == 0
    assert report.empty_chunks_filtered == 0
