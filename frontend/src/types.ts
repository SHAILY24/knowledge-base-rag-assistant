export interface ChatResponse {
  answer: string;
  sources: Array<{
    document: string;
    chunk: string;
    score: number;
  }>;
  metadata: {
    model: string;
    chunks_retrieved: number;
    total_tokens: number;
  };
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: ChatResponse["sources"];
  metadata?: ChatResponse["metadata"];
  loading?: boolean;
}

export interface Document {
  document_id: string;
  filename: string;
  chunks_created?: number;
  chunk_count?: number;
  avg_chunk_size?: number;
}

export interface PipelineStats {
  total_documents: number;
  total_chunks: number;
  avg_chunk_size: number;
  collection_name: string;
  embedding_model: string;
  llm_model: string;
}
