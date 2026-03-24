import { useState, useCallback } from "react";
import type { Document, PipelineStats as PipelineStatsType } from "../types";
import { deleteDocument } from "../api";
import { DocumentUpload } from "./DocumentUpload";
import { PipelineStats } from "./PipelineStats";

interface Props {
  documents: Document[];
  stats: PipelineStatsType | null;
  statsLoading: boolean;
  onDocumentUploaded: (doc: Document) => void;
  onDocumentDeleted: (docId: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function Sidebar({
  documents,
  stats,
  statsLoading,
  onDocumentUploaded,
  onDocumentDeleted,
  collapsed,
  onToggleCollapse,
}: Props) {
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = useCallback(
    async (docId: string) => {
      setDeletingId(docId);
      try {
        await deleteDocument(docId);
        onDocumentDeleted(docId);
      } catch {
        // Silently fail for now, document stays in list
      } finally {
        setDeletingId(null);
      }
    },
    [onDocumentDeleted]
  );

  if (collapsed) {
    return (
      <div className="w-10 border-r border-[var(--color-border)] bg-[var(--color-surface)] flex flex-col items-center pt-3 shrink-0">
        <button
          type="button"
          onClick={onToggleCollapse}
          className="w-6 h-6 flex items-center justify-center text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] bg-transparent border-0 cursor-pointer text-[14px]"
          title="Expand sidebar"
        >
          &raquo;
        </button>
      </div>
    );
  }

  return (
    <div className="w-[280px] border-r border-[var(--color-border)] bg-[var(--color-surface)] flex flex-col shrink-0 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--color-border)]">
        <span className="text-[13px] font-medium text-[var(--color-fg)]">
          Documents
        </span>
        <button
          type="button"
          onClick={onToggleCollapse}
          className="w-6 h-6 flex items-center justify-center text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] bg-transparent border-0 cursor-pointer text-[14px]"
          title="Collapse sidebar"
        >
          &laquo;
        </button>
      </div>

      {/* Upload */}
      <DocumentUpload onUploaded={onDocumentUploaded} />

      {/* Document list */}
      <div className="flex-1 overflow-y-auto">
        {documents.length === 0 ? (
          <div className="px-4 py-6 text-center">
            <p className="text-[13px] text-[var(--color-fg-subtle)] m-0">
              Upload a document to get started
            </p>
          </div>
        ) : (
          <div className="flex flex-col">
            {documents.map((doc) => (
              <div
                key={doc.document_id}
                className="group px-4 py-2.5 border-b border-[var(--color-border)] hover:bg-[var(--color-bg)] transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] text-[var(--color-fg)] truncate">
                      {doc.filename}
                    </div>
                    <div className="text-[11px] text-[var(--color-fg-subtle)] mt-0.5">
                      <span className="font-mono tabular-nums">
                        {doc.chunk_count ?? doc.chunks_created}
                      </span>{" "}
                      chunks
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(doc.document_id)}
                    disabled={deletingId === doc.document_id}
                    className="opacity-0 group-hover:opacity-100 text-[11px] text-[var(--color-fg-subtle)] hover:text-[var(--color-warning)] bg-transparent border-0 cursor-pointer px-1 py-0.5 transition-opacity disabled:opacity-40"
                  >
                    {deletingId === doc.document_id ? "..." : "remove"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="border-t border-[var(--color-border)] mt-auto">
        <PipelineStats stats={stats} loading={statsLoading} />
      </div>
    </div>
  );
}
