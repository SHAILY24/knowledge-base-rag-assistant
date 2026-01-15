"""Document chunking with fixed-size windows and overlap."""

from dataclasses import dataclass


@dataclass
class Chunk:
    text: str
    document_id: str
    filename: str
    chunk_index: int
    char_count: int


def extract_text_from_pdf(file_bytes: bytes) -> str:
    """Extract text from a PDF file using pdfplumber."""
    import io
    import pdfplumber

    text_parts: list[str] = []
    with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
        for page in pdf.pages:
            page_text = page.extract_text()
            if page_text:
                text_parts.append(page_text)
    return "\n\n".join(text_parts)


def extract_text(file_bytes: bytes, filename: str) -> str:
    """Extract text from a file based on its extension."""
    ext = filename.lower().rsplit(".", 1)[-1] if "." in filename else ""
    if ext == "pdf":
        return extract_text_from_pdf(file_bytes)
    # .txt, .md, and anything else — treat as plain text
    return file_bytes.decode("utf-8", errors="replace")


def chunk_text(
    text: str,
    document_id: str,
    filename: str,
    chunk_size: int = 500,
    chunk_overlap: int = 50,
) -> list[Chunk]:
    """Split text into fixed-size token chunks with overlap.

    Uses a simple whitespace tokenizer (words) as an approximation of tokens.
    Each chunk targets `chunk_size` words with `chunk_overlap` words of overlap.
    """
    words = text.split()
    if not words:
        return []

    chunks: list[Chunk] = []
    start = 0
    chunk_index = 0

    while start < len(words):
        end = start + chunk_size
        chunk_words = words[start:end]
        chunk_text = " ".join(chunk_words)

        # Skip empty or near-empty chunks
        if len(chunk_text.strip()) >= 50:
            chunks.append(
                Chunk(
                    text=chunk_text,
                    document_id=document_id,
                    filename=filename,
                    chunk_index=chunk_index,
                    char_count=len(chunk_text),
                )
            )
            chunk_index += 1

        start += chunk_size - chunk_overlap

    return chunks
