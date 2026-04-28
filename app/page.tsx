"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useState } from "react";
import type { DemoUIMessage, RetrievedHit } from "./types";

const PRESETS = [
  {
    label: "単発ヒット (RAG 有利)",
    text: "Acme Cloud の Pro プランの料金とAPI上限を教えて",
  },
  {
    label: "多段ホップ (Agentic 有利)",
    text: "先月（2026年3月）の障害でいちばん影響範囲が広かった件の根本原因と、関連する仕様書の内容を教えて",
  },
  {
    label: "語彙ギャップ (Agentic 有利)",
    text: "サインインできない時の対処方法を教えて",
  },
];

export default function Page() {
  const [input, setInput] = useState(PRESETS[0].text);

  const rag = useChat<DemoUIMessage>({
    transport: new DefaultChatTransport({ api: "/api/rag" }),
  });
  const agentic = useChat<DemoUIMessage>({
    transport: new DefaultChatTransport({ api: "/api/agentic" }),
  });

  const submit = (text: string) => {
    if (!text.trim()) return;
    rag.sendMessage({ text });
    agentic.sendMessage({ text });
  };

  const ragBusy = rag.status === "submitted" || rag.status === "streaming";
  const agenticBusy =
    agentic.status === "submitted" || agentic.status === "streaming";
  const busy = ragBusy || agenticBusy;

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <header className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight">
            RAG vs Agentic Search
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
            同じ質問を 2 つの方式に投げて、検索戦略と回答の違いを並べて確認します。
          </p>
        </header>

        <section className="mb-4 flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              onClick={() => setInput(p.text)}
              className="text-xs px-3 py-1.5 rounded-full border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            >
              {p.label}
            </button>
          ))}
        </section>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(input);
          }}
          className="mb-6 flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={busy}
            placeholder="質問を入力..."
            className="flex-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-md bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 disabled:opacity-50"
          >
            {busy ? "実行中..." : "両方に投げる"}
          </button>
        </form>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Panel
            title="RAG (1回検索 → 回答)"
            tone="rag"
            busy={ragBusy}
            messages={rag.messages}
            error={rag.error}
          />
          <Panel
            title="Agentic Search (LLM が検索を計画)"
            tone="agentic"
            busy={agenticBusy}
            messages={agentic.messages}
            error={agentic.error}
          />
        </div>
      </div>
    </div>
  );
}

function Panel({
  title,
  tone,
  busy,
  messages,
  error,
}: {
  title: string;
  tone: "rag" | "agentic";
  busy: boolean;
  messages: DemoUIMessage[];
  error: Error | undefined;
}) {
  const accent =
    tone === "rag"
      ? "border-emerald-300 dark:border-emerald-800"
      : "border-violet-300 dark:border-violet-800";
  const badge =
    tone === "rag"
      ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200"
      : "bg-violet-100 dark:bg-violet-950 text-violet-800 dark:text-violet-200";

  return (
    <div
      className={`rounded-lg border ${accent} bg-white dark:bg-zinc-900 p-4 flex flex-col min-h-[400px]`}
    >
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold text-sm">
          <span className={`inline-block px-2 py-0.5 rounded mr-2 text-xs ${badge}`}>
            {tone.toUpperCase()}
          </span>
          {title}
        </h2>
        {busy && (
          <span className="text-xs text-zinc-500 animate-pulse">streaming...</span>
        )}
      </div>

      <div className="flex flex-col gap-4 text-sm">
        {error && (
          <div className="rounded border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-800 dark:text-red-300">
            <div className="font-medium mb-1">エラー</div>
            <div className="whitespace-pre-wrap font-mono text-[11px]">
              {error.message}
            </div>
          </div>
        )}
        {messages.length === 0 && !error && (
          <p className="text-zinc-400 text-xs italic">
            質問を投げるとここに結果が表示されます。
          </p>
        )}
        {messages.map((m) => (
          <MessageView key={m.id} message={m} tone={tone} />
        ))}
      </div>
    </div>
  );
}

function MessageView({
  message,
  tone,
}: {
  message: DemoUIMessage;
  tone: "rag" | "agentic";
}) {
  if (message.role === "user") {
    return (
      <div className="text-xs text-zinc-500 border-l-2 border-zinc-300 dark:border-zinc-700 pl-2">
        <span className="font-medium">Q: </span>
        {message.parts
          .filter((p) => p.type === "text")
          .map((p, i) => (
            <span key={i}>{(p as { text: string }).text}</span>
          ))}
      </div>
    );
  }

  const meta = message.metadata;
  const retrieved = meta && meta.mode === "rag" ? meta.retrieved : null;

  return (
    <div className="space-y-2">
      {tone === "rag" && retrieved && <RetrievedList hits={retrieved} />}

      {message.parts.map((part, i) => {
        if (part.type === "text") {
          return (
            <div key={i} className="whitespace-pre-wrap leading-relaxed">
              {part.text}
            </div>
          );
        }
        if (part.type === "step-start" && i > 0) {
          return (
            <div
              key={i}
              className="text-[10px] uppercase tracking-wider text-zinc-400 mt-2"
            >
              ── next step ──
            </div>
          );
        }
        if (part.type === "tool-searchDocs") {
          return (
            <SearchDocsPart key={i} part={part as unknown as SearchDocsPartType} />
          );
        }
        if (part.type === "tool-readDoc") {
          return (
            <ReadDocPart key={i} part={part as unknown as ReadDocPartType} />
          );
        }
        return null;
      })}
    </div>
  );
}

function RetrievedList({ hits }: { hits: RetrievedHit[] }) {
  return (
    <div className="rounded border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-2 text-xs">
      <div className="font-medium text-zinc-600 dark:text-zinc-400 mb-1">
        取得したチャンク ({hits.length})
      </div>
      {hits.length === 0 ? (
        <div className="text-zinc-400 italic">該当なし</div>
      ) : (
        <ul className="space-y-1">
          {hits.map((h) => (
            <li key={h.id} className="flex gap-2">
              <span className="text-zinc-400 shrink-0">[{h.id}]</span>
              <span className="text-zinc-700 dark:text-zinc-300 truncate">
                {h.title}
              </span>
              <span className="text-zinc-400 ml-auto shrink-0">
                score {h.score}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

type SearchDocsPartType = {
  type: "tool-searchDocs";
  state: string;
  input?: { query: string };
  output?: {
    query: string;
    hits: RetrievedHit[];
  };
};

function SearchDocsPart({ part }: { part: SearchDocsPartType }) {
  return (
    <div className="rounded border border-violet-200 dark:border-violet-900 bg-violet-50 dark:bg-violet-950/40 p-2 text-xs">
      <div className="font-medium text-violet-700 dark:text-violet-300">
        🔎 searchDocs
        {part.input?.query && (
          <span className="ml-2 font-mono text-violet-900 dark:text-violet-100">
            &quot;{part.input.query}&quot;
          </span>
        )}
      </div>
      {part.output && (
        <ul className="mt-1 space-y-0.5 text-zinc-700 dark:text-zinc-300">
          {part.output.hits.length === 0 ? (
            <li className="italic text-zinc-400">該当なし</li>
          ) : (
            part.output.hits.map((h) => (
              <li key={h.id} className="flex gap-2">
                <span className="text-zinc-400">[{h.id}]</span>
                <span className="truncate">{h.title}</span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

type ReadDocPartType = {
  type: "tool-readDoc";
  state: string;
  input?: { id: string };
  output?:
    | { id: string; found: false }
    | {
        id: string;
        found: true;
        title: string;
        category: string;
        content: string;
      };
};

function ReadDocPart({ part }: { part: ReadDocPartType }) {
  return (
    <div className="rounded border border-violet-200 dark:border-violet-900 bg-violet-50 dark:bg-violet-950/40 p-2 text-xs">
      <div className="font-medium text-violet-700 dark:text-violet-300">
        📄 readDoc
        {part.input?.id && (
          <span className="ml-2 font-mono text-violet-900 dark:text-violet-100">
            {part.input.id}
          </span>
        )}
      </div>
      {part.output && part.output.found && (
        <div className="mt-1 text-zinc-600 dark:text-zinc-400 truncate">
          → {part.output.title}
        </div>
      )}
      {part.output && !part.output.found && (
        <div className="mt-1 text-red-600">→ 見つかりませんでした</div>
      )}
    </div>
  );
}
