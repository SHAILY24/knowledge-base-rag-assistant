import { useState } from "react";
import type { ChatResponse } from "../types";

interface Props {
  sources: ChatResponse["sources"];
}

export function SourceCitations({ sources }: Props) {
  const [open, setOpen] = useState(false);

  if (sources.length === 0) return null;

  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="text-[13px] text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] transition-colors cursor-pointer bg-transparent border-0 p-0 font-[var(--font-sans)]"
      >
        {open ? "Hide" : "Show"} {sources.length} source
        {sources.length !== 1 ? "s" : ""}
      </button>

      {open && (
        <div className="mt-2 flex flex-col gap-2">
          {sources.map((src, i) => (
            <div
              key={i}
              className="border border-[var(--color-border)] rounded-[4px] p-3"
            >
              <div className="flex items-baseline justify-between gap-3 mb-1">
                <span className="text-[12px] font-medium text-[var(--color-fg-muted)] truncate">
                  {src.document}
                </span>
                <span className="text-[11px] font-mono tabular-nums text-[var(--color-fg-subtle)] shrink-0">
                  {(src.score * 100).toFixed(1)}% match
                </span>
              </div>
              <p className="text-[13px] text-[var(--color-fg)] leading-[1.5] m-0 whitespace-pre-wrap">
                {src.chunk}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
