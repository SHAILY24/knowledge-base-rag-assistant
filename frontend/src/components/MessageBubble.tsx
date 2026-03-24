import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { ChatMessage } from "../types";
import { SourceCitations } from "./SourceCitations";

interface Props {
  message: ChatMessage;
}

function SkeletonBlock() {
  return (
    <div className="flex flex-col gap-2 py-1">
      <div className="h-3 w-[80%] rounded-[2px] bg-[var(--color-border)] animate-pulse" />
      <div className="h-3 w-[60%] rounded-[2px] bg-[var(--color-border)] animate-pulse" />
      <div className="h-3 w-[70%] rounded-[2px] bg-[var(--color-border)] animate-pulse" />
    </div>
  );
}

export function MessageBubble({ message }: Props) {
  const isUser = message.role === "user";

  return (
    <div
      className={`flex ${isUser ? "justify-end" : "justify-start"} mb-3`}
    >
      <div
        className={`max-w-[680px] px-4 py-3 rounded-[6px] ${
          isUser
            ? "bg-[var(--color-accent)] text-[var(--color-accent-fg)]"
            : "bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-fg)]"
        }`}
      >
        {message.loading ? (
          <SkeletonBlock />
        ) : (
          <>
            {isUser ? (
              <p className="text-[14px] leading-[1.6] m-0 whitespace-pre-wrap">
                {message.content}
              </p>
            ) : (
              <div className="markdown-body text-[14px] leading-[1.6]">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {message.content}
                </ReactMarkdown>
              </div>
            )}
            {message.sources && message.sources.length > 0 && (
              <SourceCitations sources={message.sources} />
            )}
            {message.metadata && (
              <div className="mt-2 text-[11px] font-mono tabular-nums text-[var(--color-fg-subtle)]">
                {message.metadata.model} &middot;{" "}
                {message.metadata.chunks_retrieved} chunks &middot;{" "}
                {message.metadata.total_tokens.toLocaleString()} tokens
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
