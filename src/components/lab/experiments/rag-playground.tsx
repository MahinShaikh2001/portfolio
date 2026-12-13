"use client";

import { useId, useMemo, useState } from "react";
import { Panel, Segmented, Slider, Stat, cx } from "@/components/ui/controls";
import { EXAMPLE_QUESTIONS, KB, buildChunks, extractiveAnswer, highlight, rank, type Method } from "@/lib/lab/rag-playground";

function Highlighted({ text, terms }: { text: string; terms: string[] }) {
  return (
    <>
      {highlight(text, terms).map((s, i) =>
        s.hit ? (
          <mark key={i} className="rounded-sm bg-signal-dim px-0.5 text-ink">
            {s.text}
          </mark>
        ) : (
          <span key={i}>{s.text}</span>
        ),
      )}
    </>
  );
}

export default function RagPlayground() {
  const qId = useId();
  const [query, setQuery] = useState(EXAMPLE_QUESTIONS[0]);
  const [size, setSize] = useState(40);
  const [overlap, setOverlap] = useState(10);
  const [method, setMethod] = useState<Method>("bm25");
  const [k, setK] = useState(3);

  const effOverlap = Math.min(overlap, size - 5);
  const chunks = useMemo(() => buildChunks(KB, size, effOverlap), [size, effOverlap]);
  const ranked = useMemo(() => rank(chunks, query, method, k), [chunks, query, method, k]);
  const answer = useMemo(() => extractiveAnswer(query, ranked, 2), [query, ranked]);
  const top = ranked[0]?.score ?? 1;

  return (
    <div className="flex flex-col gap-6">
      <p className="text-ink-2">Ask a question about the fictional Trackwell T4 tracker, then change chunking and ranking to see what the model would be given.</p>

      <div className="flex flex-col gap-2">
        <label htmlFor={qId} className="text-sm text-ink-2">
          Question
        </label>
        <input
          id={qId}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="min-h-10 w-full min-w-0 rounded-md border border-rule-strong bg-bg px-3 text-ink"
          autoComplete="off"
        />
        <ul className="flex flex-wrap gap-2" aria-label="Example questions">
          {EXAMPLE_QUESTIONS.map((q) => (
            <li key={q}>
              <button
                type="button"
                onClick={() => setQuery(q)}
                aria-pressed={q === query}
                className={cx("rounded-full border px-3 py-1 text-sm", q === query ? "border-signal text-signal" : "border-rule text-ink-2 hover:text-ink")}
              >
                {q}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Slider label="Chunk size (words)" value={size} min={15} max={120} step={5} onChange={setSize} />
        <Slider label="Overlap (words)" value={effOverlap} min={0} max={Math.max(0, size - 5)} step={1} onChange={setOverlap} />
        <Slider label="Top-k" value={k} min={1} max={6} onChange={setK} />
        <Segmented
          label="Ranking (lexical, not embeddings)"
          value={method}
          onChange={setMethod}
          options={[
            { value: "bm25", label: "BM25" },
            { value: "tfidf", label: "TF-IDF cosine" },
          ]}
        />
      </div>

      <div className="flex flex-wrap gap-x-10 gap-y-3" aria-live="polite">
        <Stat label="Documents" value={KB.length} />
        <Stat label="Chunks indexed" value={chunks.length} />
        <Stat label="Chunks retrieved" value={`${ranked.length}/${k}`} />
        <Stat label="Score" value={method === "bm25" ? "BM25" : "cosine"} hint={method === "bm25" ? "unbounded, higher is better" : "0 to 1"} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <section aria-label="Retrieved chunks" className="flex min-w-0 flex-col gap-3">
          <h3 className="text-sm text-ink-2">Retrieved chunks, ranked</h3>
          {ranked.length === 0 && <p className="text-sm text-ink-3">No chunk shares a term with the question. Lexical ranking cannot match synonyms.</p>}
          <ol className="flex flex-col gap-3">
            {ranked.map((r, i) => (
              <li key={r.chunk.id} className="rounded-md border border-rule bg-bg p-3">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
                  <span className="text-ink">
                    <span className="mr-2 font-mono text-signal">[{i + 1}]</span>
                    {r.chunk.title}
                    <span className="ml-2 font-mono text-xs text-ink-3">{r.chunk.id}</span>
                  </span>
                  <span className="font-mono text-ink-2 tabular-nums">{r.score.toFixed(3)}</span>
                </div>
                <div className="mt-2 h-1 w-full rounded-full bg-bg-3" aria-hidden>
                  <div className="h-1 rounded-full bg-signal" style={{ width: `${Math.max(4, (r.score / top) * 100)}%` }} />
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink-2">
                  <Highlighted text={r.chunk.text} terms={r.matched} />
                </p>
                <p className="mt-1 text-xs text-ink-3">matched stems: {r.matched.join(", ")}</p>
              </li>
            ))}
          </ol>
        </section>

        <div className="flex min-w-0 flex-col gap-4">
          <Panel label="Extractive answer">
            <h3 className="text-sm text-ink-2">Extractive answer</h3>
            <p className="mb-2 text-xs text-ink-3">Whole sentences copied from the retrieved chunks, ranked by query-term overlap. Nothing is generated.</p>
            <div aria-live="polite">
              {answer.length === 0 ? (
                <p className="text-ink-3">No complete sentence in the retrieved chunks answers this. Try a larger chunk size or higher top-k.</p>
              ) : (
                <p className="leading-relaxed text-ink">
                  {answer.map((a, i) => (
                    <span key={i}>
                      {a.text} <sup className="font-mono text-signal">[{a.cite}]</sup>{" "}
                    </span>
                  ))}
                </p>
              )}
            </div>
          </Panel>
          <section aria-label="Assembled context" className="rounded-md border border-rule bg-bg">
            <h3 className="border-b border-rule px-3 py-2 text-sm text-ink-2">Assembled context sent to the model</h3>
            <pre tabIndex={0} className="max-h-80 overflow-auto whitespace-pre-wrap break-words px-3 py-2 font-mono text-[0.78rem] leading-relaxed text-ink-2">
              {ranked.length
                ? `Answer using only the sources below. Cite as [n].\n\n${ranked.map((r, i) => `[${i + 1}] ${r.chunk.title} (${r.chunk.id})\n${r.chunk.text}`).join("\n\n")}\n\nQuestion: ${query}`
                : "// empty: nothing retrieved"}
            </pre>
          </section>
        </div>
      </div>

      <details className="rounded-md border border-rule">
        <summary className="cursor-pointer px-3 py-2 text-sm text-ink-2">Browse all {chunks.length} chunks</summary>
        <ol className="max-h-80 overflow-auto border-t border-rule px-3 py-2 text-sm">
          {chunks.map((c) => (
            <li key={c.id} className="border-b border-rule py-2 last:border-0">
              <span className="font-mono text-xs text-ink-3">{c.id}</span>
              <span className="ml-2 text-ink-2">{c.text}</span>
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
