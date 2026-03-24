import { useState, useRef, useCallback } from "react";
import { uploadDocument } from "../api";
import type { Document } from "../types";

interface Props {
  onUploaded: (doc: Document) => void;
}

const ACCEPTED = ".pdf,.txt,.md";

export function DocumentUpload({ onUploaded }: Props) {
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    async (file: File) => {
      const ext = file.name.split(".").pop()?.toLowerCase();
      if (!ext || !["pdf", "txt", "md"].includes(ext)) {
        setError("Only PDF, TXT, and MD files are supported.");
        return;
      }

      setError(null);
      setSuccessMsg(null);
      setProgress(0);

      try {
        const doc = await uploadDocument(file, setProgress);
        setSuccessMsg(
          `Added ${doc.filename} \u2014 ${doc.chunks_created} chunks indexed`
        );
        onUploaded(doc);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Upload failed. Try again."
        );
      } finally {
        setProgress(null);
        if (inputRef.current) inputRef.current.value = "";
      }
    },
    [onUploaded]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  return (
    <div className="p-4">
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => inputRef.current?.click()}
        className={`border border-dashed rounded-[4px] px-4 py-5 text-center cursor-pointer transition-colors ${
          dragging
            ? "border-[var(--color-accent)] bg-[var(--color-bg)]"
            : "border-[var(--color-border)] hover:border-[var(--color-fg-subtle)]"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED}
          onChange={handleChange}
          className="hidden"
        />
        {progress !== null ? (
          <div>
            <div className="text-[13px] text-[var(--color-fg-muted)] mb-2">
              Uploading...
            </div>
            <div className="h-1 w-full bg-[var(--color-border)] rounded-[2px] overflow-hidden">
              <div
                className="h-full bg-[var(--color-accent)] transition-[width] duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : (
          <div>
            <div className="text-[13px] text-[var(--color-fg-muted)]">
              Drop a file here, or click to browse
            </div>
            <div className="text-[11px] text-[var(--color-fg-subtle)] mt-1">
              PDF, TXT, MD
            </div>
          </div>
        )}
      </div>

      {successMsg && (
        <div className="mt-2 text-[12px] text-[var(--color-success)]">
          {successMsg}
        </div>
      )}

      {error && (
        <div className="mt-2 text-[12px] text-[var(--color-warning)]">
          {error}
        </div>
      )}
    </div>
  );
}
