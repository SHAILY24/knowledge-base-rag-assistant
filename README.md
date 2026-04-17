# Knowledge-Base RAG Assistant

A retrieval-augmented generation (RAG) chatbot for question answering over an
enterprise knowledge base. Upload documents, and the assistant answers questions
grounded in their content with inline source citations.

This is a portfolio proof-of-concept that demonstrates how data-engineering
practices (ETL pipelines, data quality checks, API design) apply directly to
GenAI systems. A RAG system is, in practice, an ETL pipeline with a language
model on the end.

## How it works

```
upload -> extract -> chunk -> quality check -> embed -> store (ChromaDB)
                                                              |
question -> embed -> similarity search ----------------------/
                                                              |
                          top-k chunks + question -> Claude -> cited answer
```

1. **Upload** a PDF, TXT, or MD file.
2. **Extract** text (pdfplumber for PDFs).
3. **Chunk** into ~500-word windows with 50-word overlap.
4. **Quality check** — drop chunks under 50 chars, remove exact duplicates.
5. **Embed** each chunk locally with `sentence-transformers` (no API cost).
6. **Store** vectors in ChromaDB (cosine similarity).
7. **Query** — the question is embedded and matched against stored chunks.
8. **Generate** — the top-k chunks plus the question are sent to Claude, which
   returns an answer that cites its sources.

## Tech stack

| Layer        | Technology                                  |
| ------------ | ------------------------------------------- |
| Backend      | Python, FastAPI, uv                         |
| Frontend     | React 19, TypeScript, Vite, Tailwind (Bun)  |
| Embeddings   | sentence-transformers `all-MiniLM-L6-v2`    |
| Vector DB    | ChromaDB (in-process, persisted to disk)    |
| LLM          | Claude (Anthropic API)                       |
| Process mgmt | pm2 (optional)                              |

## Features

- Document ingestion pipeline with chunking, embedding, and storage
- Data quality checks: deduplication and minimum-length filtering
- Semantic search via cosine similarity over vector embeddings
- Source citations on every answer
- Streaming responses (Server-Sent Events)
- Two-layer prompt-injection defense (server-side keyword filter + system-prompt
  guardrails)
- Pipeline stats dashboard (documents, chunks, average chunk size)
- Local embeddings — only LLM calls incur cost

## Getting started

### Prerequisites

- Python 3.12+ and [uv](https://github.com/astral-sh/uv)
- [Bun](https://bun.sh/)
- An Anthropic API key

### Backend

```bash
cd backend
cp .env.example .env        # then set ANTHROPIC_API_KEY
uv sync
uv run python main.py       # serves on http://localhost:13423
```

### Frontend

```bash
cd frontend
bun install
bun run dev                 # serves on http://localhost:13204
```

### Seed sample documents (optional)

With the backend running:

```bash
./scripts/seed_documents.sh
```

This ingests the neutral sample documents in `data/documents/`.

## Configuration

Environment variables (see `.env.example`):

| Variable            | Description                          | Default                    |
| ------------------- | ------------------------------------ | -------------------------- |
| `ANTHROPIC_API_KEY` | Anthropic API key                    | (required)                 |
| `BACKEND_PORT`      | Backend port                         | `13423`                    |
| `FRONTEND_PORT`     | Frontend port                        | `13204`                    |
| `FRONTEND_URL`      | Frontend origin (CORS)               | `http://localhost:13204`   |
| `CHROMA_PERSIST_DIR`| ChromaDB persistence directory       | `./data/chromadb`          |

## Tests

```bash
cd backend
uv run pytest
```

Covers chunking, data-quality filtering, and prompt-injection detection.

## Project layout

```
backend/
  main.py              FastAPI app + endpoints
  rag/                 chunker, embedder, retriever, generator
  pipeline/            ingestion pipeline + quality checks
  tests/               pytest suite
frontend/
  src/                 React UI (chat, upload, sources, stats)
data/documents/        sample seed documents
scripts/               seeding helper
```

## License

MIT — see [LICENSE](LICENSE).
