"""Tests for the chunking module."""

from rag.chunker import chunk_text, extract_text


def test_extract_text_from_txt():
    raw = b"Hello world, this is a test document."
    result = extract_text(raw, "test.txt")
    assert result == "Hello world, this is a test document."


def test_extract_text_from_md():
    raw = b"# Heading\n\nSome markdown content."
    result = extract_text(raw, "readme.md")
    assert "Heading" in result


def test_chunk_text_creates_chunks():
    words = " ".join(f"word{i}" for i in range(1000))
    chunks = chunk_text(words, "doc123", "test.txt", chunk_size=500, chunk_overlap=50)
    assert len(chunks) >= 2
    assert all(c.document_id == "doc123" for c in chunks)
    assert all(c.filename == "test.txt" for c in chunks)


def test_chunk_text_empty_input():
    chunks = chunk_text("", "doc123", "test.txt")
    assert chunks == []


def test_chunk_text_short_input_skipped():
    # Input shorter than MIN_CHUNK_CHARS (50) should be skipped
    chunks = chunk_text("short", "doc123", "test.txt")
    assert chunks == []


def test_chunk_text_overlap():
    words = " ".join(f"w{i}" for i in range(100))
    chunks = chunk_text(words, "doc123", "test.txt", chunk_size=50, chunk_overlap=10)
    if len(chunks) >= 2:
        # Last words of chunk 0 should appear in chunk 1
        words_0 = chunks[0].text.split()
        words_1 = chunks[1].text.split()
        overlap_words = set(words_0[-10:]) & set(words_1[:10])
        assert len(overlap_words) > 0


def test_chunk_indices_sequential():
    words = " ".join(f"word{i}" for i in range(2000))
    chunks = chunk_text(words, "doc123", "test.txt")
    indices = [c.chunk_index for c in chunks]
    assert indices == list(range(len(chunks)))


def test_chunk_char_count_accurate():
    words = " ".join(f"word{i}" for i in range(600))
    chunks = chunk_text(words, "doc123", "test.txt")
    for c in chunks:
        assert c.char_count == len(c.text)
