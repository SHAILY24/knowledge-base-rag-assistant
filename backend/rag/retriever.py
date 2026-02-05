"""ChromaDB query wrapper for retrieving relevant chunks."""

from dataclasses import dataclass

import chromadb

from rag.embedder import embed_texts


COLLECTION_NAME = "kb_docs"


@dataclass
class RetrievedChunk:
    document: str
    chunk: str
    score: float


def get_chroma_client(persist_dir: str) -> chromadb.PersistentClient:
    """Create a persistent ChromaDB client."""
    return chromadb.PersistentClient(path=persist_dir)


def get_or_create_collection(client: chromadb.PersistentClient) -> chromadb.Collection:
    """Get or create the document collection."""
    return client.get_or_create_collection(
        name=COLLECTION_NAME,
        metadata={"hnsw:space": "cosine"},
    )


def query_collection(
    collection: chromadb.Collection,
    question: str,
    top_k: int = 5,
) -> list[RetrievedChunk]:
    """Query the collection and return ranked chunks."""
    query_embedding = embed_texts([question])[0]

    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=min(top_k, collection.count()) if collection.count() > 0 else 1,
        include=["documents", "metadatas", "distances"],
    )

    if not results["documents"] or not results["documents"][0]:
        return []

    chunks: list[RetrievedChunk] = []
    for doc, metadata, distance in zip(
        results["documents"][0],
        results["metadatas"][0],
        results["distances"][0],
    ):
        # ChromaDB cosine distance: 0 = identical, 2 = opposite
        # Convert to similarity score: 1 - (distance / 2)
        score = round(1 - (distance / 2), 4)
        chunks.append(
            RetrievedChunk(
                document=metadata.get("filename", "unknown"),
                chunk=doc,
                score=score,
            )
        )

    return chunks
