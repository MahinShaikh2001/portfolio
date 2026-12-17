"use client";

import { useEffect, useState } from "react";
import { Button, LogPanel } from "@/components/ui/controls";
import { useReducedMotion } from "@/lib/prefs";
import { applyJobAction, initialJob, jobActions, jobStates, repairCandidates, repairSamples, type JobAction, type RepairSample } from "@/lib/lab/repair-workflow";

const actionIndex = Object.fromEntries(jobActions.map(({ id }, index) => [id, index])) as Record<JobAction, number>;

export default function RepairWorkflow() {
  const [job, setJob] = useState(initialJob);
  const [sample, setSample] = useState<RepairSample>("plumbing");
  const [scope, setScope] = useState(repairSamples.plumbing.description);
  const [selection, setSelection] = useState(0);
  const [walkthrough, setWalkthrough] = useState<"idle" | "playing" | "paused">("idle");
  const reduced = useReducedMotion();
  const next = jobActions[job.step];
  const playing = walkthrough === "playing" && Boolean(next) && !reduced;
  const candidates = repairCandidates(sample);
  const chosen = candidates[selection];
  const posted = job.step > actionIndex.request;
  const matched = job.step > actionIndex.match;
  const quoted = job.step > actionIndex.quote;
  const selected = job.step > actionIndex.select;
  const proposed = job.step > actionIndex.propose;
  const invoiced = job.step > actionIndex.invoice;

  useEffect(() => {
    if (!playing || !next) return;
    const timer = window.setTimeout(() => setJob((current) => applyJobAction(current, next.id)), 1100);
    return () => window.clearTimeout(timer);
  }, [playing, next]);

  function chooseSample(nextSample: RepairSample) {
    setSample(nextSample);
    setScope(repairSamples[nextSample].description);
  }

  function reset() {
    setWalkthrough("idle");
    setSelection(0);
    setJob(initialJob);
  }

  function act(action: JobAction) {
    setWalkthrough("idle");
    setJob((current) => applyJobAction(current, action));
  }

  return (
    <div className="repair-demo grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <p className="max-w-[65ch] text-ink-2">Post a sample job, see which providers qualify, compare quotes and book a visit. Follow the state and action history as the homeowner and provider hand off the job.</p>
        <div className="flex flex-wrap gap-2">
          {!reduced && playing && <Button onClick={() => setWalkthrough("paused")}>Pause walkthrough</Button>}
          {!reduced && walkthrough === "paused" && <Button onClick={() => setWalkthrough("playing")}>Resume walkthrough</Button>}
          {!reduced && !playing && walkthrough !== "paused" && (
            <Button onClick={() => { reset(); chooseSample(sample); setWalkthrough("playing"); }}>
              {next ? "Play walkthrough" : "Start walkthrough again"}
            </Button>
          )}
          <Button onClick={reset}>Reset repair job</Button>
        </div>
      </div>
      <div className="repair-progress" aria-hidden><span style={{ width: `${job.step / jobActions.length * 100}%` }} /></div>
      <ol aria-label="Repair job stages" className="grid grid-cols-3 gap-px overflow-hidden rounded-md border border-rule bg-rule xl:grid-cols-9">
        {jobStates.map((state, step) => (
          <li key={state} aria-current={step === job.step ? "step" : undefined} className={step === job.step ? "repair-current bg-signal-dim px-3 py-3 text-sm font-semibold text-ink" : "bg-bg px-3 py-3 text-sm text-ink-2"}>
            {step + 1}. {state}
          </li>
        ))}
      </ol>
      <p role="status" className="text-sm font-semibold">Job status: {jobStates[job.step]}</p>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <section aria-labelledby="repair-job-card" className="rounded-xl border border-rule bg-bg-2 p-5">
          <h3 id="repair-job-card" className="h3">Job post {posted && "R-104"}</h3>
          <label className="mt-4 grid gap-2 text-sm">
            Sample request
            <select value={sample} onChange={(event) => chooseSample(event.target.value as RepairSample)} disabled={posted || playing} className="min-h-11 rounded-md border border-rule-strong bg-bg px-3">
              {Object.entries(repairSamples).map(([id, request]) => <option key={id} value={id}>{request.category}</option>)}
            </select>
          </label>
          <label className="mt-4 grid gap-2 text-sm">
            Job description
            <textarea value={scope} onChange={(event) => setScope(event.target.value)} readOnly={posted || playing} maxLength={180} rows={3} className="w-full rounded-md border border-rule-strong bg-bg p-3" />
          </label>
          {!posted && scope.trim().length < 5 && <p className="mt-2 text-sm text-ink-2">Enter at least five characters to post.</p>}
          {proposed && <p className="mt-4 border-t border-rule pt-3 text-sm"><strong>{job.step > actionIndex.confirm ? "Booked visit" : "Proposed visit"}</strong> · {chosen.visit}</p>}
          {invoiced && <p className="mt-3 rounded-md border border-rule p-3 font-semibold">Invoice I-104 · €{chosen.price}</p>}
        </section>
        <section aria-labelledby="repair-dispatch-card" className="rounded-xl border border-rule bg-bg-2 p-5">
          <h3 id="repair-dispatch-card" className="h3">{quoted ? "Compare quotes" : "Provider matching"}</h3>
          {matched ? (
            <ul className="mt-4 grid gap-2">
              {candidates.map((candidate, index) => (
                <li key={candidate.name} className="repair-candidate rounded-md border border-rule bg-bg p-3">
                  {quoted && candidate.eligible ? (
                    <label className="flex cursor-pointer items-start gap-3">
                      <input type="radio" name="repair-quote" checked={selection === index} disabled={selected} onChange={() => setSelection(index)} className="mt-1 accent-current" />
                      <span><strong>{candidate.name} · €{candidate.price}</strong><span className="block text-sm text-ink-2">{candidate.visit} · {candidate.distance}</span></span>
                    </label>
                  ) : (
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <strong>{candidate.name} · {candidate.distance}</strong>
                      <span className="text-sm text-ink-2">{candidate.verdict}</span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : <p className="mt-4 text-ink-2">Dispatch starts after the job is posted. The sample evaluates distance and verification before inviting providers.</p>}
        </section>
      </div>
      <div role="group" aria-label="Workflow actions" className="flex flex-wrap items-center gap-2">
        {next && (
          <Button variant="primary" disabled={next.id === "request" && scope.trim().length < 5} onClick={() => act(next.id)}>
            {next.label}
          </Button>
        )}
        {next?.id !== "invoice" && <Button onClick={() => act("invoice")}>{invoiced ? "Repeat invoice request" : "Test an early invoice"}</Button>}
        {next && <span className="text-sm text-ink-2">Next action by {next.role}</span>}
      </div>
      <LogPanel
        title="Action history"
        lines={job.events.map((event) => ({
          text: event.message,
          tone: event.outcome === "accepted" ? "ok" : event.outcome === "blocked" ? "fail" : "warn",
        }))}
      />
    </div>
  );
}
