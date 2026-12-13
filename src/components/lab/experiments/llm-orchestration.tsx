"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button, LogPanel, Slider, Stat, cx } from "@/components/ui/controls";
import { useReducedMotion } from "@/lib/prefs";
import {
  MODE_LABEL,
  OUTCOME_CODE,
  PROVIDER_LABEL,
  mulberry32,
  routeBurst,
  routeRequest,
  type Attempt,
  type ProviderId,
  type ProviderMode,
  type RouteConfig,
  type RouteResult,
} from "@/lib/lab/provider-router";

type Line = { text: string; tone?: "ok" | "warn" | "fail" | "signal" | "dim" };

const MODES = Object.keys(MODE_LABEL) as ProviderMode[];
const SHORT: Record<ProviderId, string> = { openai: "OAI", anthropic: "CLA", gemini: "GEM" };
const INITIAL_SEED = 7;

function attemptLine(reqNo: number, a: Attempt): Line {
  const wait = a.waitMs ? ` wait=${a.waitMs}ms` : "";
  return {
    text: `#${reqNo}.${a.n} ${PROVIDER_LABEL[a.provider].padEnd(16)} try ${a.providerTry} → ${OUTCOME_CODE[a.outcome]}${wait}  ${a.decision.toUpperCase()}: ${a.note}`,
    tone: a.decision === "served" ? "ok" : a.decision === "give_up" ? "fail" : a.decision === "retry" ? "warn" : "dim",
  };
}

function ProviderRow({
  id,
  index,
  count,
  mode,
  onMode,
  onMove,
}: {
  id: ProviderId;
  index: number;
  count: number;
  mode: ProviderMode;
  onMode: (m: ProviderMode) => void;
  onMove: (d: -1 | 1) => void;
}) {
  const selId = useId();
  return (
    <li className="flex flex-col gap-2 border-b border-rule py-3 last:border-0 sm:flex-row sm:items-center sm:gap-4">
      <span className="flex min-w-0 flex-1 items-center gap-3">
        <span className="font-mono text-sm text-ink-3 tabular-nums">{index + 1}</span>
        <span aria-hidden className={cx("size-2 shrink-0 rounded-full", mode === "healthy" ? "bg-ok" : mode === "down" || mode === "quota_exhausted" ? "bg-fail" : "bg-warn")} />
        <label htmlFor={selId} className="text-ink">
          {PROVIDER_LABEL[id]}
        </label>
      </span>
      <div className="flex items-center gap-2">
        <select
          id={selId}
          value={mode}
          onChange={(e) => onMode(e.target.value as ProviderMode)}
          className="min-h-10 min-w-0 flex-1 rounded-md border border-rule-strong bg-bg px-2 text-sm text-ink sm:w-52 sm:flex-none"
        >
          {MODES.map((m) => (
            <option key={m} value={m}>
              {MODE_LABEL[m]}
            </option>
          ))}
        </select>
        <Button className="min-h-10 px-3" disabled={index === 0} onClick={() => onMove(-1)} aria-label={`Move ${PROVIDER_LABEL[id]} up in fallback order`}>
          ↑
        </Button>
        <Button className="min-h-10 px-3" disabled={index === count - 1} onClick={() => onMove(1)} aria-label={`Move ${PROVIDER_LABEL[id]} down in fallback order`}>
          ↓
        </Button>
      </div>
    </li>
  );
}

export default function LlmOrchestration() {
  const reduced = useReducedMotion();
  const [order, setOrder] = useState<ProviderId[]>(["openai", "anthropic", "gemini"]);
  const [modes, setModes] = useState<Record<ProviderId, ProviderMode>>({ openai: "rate_limited", anthropic: "healthy", gemini: "healthy" });
  const [maxRetries, setMaxRetries] = useState(2);
  const [base, setBase] = useState(250);
  const [seed, setSeed] = useState(INITIAL_SEED);
  const rng = useRef<() => number>(mulberry32(INITIAL_SEED));
  const reqNo = useRef(0);
  const timers = useRef<number[]>([]);

  const [last, setLast] = useState<RouteResult | null>(null);
  const [shown, setShown] = useState(0);
  const [burst, setBurst] = useState<RouteResult[]>([]);
  const [log, setLog] = useState<Line[]>([]);
  const [served, setServed] = useState<Record<ProviderId, number>>({ openai: 0, anthropic: 0, gemini: 0 });
  const [failed, setFailed] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [waited, setWaited] = useState(0);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const cfg: RouteConfig = { order, modes, maxRetries, backoffBaseMs: base };
  const busy = last !== null && shown < last.attempts.length;

  function clearTimers() {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  }

  function tally(results: RouteResult[]) {
    setServed((s) => {
      const n = { ...s };
      results.forEach((r) => r.servedBy && (n[r.servedBy] += 1));
      return n;
    });
    setFailed((f) => f + results.filter((r) => !r.servedBy).length);
    setAttempts((a) => a + results.reduce((x, r) => x + r.attempts.length, 0));
    setWaited((w) => w + results.reduce((x, r) => x + r.totalWaitMs, 0));
  }

  function sendOne() {
    clearTimers();
    const r = routeRequest(cfg, rng.current);
    const no = ++reqNo.current;
    setLast(r);
    setBurst([]);
    tally([r]);
    const lines = r.attempts.map((a) => attemptLine(no, a));
    if (reduced) {
      setShown(r.attempts.length);
      setLog((l) => [...l, ...lines].slice(-200));
      return;
    }
    setShown(0);
    // Replay the timeline at 1/4 of simulated wall-clock time so backoff is visible.
    let t = 0;
    r.attempts.forEach((a, i) => {
      timers.current.push(
        window.setTimeout(() => {
          setShown(i + 1);
          setLog((l) => [...l, lines[i]].slice(-200));
        }, t),
      );
      t += 260 + Math.min(1500, a.waitMs / 4);
    });
  }

  function sendBurst() {
    clearTimers();
    const b = routeBurst(cfg, 20, rng.current);
    const start = reqNo.current;
    reqNo.current += 20;
    setLast(null);
    setShown(0);
    setBurst(b.results);
    tally(b.results);
    const lines: Line[] = [{ text: `burst of 20: ${b.attempts} attempts, ${b.failed} failed, ${b.totalWaitMs} ms simulated backoff`, tone: "signal" }];
    b.results.forEach((r, i) => {
      const final = r.attempts[r.attempts.length - 1];
      lines.push({
        text: `#${start + i + 1} ${r.servedBy ? `served by ${PROVIDER_LABEL[r.servedBy]}` : "FAILED"} after ${r.attempts.length} attempt(s)${r.servedBy ? "" : ` (${final.note})`}`,
        tone: r.servedBy ? (r.attempts.length > 1 ? "warn" : "ok") : "fail",
      });
    });
    setLog((l) => [...l, ...lines].slice(-200));
  }

  function reset() {
    clearTimers();
    rng.current = mulberry32(seed);
    reqNo.current = 0;
    setLast(null);
    setShown(0);
    setBurst([]);
    setLog([]);
    setServed({ openai: 0, anthropic: 0, gemini: 0 });
    setFailed(0);
    setAttempts(0);
    setWaited(0);
  }

  function move(i: number, d: -1 | 1) {
    setOrder((o) => {
      const n = [...o];
      const j = i + d;
      if (j < 0 || j >= n.length) return o;
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  }

  const total = served.openai + served.anthropic + served.gemini + failed;

  return (
    <div className="flex flex-col gap-6">
      <p className="text-ink-2">
        Break providers on purpose, then send requests and watch the router retry, back off and fall back. No real provider is called.
      </p>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <section aria-label="Providers in fallback order">
          <h3 className="text-sm text-ink-2">Providers, in fallback order (simulated)</h3>
          <ol className="mt-1">
            {order.map((p, i) => (
              <ProviderRow key={p} id={p} index={i} count={order.length} mode={modes[p]} onMode={(m) => setModes((s) => ({ ...s, [p]: m }))} onMove={(d) => move(i, d)} />
            ))}
          </ol>
          <p className="mt-2 text-xs text-ink-3">
            429 and 5xx are retryable with exponential backoff; quota exhaustion and an unreachable provider fall back immediately. Rate-limited fails ~70% of attempts, model error ~60% (seeded).
          </p>
        </section>
        <div className="flex flex-col gap-5">
          <Slider label="Max retries per provider" value={maxRetries} min={0} max={4} onChange={setMaxRetries} />
          <Slider label="Backoff base" value={base} min={100} max={2000} step={50} onChange={setBase} format={(v) => `${v} ms`} />
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="primary" onClick={sendOne} disabled={busy}>
              Send request
            </Button>
            <Button onClick={sendBurst} disabled={busy}>
              Send burst of 20
            </Button>
            <Button onClick={reset}>Reset</Button>
          </div>
          <div className="flex items-center gap-3 text-sm text-ink-2">
            <span>
              Seed <span className="font-mono text-ink">{seed}</span>
            </span>
            <Button
              className="min-h-8 px-3 text-sm"
              onClick={() => {
                const s = seed + 1;
                setSeed(s);
                rng.current = mulberry32(s);
              }}
            >
              Next seed
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6" aria-live="polite">
        <Stat label="OpenAI served" value={served.openai} />
        <Stat label="Claude served" value={served.anthropic} />
        <Stat label="Gemini served" value={served.gemini} />
        <Stat label="Failed" value={<span className={failed ? "text-fail" : undefined}>{failed}</span>} hint={total ? `${((failed / total) * 100).toFixed(0)}% of ${total}` : undefined} />
        <Stat label="Attempts" value={attempts} hint={total ? `${(attempts / total).toFixed(2)} per request` : undefined} />
        <Stat label="Backoff (sim.)" value={`${(waited / 1000).toFixed(1)} s`} />
      </div>

      {last && (
        <section aria-label="Attempt timeline">
          <h3 className="mb-2 text-sm text-ink-2">Attempt timeline, last request</h3>
          <ol className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-stretch">
            {last.attempts.map((a, i) => {
              const visible = i < shown;
              const current = busy && i === shown - 1;
              return (
                <li key={a.n} className="flex items-stretch gap-2">
                  <div
                    className={cx(
                      "min-w-36 rounded-md border px-3 py-2 text-sm transition-opacity",
                      !visible && "opacity-30",
                      current ? "border-signal" : a.decision === "served" ? "border-ok/60" : a.decision === "give_up" ? "border-fail/60" : "border-rule-strong",
                    )}
                  >
                    <div className="text-ink">{PROVIDER_LABEL[a.provider]}</div>
                    <div className={cx("font-mono text-xs", a.outcome === "ok" ? "text-ok" : "text-fail")}>
                      try {a.providerTry} · {visible ? OUTCOME_CODE[a.outcome] : "…"}
                    </div>
                    <div className="text-xs text-ink-3">{visible ? a.decision.replace("_", " ") : "pending"}</div>
                  </div>
                  {i < last.attempts.length - 1 && (
                    <span className="flex items-center font-mono text-xs text-ink-3" aria-hidden>
                      {a.waitMs ? `${a.waitMs}ms →` : "→"}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {burst.length > 0 && (
        <section aria-label="Burst results">
          <h3 className="mb-2 text-sm text-ink-2">Burst: where each of 20 requests landed</h3>
          <ol className="grid grid-cols-5 gap-1 sm:grid-cols-10">
            {burst.map((r, i) => (
              <li
                key={i}
                title={`${r.attempts.length} attempt(s)`}
                className={cx("rounded-sm border px-1 py-1.5 text-center font-mono text-xs", r.servedBy ? "border-rule-strong text-ink" : "border-fail/60 text-fail")}
              >
                {r.servedBy ? SHORT[r.servedBy] : "FAIL"}
                <span className="block text-ink-3">×{r.attempts.length}</span>
              </li>
            ))}
          </ol>
          <p className="mt-1 text-xs text-ink-3">OAI = OpenAI, CLA = Claude, GEM = Gemini; ×n = attempts used.</p>
        </section>
      )}

      <LogPanel title="Router log" lines={log} className="max-h-72" />
    </div>
  );
}
