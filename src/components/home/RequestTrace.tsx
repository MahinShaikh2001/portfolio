"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { initialLedger, runPipeline, type PipelineRun } from "@/lib/lab/agent-runtime";
import { useReducedMotion } from "@/lib/prefs";
import { TraceSignal } from "./TraceSignal";

const scenarios = [
  { label: "Record payment", input: "Mark invoice INV-1042 as paid", role: "accountant" },
  { label: "Block refund", input: "Refund 9,000 on INV-1007", role: "accountant" },
  { label: "Read invoices", input: "Show overdue invoices", role: "viewer" },
] as const;

const checkpoints = [
  { id: "intent", label: "Intent" },
  { id: "validate", label: "Schema" },
  { id: "authorize", label: "Permission" },
  { id: "execute", label: "Execution" },
] as const;

const statusLabel = { pass: "Passed", fail: "Blocked", skip: "Skipped", wait: "Pending" };
const first = scenarios[0];
const example = runPipeline(first.input, first.role, initialLedger());

export function RequestTrace() {
  const id = useId();
  const reduced = useReducedMotion();
  const [selected, setSelected] = useState(0);
  const [result, setResult] = useState<PipelineRun | null>(example);
  const [visible, setVisible] = useState<number>(checkpoints.length);
  const timers = useRef<number[]>([]);
  const scenario = scenarios[selected];
  const revealed = reduced && result ? checkpoints.length : visible;
  const done = result !== null && revealed === checkpoints.length;
  const failureIndex = checkpoints.findIndex((check) => result?.stages.some((stage) => stage.id === check.id && stage.status === "fail"));
  const activeIndex = failureIndex >= 0 && failureIndex < revealed ? failureIndex : revealed - 1;
  const active = result?.stages.find((stage) => stage.id === checkpoints[activeIndex]?.id);
  const blocked = active?.status === "fail";

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  function select(value: number) {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
    setSelected(value);
    setResult(null);
    setVisible(0);
  }

  function run() {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    setResult(runPipeline(scenario.input, scenario.role, initialLedger()));
    setVisible(reduced ? checkpoints.length : 1);
    timers.current = reduced ? [] : checkpoints.slice(1).map((_, index) =>
      window.setTimeout(() => setVisible(index + 2), (index + 1) * 350),
    );
  }

  return (
    <section aria-labelledby={`${id}-title`} className="trace-panel">
      <div className="trace-header">
        <div>
          <h2 id={`${id}-title`}>Agent request trace</h2>
          <p>Browser simulation · synthetic invoices</p>
        </div>
        <span className="trace-socket" aria-hidden><i /><i /><i /></span>
      </div>

      <div className="trace-visual" aria-hidden>
        <TraceSignal animate={!reduced} stage={activeIndex + 1} blocked={blocked} />
        <div className="trace-axes"><span>01 Input</span><span>04 Execution</span></div>
      </div>

      <div className="trace-controls">
        <div className="trace-scenarios" role="group" aria-label="Sample request">
          {scenarios.map(({ label }, index) => (
            <button key={label} type="button" aria-pressed={selected === index} onClick={() => select(index)}>
              {label}
            </button>
          ))}
        </div>

        <div className="trace-request">
          <p><code>{scenario.input}</code><span>Role · {scenario.role}</span></p>
          <button type="button" className="trace-run" onClick={run}>
            <span aria-hidden>▸</span> Run trace
          </button>
        </div>
      </div>

      <ol className="trace-checkpoints" aria-label="Pipeline checkpoints">
        {checkpoints.map((check, index) => {
          const stage = index < revealed ? result?.stages.find((item) => item.id === check.id) : undefined;
          const status = stage?.status ?? "wait";
          return (
            <li key={check.id} data-status={status} data-active={stage && index === activeIndex ? "" : undefined}>
              <span className="trace-check-label">{check.label}</span>
              <span className="trace-check-status">{statusLabel[status]}</span>
            </li>
          );
        })}
      </ol>

      <div className="trace-footer">
        <p className="trace-result">
          {done ? result.output : result ? active?.detail : "Ready to run the selected request."}
        </p>
        <span className="sr-only" role="status">{done ? result.output : ""}</span>
        <Link href="/lab/agentic-simulator" className="trace-more">Open simulator <span aria-hidden>↗</span></Link>
      </div>
    </section>
  );
}
