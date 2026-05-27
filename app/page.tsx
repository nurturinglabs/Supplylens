"use client";

import { useState, useRef, useEffect } from "react";
import { Header } from "@/components/header";
import type { ChatMessage, Citation } from "@/lib/types";

const EXAMPLE_QUESTIONS = [
  "Which suppliers have force majeure clauses covering geopolitical events?",
  "What is the lead time SLA for our semiconductor supplier?",
  "Which suppliers are ISO 9001 certified?",
  "What are the payment terms with Yangtze Precision?",
  "What happens if NorthStar Logistics misses a delivery SLA?",
  "Which supplier contracts include audit rights?",
  "What is the RMA process for defective components?",
];

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const threadRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    threadRef.current?.scrollTo({
      top: threadRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, loading]);

  async function send(query: string) {
    if (!query.trim() || loading) return;
    const trimmed = query.trim();

    const userMessage: ChatMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      content: trimmed,
      answerFound: true,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: trimmed,
          conversationHistory: messages,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { message: ChatMessage };
      setMessages((prev) => [...prev, data.message]);
    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: "assistant",
          content: "Sorry, something went wrong. Please try again.",
          answerFound: false,
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-screen flex-col bg-slate-50">
      <Header />
      <div ref={threadRef} className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-6 py-10">
          {messages.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="space-y-5">
              {messages.map((m) => (
                <MessageView key={m.id} message={m} />
              ))}
              {loading && <LoadingBubble />}
            </div>
          )}
        </div>
      </div>
      <ChipRow onPick={send} disabled={loading} />
      <InputBar
        value={input}
        onChange={setInput}
        onSend={() => send(input)}
        disabled={loading}
      />
    </div>
  );
}

function EmptyState() {
  return (
    <div className="py-20 text-center">
      <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-lg bg-supply-50 ring-1 ring-supply-200">
        <SearchIcon />
      </div>
      <h2 className="text-lg font-semibold tracking-tight text-supply-950">
        Ask about your supplier corpus
      </h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-500">
        Answers are grounded in 6 supplier documents — contracts, SLAs, and
        compliance certifications. Each response includes citations to the
        exact clause.
      </p>
    </div>
  );
}

function MessageView({ message }: { message: ChatMessage }) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[78%] rounded-lg rounded-tr-sm bg-supply-800 px-4 py-2.5 text-[14px] leading-relaxed text-white shadow-card">
          {message.content}
        </div>
      </div>
    );
  }
  const isNotFound = !message.answerFound;
  return (
    <div className="flex justify-start">
      <div className="w-full max-w-[88%]">
        <div
          className={`rounded-lg rounded-tl-sm border px-4 py-3 text-[14px] leading-relaxed shadow-card ${
            isNotFound
              ? "border-amber-200 bg-amber-50/70 text-slate-700"
              : "border-slate-200 bg-white text-slate-900"
          }`}
        >
          {isNotFound && (
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <InfoIcon />
              Not found in corpus
            </div>
          )}
          <p className="whitespace-pre-wrap">{message.content}</p>
        </div>
        {message.citations && message.citations.length > 0 && (
          <CitationPanel citations={message.citations} />
        )}
      </div>
    </div>
  );
}

function CitationPanel({ citations }: { citations: Citation[] }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="mt-2.5">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-supply-700 transition-colors hover:text-supply-900"
      >
        <span className="inline-block w-3 text-center">{open ? "▾" : "▸"}</span>
        {citations.length} {citations.length === 1 ? "source" : "sources"}
      </button>
      {open && (
        <div className="mt-2 space-y-2">
          {citations.map((c, i) => (
            <CitationItem key={i} citation={c} />
          ))}
        </div>
      )}
    </div>
  );
}

function CitationItem({ citation }: { citation: Citation }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-card">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-supply-50/60 px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="block h-1.5 w-1.5 rounded-full bg-supply-600" />
          <p className="text-[11px] font-semibold uppercase tracking-wider text-supply-800">
            {citation.supplierName} · {citation.documentType}
          </p>
        </div>
        <span className="shrink-0 text-[11px] font-medium tabular-nums text-slate-400">
          {(citation.relevanceScore * 100).toFixed(0)}%
        </span>
      </div>
      <p
        className={`cursor-pointer px-3 py-2.5 font-mono text-[12px] leading-relaxed text-slate-600 ${
          expanded ? "" : "line-clamp-3"
        }`}
        onClick={() => setExpanded(!expanded)}
        title={expanded ? "Click to collapse" : "Click to expand"}
      >
        {citation.chunkText}
      </p>
    </div>
  );
}

function LoadingBubble() {
  return (
    <div className="flex justify-start">
      <div className="flex items-center gap-1.5 rounded-lg rounded-tl-sm border border-slate-200 bg-white px-4 py-3 shadow-card">
        <Dot />
        <Dot delay="120ms" />
        <Dot delay="240ms" />
      </div>
    </div>
  );
}

function Dot({ delay = "0ms" }: { delay?: string }) {
  return (
    <span
      className="block h-1.5 w-1.5 animate-pulse rounded-full bg-supply-500"
      style={{ animationDelay: delay }}
    />
  );
}

function ChipRow({
  onPick,
  disabled,
}: {
  onPick: (q: string) => void;
  disabled: boolean;
}) {
  return (
    <div className="border-t border-slate-200 bg-white/85 backdrop-blur">
      <div className="mx-auto flex max-w-5xl gap-2 overflow-x-auto px-6 py-3">
        {EXAMPLE_QUESTIONS.map((q) => (
          <button
            key={q}
            disabled={disabled}
            onClick={() => onPick(q)}
            className="shrink-0 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-[12px] font-medium text-slate-700 transition-all hover:border-supply-300 hover:bg-supply-50 hover:text-supply-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}

function InputBar({
  value,
  onChange,
  onSend,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  disabled: boolean;
}) {
  return (
    <div className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-3xl px-6 py-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSend();
          }}
          className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white p-1.5 shadow-card transition-all focus-within:border-supply-400 focus-within:ring-2 focus-within:ring-supply-100"
        >
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Ask about a supplier, clause, or SLA…"
            disabled={disabled}
            className="flex-1 bg-transparent px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={disabled || !value.trim()}
            aria-label="Send"
            className="flex items-center justify-center rounded-md bg-supply-700 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-supply-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
          >
            <SendIcon />
          </button>
        </form>
        <p className="mt-2 text-center text-[11px] text-slate-400">
          Retrieval: OpenAI text-embedding-3-small · Generation: Claude Sonnet
          4.6 · Vector store: Supabase pgvector
        </p>
      </div>
    </div>
  );
}

function SendIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="12" y1="19" x2="12" y2="5" />
      <polyline points="5 12 12 5 19 12" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="text-supply-700"
    >
      <circle cx="11" cy="11" r="7" />
      <line x1="20" y1="20" x2="16.5" y2="16.5" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  );
}
