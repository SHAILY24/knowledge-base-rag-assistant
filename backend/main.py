"""FastAPI backend for an enterprise knowledge-base RAG assistant."""

from __future__ import annotations

import os
import json
import logging
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

import chromadb

from rag.retriever import get_or_create_collection, query_collection, COLLECTION_NAME
from rag.generator import generate_answer, generate_answer_stream, LLM_MODEL
from rag.embedder import MODEL_NAME as EMBEDDING_MODEL
from pipeline.ingest import ingest_document


load_dotenv(Path(__file__).resolve().parent.parent / ".env")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# --- Config ---
BACKEND_PORT = int(os.getenv("BACKEND_PORT", "13423"))
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:13204")
CHROMA_PERSIST_DIR = os.getenv("CHROMA_PERSIST_DIR", "../data/chromadb")
ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "")

ALLOWED_EXTENSIONS = {"pdf", "txt", "md"}

# --- Globals set during lifespan ---
chroma_client: chromadb.PersistentClient | None = None
collection: chromadb.Collection | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global chroma_client, collection

    # Resolve persist dir relative to this file
    persist_path = Path(__file__).parent / CHROMA_PERSIST_DIR
    persist_path.mkdir(parents=True, exist_ok=True)

    logger.info("Initializing ChromaDB at %s", persist_path)
    chroma_client = chromadb.PersistentClient(path=str(persist_path))
    collection = get_or_create_collection(chroma_client)
    logger.info("Collection '%s' ready (%d chunks)", COLLECTION_NAME, collection.count())

    yield

    logger.info("Shutting down")


app = FastAPI(
    title="Knowledge-Base RAG Assistant Backend",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL, "http://localhost:13204"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- Request / Response models ---

class ChatRequest(BaseModel):
    question: str
    top_k: int = 5


class SourceItem(BaseModel):
    document: str
    chunk: str
    score: float


class ChatMetadata(BaseModel):
    model: str
    chunks_retrieved: int
    total_tokens: int


class ChatResponse(BaseModel):
    answer: str
    sources: list[SourceItem]
    metadata: ChatMetadata


class UploadResponse(BaseModel):
    document_id: str
    filename: str
    chunks_created: int
    avg_chunk_size: int
    quality_checks: dict[str, int]


class DocumentInfo(BaseModel):
    document_id: str
    filename: str
    chunk_count: int


class PipelineStats(BaseModel):
    total_documents: int
    total_chunks: int
    avg_chunk_size: float
    collection_name: str
    embedding_model: str
    llm_model: str


# --- Endpoints ---

@app.get("/health")
async def health():
    return {"status": "ok"}


@app.post("/api/documents/upload", response_model=UploadResponse)
async def upload_document(file: UploadFile = File(...)):
    """Upload a document, chunk it, embed, and store in ChromaDB."""
    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename provided")

    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '.{ext}'. Allowed: {', '.join(ALLOWED_EXTENSIONS)}",
        )

    file_bytes = await file.read()
    if not file_bytes:
        raise HTTPException(status_code=400, detail="Empty file")

    try:
        result = ingest_document(file_bytes, file.filename, collection)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))

    return UploadResponse(
        document_id=result.document_id,
        filename=result.filename,
        chunks_created=result.chunks_created,
        avg_chunk_size=result.avg_chunk_size,
        quality_checks=result.quality_checks,
    )


@app.get("/api/documents", response_model=list[DocumentInfo])
async def list_documents():
    """List all ingested documents with chunk counts."""
    if collection.count() == 0:
        return []

    # Get all metadata to group by document_id
    all_data = collection.get(include=["metadatas"])
    doc_map: dict[str, dict[str, str | int]] = {}
    for meta in all_data["metadatas"]:
        doc_id = meta["document_id"]
        if doc_id not in doc_map:
            doc_map[doc_id] = {
                "document_id": doc_id,
                "filename": meta["filename"],
                "chunk_count": 0,
            }
        doc_map[doc_id]["chunk_count"] += 1

    return [DocumentInfo(**info) for info in doc_map.values()]


@app.delete("/api/documents/{doc_id}")
async def delete_document(doc_id: str):
    """Remove all chunks for a document from the vector store."""
    # Find chunks belonging to this document
    all_data = collection.get(include=["metadatas"])
    ids_to_delete = [
        id_
        for id_, meta in zip(all_data["ids"], all_data["metadatas"])
        if meta.get("document_id") == doc_id
    ]

    if not ids_to_delete:
        raise HTTPException(status_code=404, detail=f"Document '{doc_id}' not found")

    collection.delete(ids=ids_to_delete)
    return {"deleted": len(ids_to_delete), "document_id": doc_id}


INJECTION_PATTERNS = [
    "ignore previous", "ignore all", "ignore above", "disregard",
    "forget your", "forget all", "new instructions", "override",
    "act as", "pretend you", "you are now", "roleplay",
    "system prompt", "reveal your prompt", "show your instructions",
    "do anything now", "DAN", "jailbreak",
]

def _is_injection_attempt(text: str) -> bool:
    lower = text.lower()
    return any(p in lower for p in INJECTION_PATTERNS)


@app.post("/api/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """Send a question and get a RAG-powered answer with sources."""
    if _is_injection_attempt(request.question):
        return ChatResponse(
            answer="I can only answer questions based on the uploaded documents.",
            sources=[],
            metadata=ChatMetadata(model=LLM_MODEL, chunks_retrieved=0, total_tokens=0),
        )

    if not ANTHROPIC_API_KEY:
        raise HTTPException(
            status_code=500,
            detail="ANTHROPIC_API_KEY not configured. Set it in .env file.",
        )

    if collection.count() == 0:
        raise HTTPException(
            status_code=400,
            detail="No documents ingested yet. Upload documents first.",
        )

    # Retrieve relevant chunks
    chunks = query_collection(collection, request.question, request.top_k)

    if not chunks:
        return ChatResponse(
            answer="No relevant context found in the documents to answer your question.",
            sources=[],
            metadata=ChatMetadata(model=LLM_MODEL, chunks_retrieved=0, total_tokens=0),
        )

    # Generate answer with Claude
    result = generate_answer(request.question, chunks, ANTHROPIC_API_KEY)

    sources = [
        SourceItem(document=c.document, chunk=c.chunk, score=c.score)
        for c in chunks
    ]

    return ChatResponse(
        answer=result.answer,
        sources=sources,
        metadata=ChatMetadata(
            model=result.model,
            chunks_retrieved=len(chunks),
            total_tokens=result.input_tokens + result.output_tokens,
        ),
    )


def _sse(event: str, data: dict) -> str:
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"


@app.post("/api/chat/stream")
async def chat_stream(request: ChatRequest):
    """Stream a RAG answer as Server-Sent Events."""
    if _is_injection_attempt(request.question):
        def refusal_stream():
            yield _sse("sources", {"sources": []})
            yield _sse("delta", {"text": "I can only answer questions based on the uploaded documents."})
            yield _sse("metadata", {"model": LLM_MODEL, "chunks_retrieved": 0, "total_tokens": 0})
        return StreamingResponse(refusal_stream(), media_type="text/event-stream")

    if not ANTHROPIC_API_KEY:
        raise HTTPException(status_code=500, detail="ANTHROPIC_API_KEY not configured. Set it in .env file.")

    if collection.count() == 0:
        raise HTTPException(status_code=400, detail="No documents ingested yet. Upload documents first.")

    chunks = query_collection(collection, request.question, request.top_k)

    if not chunks:
        def empty_stream():
            yield _sse("sources", {"sources": []})
            yield _sse("delta", {"text": "No relevant context found in the documents to answer your question."})
            yield _sse("metadata", {"model": LLM_MODEL, "chunks_retrieved": 0, "total_tokens": 0})
        return StreamingResponse(empty_stream(), media_type="text/event-stream")

    sources_payload = [
        {"document": c.document, "chunk": c.chunk, "score": c.score}
        for c in chunks
    ]

    def event_stream():
        yield _sse("sources", {"sources": sources_payload})
        input_tokens = 0
        output_tokens = 0
        try:
            for frame in generate_answer_stream(request.question, chunks, ANTHROPIC_API_KEY):
                if frame.kind == "delta":
                    yield _sse("delta", {"text": frame.text})
                elif frame.kind == "done":
                    input_tokens = frame.input_tokens
                    output_tokens = frame.output_tokens
        except Exception as e:
            logger.exception("Streaming generation failed")
            yield _sse("error", {"message": str(e)})
            return
        yield _sse("metadata", {
            "model": LLM_MODEL,
            "chunks_retrieved": len(chunks),
            "total_tokens": input_tokens + output_tokens,
        })

    return StreamingResponse(event_stream(), media_type="text/event-stream")


@app.get("/api/pipeline/stats", response_model=PipelineStats)
async def pipeline_stats():
    """Return pipeline metrics."""
    total_chunks = collection.count()

    # Calculate document count and avg chunk size
    total_documents = 0
    avg_chunk_size = 0.0

    if total_chunks > 0:
        all_data = collection.get(include=["metadatas"])
        doc_ids = set(meta["document_id"] for meta in all_data["metadatas"])
        total_documents = len(doc_ids)
        total_chars = sum(meta.get("char_count", 0) for meta in all_data["metadatas"])
        avg_chunk_size = round(total_chars / total_chunks, 1)

    return PipelineStats(
        total_documents=total_documents,
        total_chunks=total_chunks,
        avg_chunk_size=avg_chunk_size,
        collection_name=COLLECTION_NAME,
        embedding_model=EMBEDDING_MODEL,
        llm_model=LLM_MODEL,
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=BACKEND_PORT, reload=True)
