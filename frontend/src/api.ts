import type { ChatResponse, Document, PipelineStats } from "./types";

const BASE = window.location.hostname === "localhost"
  ? "http://localhost:13423"
  : "";

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

async function request<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, options);
  } catch {
    throw new ApiError(
      "Couldn't reach the backend. Is it running on port 13423?",
      0
    );
  }

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new ApiError(
      body || `Request failed with status ${res.status}`,
      res.status
    );
  }

  return res.json() as Promise<T>;
}

export function fetchDocuments(): Promise<Document[]> {
  return request<Document[]>("/api/documents");
}

export function deleteDocument(docId: string): Promise<void> {
  return request<void>(`/api/documents/${docId}`, { method: "DELETE" });
}

export async function uploadDocument(
  file: File,
  onProgress?: (pct: number) => void
): Promise<Document> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const uploadUrl = `${BASE}/api/documents/upload`;
    xhr.open("POST", uploadUrl);

    xhr.upload.addEventListener("progress", (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    });

    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText) as Document);
        } catch {
          reject(new ApiError("Invalid response from server", xhr.status));
        }
      } else {
        reject(
          new ApiError(
            xhr.responseText || `Upload failed with status ${xhr.status}`,
            xhr.status
          )
        );
      }
    });

    xhr.addEventListener("error", () => {
      reject(
        new ApiError(
          "Couldn't reach the backend. Is it running on port 13423?",
          0
        )
      );
    });

    const formData = new FormData();
    formData.append("file", file);
    xhr.send(formData);
  });
}

export function sendMessage(
  question: string,
  topK = 5
): Promise<ChatResponse> {
  return request<ChatResponse>("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, top_k: topK }),
  });
}

export interface StreamHandlers {
  onSources?: (sources: ChatResponse["sources"]) => void;
  onDelta?: (text: string) => void;
  onMetadata?: (metadata: ChatResponse["metadata"]) => void;
  signal?: AbortSignal;
}

export async function streamMessage(
  question: string,
  handlers: StreamHandlers,
  topK = 5
): Promise<void> {
  let res: Response;
  try {
    res = await fetch(`${BASE}/api/chat/stream`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, top_k: topK }),
      signal: handlers.signal,
    });
  } catch {
    throw new ApiError(
      "Couldn't reach the backend. Is it running on port 13423?",
      0
    );
  }

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new ApiError(
      body || `Request failed with status ${res.status}`,
      res.status
    );
  }

  if (!res.body) {
    throw new ApiError("Streaming not supported by response", 0);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const dispatch = (event: string, dataRaw: string) => {
    let data: unknown;
    try {
      data = JSON.parse(dataRaw);
    } catch {
      return;
    }
    if (event === "sources" && handlers.onSources) {
      handlers.onSources((data as { sources: ChatResponse["sources"] }).sources);
    } else if (event === "delta" && handlers.onDelta) {
      handlers.onDelta((data as { text: string }).text);
    } else if (event === "metadata" && handlers.onMetadata) {
      handlers.onMetadata(data as ChatResponse["metadata"]);
    } else if (event === "error") {
      throw new ApiError(
        (data as { message: string }).message ?? "Streaming error",
        500
      );
    }
  };

  const flushBlock = (block: string) => {
    let event = "message";
    const dataLines: string[] = [];
    for (const line of block.split("\n")) {
      if (line.startsWith("event:")) {
        event = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trimStart());
      }
    }
    if (dataLines.length > 0) {
      dispatch(event, dataLines.join("\n"));
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let sep: number;
    while ((sep = buffer.indexOf("\n\n")) !== -1) {
      const block = buffer.slice(0, sep);
      buffer = buffer.slice(sep + 2);
      if (block.trim()) flushBlock(block);
    }
  }

  if (buffer.trim()) flushBlock(buffer);
}

export function fetchPipelineStats(): Promise<PipelineStats> {
  return request<PipelineStats>("/api/pipeline/stats");
}
