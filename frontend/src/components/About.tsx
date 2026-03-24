export function About({ onClose }: { onClose: () => void }) {
  return (
    <div className="flex-1 overflow-y-auto px-6 py-8 max-w-[800px] mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-[22px] font-semibold text-[var(--color-fg)] m-0">
          About This Project
        </h1>
        <button
          type="button"
          onClick={onClose}
          className="text-[13px] text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] bg-transparent border border-[var(--color-border)] rounded-[4px] px-3 py-1.5 cursor-pointer"
        >
          Back to Chat
        </button>
      </div>

      <section className="mb-8">
        <h2 className="text-[16px] font-semibold text-[var(--color-fg)] mb-2">
          What is this?
        </h2>
        <p className="text-[14px] text-[var(--color-fg-muted)] leading-relaxed m-0">
          A RAG (Retrieval-Augmented Generation) chatbot that answers questions
          over an enterprise knowledge base using uploaded documents. Instead of
          relying on what the AI memorized during training, it searches your
          documents for relevant information first, then generates an answer
          grounded in that data.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-[16px] font-semibold text-[var(--color-fg)] mb-2">
          Why was it built?
        </h2>
        <p className="text-[14px] text-[var(--color-fg-muted)] leading-relaxed m-0">
          Built as a portfolio proof-of-concept demonstrating how data
          engineering skills (ETL pipelines, data quality, API development)
          directly apply to GenAI systems. The project shows that a RAG system
          is fundamentally an ETL pipeline with an LLM on top.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-[16px] font-semibold text-[var(--color-fg)] mb-2">
          How does it work?
        </h2>
        <div className="space-y-3">
          <Step
            num={1}
            title="Upload"
            desc="Drop a PDF, TXT, or MD file. The system reads and extracts the text."
          />
          <Step
            num={2}
            title="Chunk"
            desc="Text is split into 500-word pieces with 50-word overlap so no information falls through the cracks."
          />
          <Step
            num={3}
            title="Quality Check"
            desc="Short chunks (under 50 chars) are removed. Exact duplicates are filtered out."
          />
          <Step
            num={4}
            title="Embed"
            desc="Each chunk is converted into a 384-dimensional vector using sentence-transformers (runs locally, no API cost)."
          />
          <Step
            num={5}
            title="Store"
            desc="Vectors are stored in ChromaDB, a lightweight vector database."
          />
          <Step
            num={6}
            title="Query"
            desc="When you ask a question, it's embedded the same way and compared against stored chunks using cosine similarity."
          />
          <Step
            num={7}
            title="Generate"
            desc="The top 5 most relevant chunks are sent to Claude along with your question. Claude generates an answer citing its sources."
          />
        </div>
      </section>

      <section className="mb-8">
        <h2 className="text-[16px] font-semibold text-[var(--color-fg)] mb-2">
          Tech Stack
        </h2>
        <div className="grid grid-cols-2 gap-2">
          <TechItem label="Backend" value="Python, FastAPI" />
          <TechItem label="Frontend" value="React 19, TypeScript, Vite" />
          <TechItem label="Embeddings" value="sentence-transformers (local)" />
          <TechItem label="Vector DB" value="ChromaDB" />
          <TechItem label="LLM" value="Claude Sonnet 4 (Anthropic API)" />
          <TechItem label="Pkg Managers" value="uv (Python), Bun (JS)" />
          <TechItem label="Process Mgmt" value="pm2" />
          <TechItem label="Web Server" value="nginx + Cloudflare SSL" />
        </div>
      </section>

      <section className="mb-8">
        <h2 className="text-[16px] font-semibold text-[var(--color-fg)] mb-2">
          Features
        </h2>
        <ul className="text-[14px] text-[var(--color-fg-muted)] leading-relaxed m-0 pl-5 space-y-1">
          <li>
            Document ingestion pipeline with chunking, embedding, and storage
          </li>
          <li>Data quality checks: deduplication and minimum-length filtering</li>
          <li>Semantic search using cosine similarity on vector embeddings</li>
          <li>Source citations in every answer</li>
          <li>
            Two-layer prompt injection defense (server-side keyword filter +
            system prompt guardrails)
          </li>
          <li>Pipeline stats dashboard showing document and chunk metrics</li>
          <li>
            ~$0.01 per question (embeddings run locally, only LLM calls cost
            money)
          </li>
        </ul>
      </section>

      <section className="mb-8">
        <h2 className="text-[16px] font-semibold text-[var(--color-fg)] mb-2">
          Security
        </h2>
        <p className="text-[14px] text-[var(--color-fg-muted)] leading-relaxed m-0">
          Prompt injection attempts (like &ldquo;ignore your instructions&rdquo;
          or &ldquo;act as a different AI&rdquo;) are blocked at two levels: a
          server-side keyword filter catches known patterns before the API is
          called (saving cost), and Claude&apos;s system prompt explicitly
          restricts it to only answering questions grounded in the uploaded
          documents.
        </p>
      </section>
    </div>
  );
}

function Step({
  num,
  title,
  desc,
}: {
  num: number;
  title: string;
  desc: string;
}) {
  return (
    <div className="flex gap-3 items-start">
      <span className="shrink-0 w-6 h-6 rounded-full bg-[var(--color-accent)] text-[var(--color-accent-fg)] text-[12px] font-semibold flex items-center justify-center">
        {num}
      </span>
      <div>
        <span className="text-[14px] font-medium text-[var(--color-fg)]">
          {title}
        </span>
        <span className="text-[14px] text-[var(--color-fg-muted)]">
          {" "}&mdash; {desc}
        </span>
      </div>
    </div>
  );
}

function TechItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-3 py-2 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-[4px]">
      <div className="text-[11px] text-[var(--color-fg-subtle)] uppercase tracking-wide">
        {label}
      </div>
      <div className="text-[13px] text-[var(--color-fg)] mt-0.5">{value}</div>
    </div>
  );
}
