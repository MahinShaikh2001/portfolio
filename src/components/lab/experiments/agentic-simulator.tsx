"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button, LogPanel, Panel, Segmented, cx } from "@/components/ui/controls";
import { useReducedMotion } from "@/lib/prefs";
import { STAGES, initialLedger, runPipeline, type Ledger, type PipelineRun, type Role } from "@/lib/lab/agent-runtime";

const PRESETS: { text: string; role: Role; expect: string }[] = [
  { text: "Mark invoice INV-1042 as paid", role: "accountant", expect: "succeeds" },
  { text: "Send reminder for overdue invoices", role: "accountant", expect: "succeeds" },
  { text: "Refund 9,000 on INV-1007", role: "accountant", expect: "unauthorized" },
  { text: "Delete customer Acme", role: "admin", expect: "invalid state" },
  { text: "Mark invoice INV-1007 as paid", role: "admin", expect: "invalid state" },
  { text: "Refund INV-1031", role: "admin", expect: "missing argument" },
  { text: "Wire 5,000 to vendor account", role: "admin", expect: "unknown tool" },
  { text: "Show overdue invoices", role: "viewer", expect: "succeeds (read-only)" },
];

const STEP_MS = 420;

export default function AgenticSimulator() {
  const reduced = useReducedMotion();
  const inputId = useId();
  const [role, setRole] = useState<Role>("accountant");
  const [text, setText] = useState(PRESETS[0].text);
  const [ledger, setLedger] = useState<Ledger>(initialLedger);
  const [run, setRun] = useState<(PipelineRun & { request: string; role: Role }) | null>(null);
  const [revealed, setRevealed] = useState(0);
  const [changed, setChanged] = useState<string[]>([]);
  const timers = useRef<number[]>([]);
  const stagesRef = useRef<HTMLElement>(null);
  /** Latest logical ledger (may be ahead of the displayed one while a run animates). */
  const truth = useRef<Ledger | null>(null);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const animating = run !== null && revealed < STAGES.length;

  function start(request: string, asRole: Role) {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    const before = truth.current ?? ledger;
    const result = runPipeline(request, asRole, before);
    truth.current = result.ledger;
    const commit = () => {
      setLedger(result.ledger);
      setChanged(result.ok && result.ledger !== before ? diffIds(before, result.ledger) : []);
    };
    if (before !== ledger) setLedger(before);
    setRun({ ...result, request, role: asRole });
    // Bring the stage strip on screen so the run is visible where it happens.
    const strip = stagesRef.current;
    if (strip) {
      const r = strip.getBoundingClientRect();
      if (r.top < 80 || r.bottom > window.innerHeight) strip.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
    }
    setChanged([]);
    if (reduced) {
      setRevealed(STAGES.length);
      commit();
      return;
    }
    setRevealed(1);
    for (let i = 2; i <= STAGES.length; i++) {
      timers.current.push(window.setTimeout(() => setRevealed(i), STEP_MS * (i - 1)));
    }
    timers.current.push(window.setTimeout(commit, STEP_MS * (STAGES.length - 1)));
  }

  const visible = run ? run.stages.slice(0, revealed) : [];
  const done = run !== null && revealed >= STAGES.length;

  const logLines: { text: string; tone?: "ok" | "warn" | "fail" | "signal" | "dim" }[] = [];
  if (run) {
    logLines.push({ text: `> ${run.request.trim() || "(empty)"}   role=${run.role}`, tone: "dim" });
    for (const s of visible) {
      logLines.push({ text: `[${s.status.toUpperCase().padEnd(4)}] ${s.id.padEnd(9)} ${s.detail}`, tone: s.status === "pass" ? "ok" : s.status === "fail" ? "fail" : "dim" });
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="text-ink-2">
        Pick a scenario or type a request, choose who is asking, and watch each stage decide whether the action may run.
      </p>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            start(text, role);
          }}
        >
          <label htmlFor={inputId} className="text-sm text-ink-2">
            Request to the agent
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id={inputId}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="min-h-10 w-full min-w-0 rounded-md border border-rule-strong bg-bg px-3 text-ink placeholder:text-ink-3"
              placeholder="e.g. Mark invoice INV-1063 as paid"
              autoComplete="off"
            />
            <Button type="submit" variant="primary" className="shrink-0">
              Run pipeline
            </Button>
          </div>
        </form>
        <Segmented
          label="Acting as"
          value={role}
          onChange={setRole}
          options={[
            { value: "viewer", label: "Viewer" },
            { value: "accountant", label: "Accountant" },
            { value: "admin", label: "Admin" },
          ]}
        />
      </div>

      <div>
        <h3 className="mb-2 text-sm text-ink-2">Scenarios (sets the role shown)</h3>
        <ul className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <li key={p.text}>
              <button
                type="button"
                aria-pressed={run?.request === p.text && run.role === p.role}
                onClick={() => {
                  setText(p.text);
                  setRole(p.role);
                  start(p.text, p.role);
                }}
                className={cx(
                  "rounded-md border px-3 py-1.5 text-left text-sm text-ink transition-colors",
                  run?.request === p.text && run.role === p.role ? "border-signal bg-signal-dim" : "border-rule hover:border-signal",
                )}
              >
                {p.text}
                <span className="block text-xs text-ink-3">
                  as {p.role} · {p.expect}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <section ref={stagesRef} aria-label="Pipeline stages" className="scroll-mt-24">
        <ol className="grid grid-cols-1 gap-px overflow-hidden rounded-md border border-rule bg-rule sm:grid-cols-3 xl:grid-cols-9">
          {STAGES.map((s, i) => {
            const r = run && i < revealed ? run.stages[i] : null;
            const active = animating && i === revealed - 1;
            return (
              <li
                key={s.id}
                className={cx(
                  "flex min-h-24 flex-col gap-1 bg-bg p-3 transition-colors",
                  active && "bg-signal-dim",
                  r?.status === "fail" && "bg-fail/10",
                )}
              >
                <span className="flex items-center gap-2 text-sm">
                  <span
                    aria-hidden
                    className={cx(
                      "inline-block size-2 shrink-0 rounded-full",
                      !r && "bg-rule-strong",
                      r?.status === "pass" && (active ? "bg-signal" : "bg-ok"),
                      r?.status === "fail" && "bg-fail",
                      r?.status === "skip" && "bg-ink-3",
                    )}
                  />
                  <span className="text-ink-3 tabular-nums">{i + 1}</span>
                  <span className={cx(r ? "text-ink" : "text-ink-3")}>{s.label}</span>
                </span>
                <span className="sr-only">{r ? r.status : "pending"}</span>
                <span className={cx("break-words text-xs", r?.status === "fail" ? "text-fail" : "text-ink-2")}>{r ? r.detail : "—"}</span>
              </li>
            );
          })}
        </ol>
        <p aria-live="polite" className={cx("mt-3 min-h-6 text-sm", !done ? "text-ink-3" : run?.ok ? "text-ok" : "text-fail")}>
          {!run ? "No request yet." : !done ? "Running…" : `${run.ok ? "Executed" : "Blocked"} — ${run.output}`}
        </p>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-4">
          <section aria-label="Proposed tool call" className="rounded-md border border-rule bg-bg">
            <h3 className="border-b border-rule px-3 py-2 text-sm text-ink-2">Proposed tool call (JSON)</h3>
            <pre tabIndex={0} className="max-h-56 overflow-auto px-3 py-2 font-mono text-[0.8rem] leading-relaxed text-ink-2">
              {run?.toolCall && revealed >= 5 ? JSON.stringify(run.toolCall, null, 2) : run && done ? "// no tool call: intent not recognised" : "// waiting"}
            </pre>
          </section>
          <LogPanel title="Stage trace" lines={logLines} className="max-h-72" />
        </div>

        <Panel label="Invoice ledger" className="min-w-0">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-sm text-ink-2">In-memory ledger (synthetic)</h3>
            <Button
              onClick={() => {
                timers.current.forEach((t) => window.clearTimeout(t));
                truth.current = null;
                setLedger(initialLedger());
                setRun(null);
                setRevealed(0);
                setChanged([]);
              }}
              className="min-h-8 px-3 text-sm"
            >
              Reset
            </Button>
          </div>
          <div className="overflow-x-auto" tabIndex={0}>
            <table className="w-full min-w-[26rem] text-left text-sm">
              <thead className="text-ink-3">
                <tr>
                  <th className="py-1.5 pr-3 font-normal">Invoice</th>
                  <th className="py-1.5 pr-3 font-normal">Customer</th>
                  <th className="py-1.5 pr-3 text-right font-normal">Amount</th>
                  <th className="py-1.5 pr-3 font-normal">Status</th>
                  <th className="py-1.5 text-right font-normal">Reminders</th>
                </tr>
              </thead>
              <tbody>
                {ledger.invoices.map((inv) => (
                  <tr key={inv.id} className={cx("border-t border-rule", changed.includes(inv.id) && "bg-signal-dim")}>
                    <td className="py-1.5 pr-3 font-mono text-ink">{inv.id}</td>
                    <td className="py-1.5 pr-3 text-ink-2">{inv.customer}</td>
                    <td className="py-1.5 pr-3 text-right tabular-nums text-ink-2">
                      {inv.amount.toLocaleString("en-GB")}
                      {inv.refunded > 0 && <span className="block text-xs text-warn">−{inv.refunded.toLocaleString("en-GB")}</span>}
                    </td>
                    <td className={cx("py-1.5 pr-3", inv.status === "paid" && "text-ok", inv.status === "overdue" && "text-warn", inv.status === "refunded" && "text-ink-3", inv.status === "open" && "text-ink")}>
                      {inv.status}
                    </td>
                    <td className="py-1.5 text-right tabular-nums text-ink-2">{inv.remindersSent}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3 className="mt-4 mb-1 text-sm text-ink-2">Customers</h3>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {ledger.customers.map((c) => (
              <li key={c.id} className={cx(c.active ? "text-ink-2" : "text-ink-3 line-through", changed.includes(c.id) && "text-signal")}>
                {c.name}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-ink-3">
            Policy: viewers can only read; accountants can pay, remind and refund up to 5,000; only admins can refund more or delete customers.
          </p>
        </Panel>
      </div>
    </div>
  );
}

function diffIds(a: Ledger, b: Ledger): string[] {
  const out: string[] = [];
  b.invoices.forEach((inv, i) => {
    if (JSON.stringify(inv) !== JSON.stringify(a.invoices[i])) out.push(inv.id);
  });
  b.customers.forEach((c, i) => {
    if (JSON.stringify(c) !== JSON.stringify(a.customers[i])) out.push(c.id);
  });
  return out;
}
