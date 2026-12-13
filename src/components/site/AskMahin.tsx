"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ask, SUGGESTED, type AskAnswer } from "@/lib/ask";
import { closeOverlay, peekAskSeed } from "@/lib/overlays";
import { cx } from "@/components/ui/controls";
import { isReducedMotion } from "@/lib/prefs";

type Turn = { q: string; a: AskAnswer };

export function AskMahin({ standalone = false }: { standalone?: boolean }) {
  // The panel mounts only while open, so a seeded question is answered on first render.
  const [turns, setTurns] = useState<Turn[]>(() => {
    const seed = standalone ? null : peekAskSeed();
    return seed?.trim() ? [{ q: seed, a: ask(seed) }] : [];
  });
  const [value, setValue] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  function send(q: string) {
    if (!q.trim()) return;
    setTurns((t) => [...t, { q, a: ask(q) }]);
    setValue("");
  }

  useEffect(() => {
    const el = endRef.current;
    if (turns.length) el?.scrollTo({ top: el.scrollHeight, behavior: isReducedMotion() ? "auto" : "smooth" });
  }, [turns]);

  return (
    <div className={cx("flex flex-col", standalone ? "min-h-[26rem] sm:max-h-[70dvh]" : "max-h-[min(76dvh,640px)]")}>
      <div className="flex items-start justify-between gap-4 border-b border-rule px-5 py-4">
        <div>
          {!standalone && <h2 className="text-lg font-medium">Ask Mahin AI</h2>}
          <p className="mt-0.5 max-w-[56ch] text-sm text-ink-3">
            A local knowledge assistant. It retrieves answers from this site&apos;s own content with keyword ranking (BM25). It does not use a language model, and nothing you type leaves your browser.
          </p>
        </div>
        {!standalone && (
          <div className="flex shrink-0 flex-col items-end gap-2">
            <button type="button" onClick={closeOverlay} className="min-h-9 rounded-full border border-rule px-3 text-sm text-ink-2 hover:text-ink">Close</button>
            <Link href="/ask" onClick={closeOverlay} className="link text-xs">Full page</Link>
          </div>
        )}
      </div>

      <div ref={endRef} className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5" aria-live="polite">
        {turns.length === 0 && (
          <div>
            <p className="text-ink-2">Try one of these:</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {SUGGESTED.map((s) => (
                <li key={s}>
                  <button type="button" onClick={() => send(s)} className="rounded-full border border-rule px-3.5 py-2 text-left text-sm text-ink-2 hover:border-signal hover:text-ink">
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {turns.map((t, i) => (
          <div key={i} className="space-y-3">
            <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-bg-3 px-4 py-2.5 text-ink">{t.q}</p>
            <div className={cx("max-w-[92%] space-y-3", !t.a.grounded && "text-ink-2")}>
              {t.a.text.split("\n\n").map((p, j) => (
                <p key={j} className="leading-relaxed text-ink-2">
                  {p}
                </p>
              ))}
              {t.a.sources.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-ink-3">Evidence:</span>
                  {t.a.sources.map((s) => (
                    <Link key={s.href + s.title} href={s.href} onClick={closeOverlay} className="rounded-full border border-rule px-2.5 py-1 text-ink-2 hover:border-signal hover:text-ink">
                      {s.title}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <form
        className="flex gap-2 border-t border-rule p-3"
        onSubmit={(e) => {
          e.preventDefault();
          send(value);
        }}
      >
        <label htmlFor="ask-input" className="sr-only">
          Your question
        </label>
        <input
          id="ask-input"
          data-autofocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Ask about skills, projects, experience…"
          className="min-h-11 min-w-0 flex-1 rounded-full border border-rule bg-bg-2 px-4 text-ink outline-none placeholder:text-ink-3 focus:border-signal"
          maxLength={300}
          autoComplete="off"
        />
        <button type="submit" className="min-h-11 rounded-full bg-signal px-5 font-medium text-signal-ink disabled:opacity-40" disabled={!value.trim()}>
          Ask
        </button>
      </form>
    </div>
  );
}
