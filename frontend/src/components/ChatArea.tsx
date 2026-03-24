import { useState, useRef, useCallback } from "react";
import type { ChatMessage } from "../types";
import { streamMessage } from "../api";
import { MessageBubble } from "./MessageBubble";

interface Props {
  hasDocuments: boolean;
}

export function ChatArea({ hasDocuments }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    });
  }, []);

  const handleSend = useCallback(async () => {
    const question = input.trim();
    if (!question || sending) return;

    setError(null);
    setInput("");
    setSending(true);

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: question,
    };

    const placeholderId = crypto.randomUUID();
    const placeholder: ChatMessage = {
      id: placeholderId,
      role: "assistant",
      content: "",
      loading: true,
    };

    setMessages((prev) => [...prev, userMsg, placeholder]);
    scrollToBottom();

    try {
      await streamMessage(question, {
        onSources: (sources) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === placeholderId ? { ...m, sources, loading: false } : m
            )
          );
        },
        onDelta: (text) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === placeholderId
                ? { ...m, content: m.content + text, loading: false }
                : m
            )
          );
          scrollToBottom();
        },
        onMetadata: (metadata) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === placeholderId ? { ...m, metadata, loading: false } : m
            )
          );
        },
      });
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== placeholderId));
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Try again."
      );
    } finally {
      setSending(false);
      scrollToBottom();
    }
  }, [input, sending, scrollToBottom]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-6">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-[14px] text-[var(--color-fg-subtle)]">
              {hasDocuments
                ? "Ask a question about your documents"
                : "Upload a document to start asking questions"}
            </p>
          </div>
        ) : (
          messages.map((msg) => <MessageBubble key={msg.id} message={msg} />)
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="mx-6 mb-2 px-3 py-2 text-[13px] text-[var(--color-warning)] bg-[var(--color-surface)] border border-[var(--color-border)] rounded-[4px]">
          {error}
        </div>
      )}

      {/* Input */}
      <div className="border-t border-[var(--color-border)] px-6 py-4 bg-[var(--color-surface)]">
        <div className="flex gap-3 items-end max-w-[800px] mx-auto">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              hasDocuments
                ? "Ask a question..."
                : "Upload a document first"
            }
            disabled={!hasDocuments || sending}
            rows={1}
            className="flex-1 resize-none border border-[var(--color-border)] rounded-[4px] px-3 py-2.5 text-[14px] text-[var(--color-fg)] bg-[var(--color-bg)] placeholder:text-[var(--color-fg-subtle)] focus:outline-none focus:border-[var(--color-accent)] transition-colors disabled:opacity-50"
            style={{ minHeight: 40, maxHeight: 160 }}
            onInput={(e) => {
              const el = e.currentTarget;
              el.style.height = "auto";
              el.style.height = Math.min(el.scrollHeight, 160) + "px";
            }}
          />
          <button
            type="button"
            onClick={handleSend}
            disabled={!input.trim() || sending || !hasDocuments}
            className="px-4 py-2.5 text-[13px] font-medium bg-[var(--color-accent)] text-[var(--color-accent-fg)] rounded-[4px] border-0 cursor-pointer hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
