"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ask, SUGGESTED, type AskMessage, type ChatAnswer } from "@/lib/ask";
import { closeOverlay, peekAskSeed } from "@/lib/overlays";
import { cx } from "@/components/ui/controls";
import { isReducedMotion } from "@/lib/prefs";

type Turn = { q: string; a: ChatAnswer | null };

const starters = [
  { title: "Agentic AI", question: "What has Mahin built with agentic AI?" },
  { title: "Technical deep dive", question: "How does Mahin's floor-plan wall-detection project work?" },
  { title: "Project portfolio", question: "Give me an overview of his most important projects." },
  { title: "Hiring & experience", question: "What is Mahin's experience, technical skill set and availability?" },
];

function AIAvatar() {
  return <span className="ask-avatar" aria-hidden="true"><span>AI</span></span>;
}

export function AskMahin({ standalone = false }: { standalone?: boolean }) {
  const [turns, setTurns] = useState<Turn[]>(() => {
    const seed = standalone ? null : peekAskSeed();
    return seed?.trim() ? [{ q: seed.trim().slice(0, 1200), a: null }] : [];
  });
  const [value, setValue] = useState("");
  const [copied, setCopied] = useState<number | null>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const pending = turns.at(-1)?.a === null;

  function send(question: string) {
    const q = question.trim().slice(0, 1200);
    if (!q || pending) return;
    setTurns(previous => [...previous, { q, a: null }]);
    setValue("");
    input.current?.focus();
  }

  useEffect(() => {
    const turn = turns.at(-1);
    if (!turn || turn.a) return;
    const controller = new AbortController();
    const messages: AskMessage[] = turns.slice(-6).flatMap(t => [
      { role: "user" as const, content: t.q },
      ...(t.a ? [{ role: "assistant" as const, content: t.a.text.slice(0, 6000) }] : []),
    ]);
    async function complete() {
      let answer: ChatAnswer;
      try {
        const response = await fetch("/api/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages }),
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Assistant request failed");
        answer = await response.json() as ChatAnswer;
      } catch {
        if (controller.signal.aborted) return;
        answer = { ...ask(turn!.q), mode: "local", followUps: SUGGESTED.slice(0, 3), notice: "Connection unavailable. Showing a portfolio knowledge-base answer." };
      }
      if (!controller.signal.aborted) {
        setTurns(current => current.at(-1) === turn ? [...current.slice(0, -1), { q: turn!.q, a: answer }] : current);
      }
    }
    void complete();
    return () => controller.abort();
  }, [turns]);

  useEffect(() => {
    const el = scroll.current;
    if (!turns.length || !el) return;
    const lastTurn = el.querySelectorAll(".ask-turn").item(turns.length - 1);
    const top = pending || !lastTurn ? el.scrollHeight
      : el.scrollTop + lastTurn.getBoundingClientRect().top - el.getBoundingClientRect().top - 12;
    el.scrollTo({ top, behavior: isReducedMotion() ? "auto" : "smooth" });
  }, [turns, pending]);

  function clear() {
    setTurns([]);
    setValue("");
    setCopied(null);
    input.current?.focus();
  }

  function stop(event: React.MouseEvent<HTMLButtonElement>) {
    // React switches this control back to submit before the browser handles the click.
    event.preventDefault();
    setValue(turns.at(-1)?.q ?? "");
    setTurns(current => current.slice(0, -1));
    input.current?.focus();
  }

  async function copyAnswer(index: number, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(index);
    } catch {
      setCopied(null);
    }
  }

  const followUps = turns.at(-1)?.a?.followUps ?? [];

  return (
    <div className={cx("ask-shell", standalone ? "ask-standalone" : "ask-modal")}>
      <header className="ask-header">
        <AIAvatar />
        <div className="min-w-0 flex-1">
          <h2 className="ask-title">Ask Mahin AI</h2>
          <p className="ask-subtitle">Portfolio assistant <span aria-hidden="true">·</span> Grounded in project evidence</p>
        </div>
        <div className="ask-header-actions">
          <button type="button" onClick={clear} disabled={!turns.length} className="ask-quiet">New chat</button>
          {!standalone && <button type="button" onClick={closeOverlay} className="ask-quiet">Close</button>}
        </div>
      </header>

      <div ref={scroll} className="ask-conversation" role="log" aria-label="Conversation" aria-live="polite">
        {turns.length === 0 && (
          <div className="ask-welcome">
            <div className="ask-welcome-mark"><AIAvatar /></div>
            <h3>What would you like to know?</h3>
            <p>Explore Mahin&apos;s AI engineering work, technical decisions, skills or career. Ask a follow-up to go deeper.</p>
            <div className="ask-starters">
              {starters.map(({ title, question }) => (
                <button key={title} type="button" onClick={() => send(question)} className="ask-starter">
                  <strong>{title} <span aria-hidden="true">↗</span></strong>
                  <span>{question}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {turns.map((turn, index) => (
          <div key={index} className="ask-turn">
            <div className="ask-user-row">
              <p className="ask-user-message">{turn.q}</p>
              <span className="ask-user-avatar" aria-hidden="true">You</span>
            </div>
            <div className="ask-response-row">
              <AIAvatar />
              <div className="ask-response">
                <div className="ask-response-heading"><strong>Ask Mahin</strong>{turn.a && <span className="ask-mode">{turn.a.mode === "ai" ? "AI answer" : "Portfolio answer"}</span>}</div>
                {!turn.a ? (
                  <p className="ask-thinking" role="status"><span aria-hidden="true"><i /><i /><i /></span> Finding relevant project information…</p>
                ) : (
                  <>
                    <div className="ask-answer">{turn.a.text}</div>
                    {turn.a.notice && <p className="ask-notice">{turn.a.notice}</p>}
                    {turn.a.sources.length > 0 && (
                      <div className="ask-references">
                        <p>Sources</p>
                        <div className="ask-source-list">
                          {turn.a.sources.map(s => <Link key={s.href + s.title} href={s.href} onClick={standalone ? undefined : closeOverlay} className="ask-source">{s.title} <span aria-hidden="true">↗</span></Link>)}
                        </div>
                      </div>
                    )}
                    <button type="button" className="ask-copy" onClick={() => void copyAnswer(index, turn.a!.text)}>{copied === index ? "Copied" : "Copy answer"}</button>
                  </>
                )}
              </div>
            </div>
          </div>
        ))}
        {!pending && followUps.length > 0 && (
          <div className="ask-followups">
            <p>Continue exploring</p>
            {followUps.map((q, index) => <button key={q + index} type="button" onClick={() => send(q)}>{q} <span aria-hidden="true">↗</span></button>)}
          </div>
        )}
      </div>

      <div className="ask-composer">
        <form className="ask-form" onSubmit={event => { event.preventDefault(); send(value); }}>
          <label htmlFor="ask-input" className="sr-only">Your question</label>
          <input ref={input} id="ask-input" data-autofocus value={value} onChange={event => setValue(event.target.value)}
            placeholder="Ask a question or follow up…" maxLength={1200} autoComplete="off" />
          {pending
            ? <button type="button" onClick={stop} className="ask-send ask-stop">Stop</button>
            : <button type="submit" className="ask-send" disabled={!value.trim()}>Ask <span aria-hidden="true">↑</span></button>}
        </form>
        <div className="ask-disclosure">
          <span>AI answers use Groq and public portfolio content. <Link href="/privacy" onClick={standalone ? undefined : closeOverlay}>Privacy</Link></span>
          {!standalone && <Link href="/ask" onClick={closeOverlay}>Full page <span aria-hidden>↗</span></Link>}
        </div>
      </div>
    </div>
  );
}
