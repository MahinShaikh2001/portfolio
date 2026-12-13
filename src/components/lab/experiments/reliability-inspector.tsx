"use client";

import { useEffect, useRef, useState } from "react";
import { Button, LogPanel, Panel, Slider, cx } from "@/components/ui/controls";
import { useReducedMotion } from "@/lib/prefs";
import { GUARDS, initialRuntime, processEvent, type ProcessResult, type RuntimeEvent, type RuntimeState } from "@/lib/lab/reliability";

type Line = { text: string; tone?: "ok" | "warn" | "fail" | "signal" | "dim" };
type Kind = "webhook" | "replay" | "malformed" | "unauthorized" | "flaky" | "idempotent";

const BUTTONS: { kind: Kind; label: string; hint: string }[] = [
  { kind: "webhook", label: "Send webhook", hint: "new payment.succeeded delivery" },
  { kind: "replay", label: "Replay same webhook", hint: "same delivery id again" },
  { kind: "malformed", label: "Malformed tool call", hint: "wrong types from the agent" },
  { kind: "unauthorized", label: "Unauthorized action", hint: "assistant tries a refund" },
  { kind: "flaky", label: "Flaky dependency", hint: "calendar fails twice" },
  { kind: "idempotent", label: "Same action, same idempotency key", hint: "charge deposit again" },
];

const WEBHOOK_JOBS = ["J-201", "J-202", "J-203"];
const STEP_MS = 300;

export default function ReliabilityInspector() {
  const reduced = useReducedMotion();
  const [rt, setRt] = useState<RuntimeState>(initialRuntime);
  const [maxRetries, setMaxRetries] = useState(3);
  const [last, setLast] = useState<{ ev: RuntimeEvent; res: ProcessResult } | null>(null);
  const [shown, setShown] = useState(0);
  const [log, setLog] = useState<Line[]>([]);
  const [lastWebhook, setLastWebhook] = useState<RuntimeEvent | null>(null);
  const counters = useRef({ webhook: 1000, req: 0 });
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  function makeEvent(kind: Kind): RuntimeEvent | null {
    const c = counters.current;
    const nextReq = () => `req_${String(++c.req).padStart(3, "0")}`;
    switch (kind) {
      case "webhook": {
        const job = WEBHOOK_JOBS[(c.webhook - 1000) % WEBHOOK_JOBS.length];
        c.webhook += 1;
        return { eventId: `evt_${c.webhook}`, source: "webhook", actor: { id: "payments-provider", role: "system" }, action: "payment.succeeded", args: { job_id: job, amount: 80 } };
      }
      case "replay":
        return lastWebhook;
      case "malformed":
        return { eventId: nextReq(), source: "agent", actor: { id: "assistant", role: "assistant" }, action: "schedule_job", args: { job_id: 42, slot: "tomorrow-ish" } };
      case "unauthorized":
        return { eventId: nextReq(), source: "agent", actor: { id: "assistant", role: "assistant" }, action: "refund_payment", args: { job_id: "J-203", amount: 80 } };
      case "flaky":
        return { eventId: nextReq(), source: "agent", actor: { id: "assistant", role: "assistant" }, action: "schedule_job", args: { job_id: "J-201", slot: "Tue 10:00" }, dependencyFailures: 2 };
      case "idempotent":
        return { eventId: nextReq(), source: "agent", actor: { id: "assistant", role: "assistant" }, action: "charge_deposit", args: { job_id: "J-202", amount: 80 }, idempotencyKey: "idem-J-202-deposit" };
    }
  }

  function fire(kind: Kind) {
    const ev = makeEvent(kind);
    if (!ev) return;
    if (kind === "webhook") setLastWebhook(ev);
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    const res = processEvent(rt, ev, { maxRetries, backoffBaseMs: 200 });
    setRt(res.state);
    setLast({ ev, res });
    const lines: Line[] = [{ text: `→ ${ev.eventId} ${ev.source}:${ev.action} by ${ev.actor.id}${ev.idempotencyKey ? ` key=${ev.idempotencyKey}` : ""}`, tone: "signal" }];
    res.attempts.forEach((a) => lines.push({ text: `   attempt ${a.n}: ${a.ok ? "ok" : "dependency error"}${a.waitMs ? `, backoff ${a.waitMs} ms` : ""}`, tone: a.ok ? "dim" : "warn" }));
    lines.push({
      text: `   ${res.outcome.toUpperCase()}: ${res.message}`,
      tone: res.outcome === "executed" ? "ok" : res.outcome === "failed" || res.outcome === "rejected" ? "fail" : "warn",
    });
    setLog((l) => [...l, ...lines].slice(-150));
    if (reduced) {
      setShown(GUARDS.length);
      return;
    }
    setShown(1);
    for (let i = 2; i <= GUARDS.length; i++) timers.current.push(window.setTimeout(() => setShown(i), STEP_MS * (i - 1)));
  }

  function reset() {
    timers.current.forEach((t) => window.clearTimeout(t));
    counters.current = { webhook: 1000, req: 0 };
    setRt(initialRuntime());
    setLast(null);
    setShown(0);
    setLog([]);
    setLastWebhook(null);
  }

  const animating = last !== null && shown < GUARDS.length;

  return (
    <div className="flex flex-col gap-6">
      <p className="text-ink-2">Fire events at the runtime and watch which guard lets each one through or stops it.</p>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_16rem] lg:items-end">
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {BUTTONS.map((b) => (
            <li key={b.kind}>
              <button
                type="button"
                onClick={() => fire(b.kind)}
                disabled={b.kind === "replay" && !lastWebhook}
                className="flex w-full flex-col rounded-md border border-rule px-3 py-2 text-left text-sm hover:border-signal disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-rule"
              >
                <span className="text-ink">{b.label}</span>
                <span className="text-xs text-ink-3">{b.kind === "replay" && !lastWebhook ? "send a webhook first" : b.hint}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-3">
          <Slider label="Max retries" value={maxRetries} min={0} max={4} onChange={setMaxRetries} />
          <Button onClick={reset}>Reset runtime</Button>
        </div>
      </div>

      <section aria-label="Guards for the last event">
        <h3 className="mb-2 text-sm text-ink-2">
          Guards{last ? `, event ${last.ev.eventId} (${last.ev.action})` : ""}
        </h3>
        <ol className="grid grid-cols-1 gap-px overflow-hidden rounded-md border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {GUARDS.map((g, i) => {
            const r = last && i < shown ? last.res.guards[i] : null;
            const active = animating && i === shown - 1;
            return (
              <li key={g.id} className={cx("flex min-h-24 flex-col gap-1 bg-bg p-3", active && "bg-signal-dim", r?.status === "block" && "bg-fail/10")}>
                <span className="flex items-center gap-2 text-sm">
                  <span
                    aria-hidden
                    className={cx(
                      "size-2 shrink-0 rounded-full",
                      !r && "bg-rule-strong",
                      r?.status === "pass" && (active ? "bg-signal" : "bg-ok"),
                      r?.status === "block" && "bg-fail",
                      r?.status === "skip" && "bg-ink-3",
                    )}
                  />
                  <span className={r ? "text-ink" : "text-ink-3"}>{g.label}</span>
                </span>
                <span className={cx("text-xs font-medium uppercase tracking-wide", r?.status === "pass" && "text-ok", r?.status === "block" && "text-fail", (!r || r.status === "skip") && "text-ink-3")}>
                  {r ? r.status : "idle"}
                </span>
                <span className="break-words text-xs text-ink-2">{r ? r.detail : "—"}</span>
              </li>
            );
          })}
        </ol>
        <p aria-live="polite" className={cx("mt-3 min-h-6 text-sm", !last || animating ? "text-ink-3" : last.res.outcome === "executed" ? "text-ok" : last.res.outcome === "replayed" || last.res.outcome === "dropped" ? "text-warn" : "text-fail")}>
          {!last ? "No events yet." : animating ? "Checking guards…" : `${last.res.outcome}: ${last.res.message}`}
        </p>
        {last && last.res.attempts.length > 0 && (
          <ol className="mt-2 flex flex-wrap items-center gap-2 text-xs" aria-label="Dependency attempts">
            {last.res.attempts.map((a) => (
              <li key={a.n} className="flex items-center gap-2">
                <span className={cx("rounded-sm border px-2 py-1 font-mono", a.ok ? "border-ok/60 text-ok" : "border-fail/60 text-fail")}>
                  try {a.n} {a.ok ? "ok" : "err"}
                </span>
                {a.waitMs > 0 && <span className="font-mono text-ink-3">wait {a.waitMs} ms →</span>}
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-4">
          <section aria-label="Last event payload" className="rounded-md border border-rule bg-bg">
            <h3 className="border-b border-rule px-3 py-2 text-sm text-ink-2">Last event payload</h3>
            <pre tabIndex={0} className="max-h-56 overflow-auto px-3 py-2 font-mono text-[0.78rem] leading-relaxed text-ink-2">{last ? JSON.stringify(last.ev, null, 2) : "// waiting"}</pre>
          </section>
          <LogPanel title="Event log" lines={log} className="max-h-72" />
        </div>
        <Panel label="Runtime state" className="min-w-0">
          <h3 className="text-sm text-ink-2">Jobs table</h3>
          <div className="mt-2 overflow-x-auto" tabIndex={0}>
            <table className="w-full min-w-[24rem] text-left text-sm">
              <thead className="text-ink-3">
                <tr>
                  <th className="py-1.5 pr-3 font-normal">Job</th>
                  <th className="py-1.5 pr-3 font-normal">Customer</th>
                  <th className="py-1.5 pr-3 font-normal">Status</th>
                  <th className="py-1.5 pr-3 font-normal">Slot</th>
                  <th className="py-1.5 pr-3 font-normal">Deposit</th>
                  <th className="py-1.5 text-right font-normal">Charges</th>
                </tr>
              </thead>
              <tbody>
                {rt.jobs.map((j) => (
                  <tr key={j.id} className="border-t border-rule">
                    <td className="py-1.5 pr-3 font-mono text-ink">{j.id}</td>
                    <td className="py-1.5 pr-3 text-ink-2">{j.customer}</td>
                    <td className="py-1.5 pr-3 text-ink">{j.status}</td>
                    <td className="py-1.5 pr-3 text-ink-2">{j.slot ?? "—"}</td>
                    <td className={cx("py-1.5 pr-3", j.depositPaid ? "text-ok" : "text-ink-3")}>{j.depositPaid ? "paid" : "unpaid"}</td>
                    <td className={cx("py-1.5 text-right tabular-nums", j.charges > 1 ? "text-fail" : "text-ink-2")}>{j.charges}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3 className="mt-4 text-sm text-ink-2">Dedup store ({rt.seenEventIds.length})</h3>
          <p className="mt-1 break-words font-mono text-xs text-ink-2">{rt.seenEventIds.length ? rt.seenEventIds.join("  ") : "empty"}</p>
          <h3 className="mt-4 text-sm text-ink-2">Idempotency ledger ({rt.idempotency.length})</h3>
          <ul className="mt-1 font-mono text-xs text-ink-2">
            {rt.idempotency.length === 0 && <li>empty</li>}
            {rt.idempotency.map((e) => (
              <li key={e.key} className="break-words">
                {e.key} → {e.result}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-ink-3">A charge count above 1 would mean a double charge. The guards exist to keep it at most 1.</p>
        </Panel>
      </div>
    </div>
  );
}
