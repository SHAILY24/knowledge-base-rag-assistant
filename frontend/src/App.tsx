import { useState, useCallback, useRef } from "react";
import type { Document, PipelineStats } from "./types";
import { fetchDocuments, fetchPipelineStats } from "./api";
import { Sidebar } from "./components/Sidebar";
import { ChatArea } from "./components/ChatArea";
import { About } from "./components/About";

function useDataLoader<T>(fetcher: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const loadedRef = useRef(false);

  const load = useCallback(async () => {
    if (loadedRef.current) return;
    loadedRef.current = true;
    setLoading(true);
    try {
      const result = await fetcher();
      setData(result);
    } catch {
      // Silently handle - data stays null
    } finally {
      setLoading(false);
    }
  }, [fetcher]);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fetcher();
      setData(result);
    } catch {
      // Silently handle
    } finally {
      setLoading(false);
    }
  }, [fetcher]);

  return { data, setData, loading, load, reload } as const;
}

export function App() {
  const docs = useDataLoader<Document[]>(fetchDocuments);
  const stats = useDataLoader<PipelineStats>(fetchPipelineStats);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [view, setView] = useState<"chat" | "about">("chat");
  const initRef = useRef(false);

  // Load data on first render
  if (!initRef.current) {
    initRef.current = true;
    docs.load();
    stats.load();
  }

  const handleDocumentUploaded = useCallback(
    (doc: Document) => {
      docs.setData((prev) => (prev ? [...prev, doc] : [doc]));
      stats.reload();
    },
    [docs.setData, stats.reload]
  );

  const handleDocumentDeleted = useCallback(
    (docId: string) => {
      docs.setData((prev) =>
        prev ? prev.filter((d) => d.document_id !== docId) : prev
      );
      stats.reload();
    },
    [docs.setData, stats.reload]
  );

  const documents = docs.data ?? [];

  return (
    <div className="flex h-full">
      <Sidebar
        documents={documents}
        stats={stats.data}
        statsLoading={stats.loading}
        onDocumentUploaded={handleDocumentUploaded}
        onDocumentDeleted={handleDocumentDeleted}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
      />
      <main className="flex-1 min-w-0 bg-[var(--color-bg)] flex flex-col">
        <div className="flex items-center justify-between px-6 py-2 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
          <span className="text-[13px] font-medium text-[var(--color-fg)]">
            {view === "chat" ? "Document Chat" : "About"}
          </span>
          {view === "chat" ? (
            <button
              type="button"
              onClick={() => setView("about")}
              className="text-[12px] text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] bg-transparent border border-[var(--color-border)] rounded-[4px] px-2.5 py-1 cursor-pointer"
            >
              About
            </button>
          ) : null}
        </div>
        {view === "chat" ? (
          <ChatArea hasDocuments={documents.length > 0} />
        ) : (
          <About onClose={() => setView("chat")} />
        )}
      </main>
    </div>
  );
}
