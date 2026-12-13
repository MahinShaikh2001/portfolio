"use client";

import { useMemo, useState } from "react";
import { LogPanel, Panel, Slider, Stat } from "@/components/ui/controls";
import { detectAnomalies, evaluate, generateFuel } from "@/lib/ml/anomaly";

const W = 720;
const H = 260;
const ZH = 110;
const M = { l: 44, r: 12, t: 12, b: 26 };
const PW = W - M.l - M.r;

const pct = (v: number) => `${Math.round(v * 100)}%`;

export default function FuelAnomalyExperiment() {
  const [seed, setSeed] = useState(4);
  const [noise, setNoise] = useState(0.8);
  const [events, setEvents] = useState(4);
  const [win, setWin] = useState(24);
  const [z, setZ] = useState(3.5);

  const series = useMemo(() => generateFuel({ seed, noise, thefts: events }), [seed, noise, events]);
  const det = useMemo(() => detectAnomalies(series.level, win, z), [series, win, z]);
  const ev = useMemo(() => evaluate(det.flags, series.truth), [det, series]);

  const n = series.level.length;
  const x = (i: number) => M.l + (i / (n - 1)) * PW;
  const y = (v: number) => M.t + (1 - v / 100) * (H - M.t - M.b);
  const zMax = 8;
  const zy = (v: number) => 8 + (1 - (Math.max(-zMax, Math.min(zMax, v)) + zMax) / (2 * zMax)) * (ZH - 16);

  const thefts = series.truth.filter((t) => t.kind === "theft");
  const drops = det.flags.filter((f) => f.kind === "drop");
  const refuels = det.flags.filter((f) => f.kind === "refuel");
  const line = series.level.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const zLine = det.z.map((v, i) => (v === null ? null : `${x(i).toFixed(1)},${zy(v).toFixed(1)}`)).filter(Boolean).join(" ");

  const summary = `${drops.length} drop${drops.length === 1 ? "" : "s"} flagged: ${ev.tp} true, ${ev.fp} false alarm${ev.fp === 1 ? "" : "s"}, ${ev.fn} missed of ${thefts.length} injected. Precision ${pct(ev.precision)}, recall ${pct(ev.recall)}. Refuels detected ${ev.refuelsFound} of ${ev.refuelsTotal}.`;

  const log = [
    ...det.flags.map((f) => {
      const day = Math.floor(f.index / 24) + 1;
      const hr = String(f.index % 24).padStart(2, "0");
      const verdict = f.kind === "refuel" ? "refuel" : ev.matched.has(f.index) ? "TRUE — matches injected drop" : "FALSE ALARM";
      return {
        text: `day ${String(day).padStart(2, " ")} ${hr}:00  ${f.kind === "drop" ? "DROP  " : "REFUEL"}  Δ ${f.diff >= 0 ? "+" : ""}${f.diff.toFixed(1)}%  z ${f.z.toFixed(1)}  ${verdict}`,
        tone: f.kind === "refuel" ? ("dim" as const) : ev.matched.has(f.index) ? ("ok" as const) : ("fail" as const),
      };
    }),
    ...ev.missed.map((t) => ({
      text: `day ${String(Math.floor(t.index / 24) + 1).padStart(2, " ")} ${String(t.index % 24).padStart(2, "0")}:00  MISSED  injected drop of ${t.size.toFixed(1)}%`,
      tone: "warn" as const,
    })),
  ];

  return (
    <div className="flex flex-col gap-5">
      <p className="text-ink-2">
        Two weeks of hourly fuel readings with injected theft-like drops. Tune the detector and see which drops it catches and what it falsely flags.
      </p>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <figure className="min-w-0">
          <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Fuel level over ${n} hours with flagged anomalies. ${summary}`}>
            {[0, 25, 50, 75, 100].map((v) => (
              <g key={v}>
                <line x1={M.l} x2={W - M.r} y1={y(v)} y2={y(v)} className="stroke-rule" strokeDasharray={v === 0 ? undefined : "2 4"} />
                <text x={M.l - 6} y={y(v) + 4} textAnchor="end" className="fill-ink-3 font-mono text-[10px]">
                  {v}%
                </text>
              </g>
            ))}
            {Array.from({ length: Math.floor((n - 1) / 24) + 1 }, (_, d) => (
              <text key={d} x={x(d * 24)} y={H - 8} textAnchor="middle" className="fill-ink-3 font-mono text-[10px]">
                {d % 2 === 0 ? `d${d + 1}` : ""}
              </text>
            ))}
            {thefts.map((t) => (
              <line key={`gt${t.index}`} x1={x(t.index)} x2={x(t.index)} y1={M.t} y2={H - M.b} stroke="var(--ink-3)" strokeDasharray="1 3" />
            ))}
            <polyline points={line} fill="none" stroke="var(--ink-2)" strokeWidth={1.3} />
            {refuels.map((f) => (
              <path key={`r${f.index}`} d={`M${x(f.index)},${y(series.level[f.index]) - 6} l-4,-7 h8 z`} fill="var(--ink-3)" />
            ))}
            {drops.map((f) => (
              <circle
                key={`d${f.index}`}
                cx={x(f.index)}
                cy={y(series.level[f.index])}
                r={5.5}
                fill="none"
                stroke={ev.matched.has(f.index) ? "var(--ok)" : "var(--fail)"}
                strokeWidth={2}
              />
            ))}
            {ev.missed.map((t) => (
              <path key={`m${t.index}`} d={`M${x(t.index)},${y(series.level[t.index]) + 6} l-5,9 h10 z`} fill="var(--warn)" />
            ))}
          </svg>
          <svg viewBox={`0 0 ${W} ${ZH}`} className="mt-1 h-auto w-full" role="img" aria-label={`Rolling z-score of hourly change with threshold ±${z}`}>
            <text x={M.l - 6} y={zy(0) + 4} textAnchor="end" className="fill-ink-3 font-mono text-[10px]">
              z 0
            </text>
            <rect x={M.l} y={zy(z)} width={PW} height={zy(-z) - zy(z)} fill="var(--signal-dim)" />
            <line x1={M.l} x2={W - M.r} y1={zy(0)} y2={zy(0)} className="stroke-rule" />
            {[z, -z].map((v) => (
              <g key={v}>
                <line x1={M.l} x2={W - M.r} y1={zy(v)} y2={zy(v)} stroke="var(--signal)" strokeDasharray="4 3" />
                <text x={M.l - 6} y={zy(v) + 4} textAnchor="end" className="fill-ink-3 font-mono text-[10px]">
                  {v > 0 ? "+" : "−"}
                  {Math.abs(v)}
                </text>
              </g>
            ))}
            <polyline points={zLine} fill="none" stroke="var(--ink-3)" strokeWidth={1} />
          </svg>
          <figcaption className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-3">
            <span>Dotted verticals: injected drops (ground truth)</span>
            <span className="text-ok">Green ring: correct flag</span>
            <span className="text-fail">Red ring: false alarm</span>
            <span className="text-warn">Amber triangle: missed</span>
            <span>Grey arrow: refuel</span>
            <span>Lower chart: z-score of hourly change, band = ±threshold</span>
          </figcaption>
        </figure>

        <div className="flex flex-col gap-4">
          <Slider label="Rolling window" value={win} min={6} max={72} step={2} onChange={setWin} format={(v) => `${v} h`} />
          <Slider label="Z threshold" value={z} min={1.5} max={7} step={0.5} onChange={setZ} format={(v) => `±${v.toFixed(1)}`} />
          <Slider label="Sensor noise (σ)" value={noise} min={0} max={2.5} step={0.1} onChange={setNoise} format={(v) => `${v.toFixed(1)}%`} />
          <Slider label="Injected drops" value={events} min={0} max={8} onChange={setEvents} />
          <Slider label="Seed" value={seed} min={1} max={40} onChange={setSeed} />
          <p className="text-sm text-ink-3">
            Detector: z-score of each hour&apos;s change against the mean and spread of the previous {win} unflagged changes. Below −{z.toFixed(1)} is a drop; above +{z.toFixed(1)} a refuel.
            {thefts.length < events && ` ${events - thefts.length} requested drop(s) skipped where the tank was nearly empty.`}
          </p>
        </div>
      </div>

      <Panel className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="True detections" value={<span className="text-ok">{ev.tp}</span>} />
        <Stat label="False alarms" value={<span className={ev.fp ? "text-fail" : undefined}>{ev.fp}</span>} />
        <Stat label="Missed" value={<span className={ev.fn ? "text-warn" : undefined}>{ev.fn}</span>} hint={`of ${thefts.length} injected`} />
        <Stat label="Precision" value={pct(ev.precision)} />
        <Stat label="Recall" value={pct(ev.recall)} />
        <Stat label="Refuels found" value={`${ev.refuelsFound}/${ev.refuelsTotal}`} />
      </Panel>
      <p aria-live="polite" className="sr-only">
        {summary}
      </p>

      <LogPanel title="Flagged events" lines={log} live={false} className="max-h-64" />
    </div>
  );
}
