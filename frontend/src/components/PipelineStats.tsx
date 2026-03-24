import type { PipelineStats as PipelineStatsType } from "../types";

interface Props {
  stats: PipelineStatsType | null;
  loading: boolean;
}

export function PipelineStats({ stats, loading }: Props) {
  if (loading) {
    return (
      <div className="p-4">
        <div className="h-3 w-[60%] rounded-[2px] bg-[var(--color-border)] animate-pulse mb-3" />
        <div className="h-3 w-[40%] rounded-[2px] bg-[var(--color-border)] animate-pulse mb-3" />
        <div className="h-3 w-[50%] rounded-[2px] bg-[var(--color-border)] animate-pulse" />
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="p-4">
      <h3 className="text-[11px] font-medium uppercase tracking-wider text-[var(--color-fg-subtle)] m-0 mb-3">
        Pipeline
      </h3>
      <div className="flex flex-col gap-2">
        <div className="flex justify-between text-[13px]">
          <span className="text-[var(--color-fg-muted)]">Documents</span>
          <span className="font-mono tabular-nums text-[var(--color-fg)]">
            {stats.total_documents}
          </span>
        </div>
        <div className="flex justify-between text-[13px]">
          <span className="text-[var(--color-fg-muted)]">Chunks</span>
          <span className="font-mono tabular-nums text-[var(--color-fg)]">
            {stats.total_chunks.toLocaleString()}
          </span>
        </div>
        <div className="flex justify-between text-[13px]">
          <span className="text-[var(--color-fg-muted)]">Avg chunk</span>
          <span className="font-mono tabular-nums text-[var(--color-fg)]">
            {Math.round(stats.avg_chunk_size)} chars
          </span>
        </div>
        <div className="mt-2 pt-2 border-t border-[var(--color-border)]">
          <div className="text-[11px] text-[var(--color-fg-subtle)] mb-1">
            Embedding
          </div>
          <div className="text-[12px] font-mono text-[var(--color-fg-muted)] truncate">
            {stats.embedding_model}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-[var(--color-fg-subtle)] mb-1">
            LLM
          </div>
          <div className="text-[12px] font-mono text-[var(--color-fg-muted)] truncate">
            {stats.llm_model}
          </div>
        </div>
      </div>
    </div>
  );
}
