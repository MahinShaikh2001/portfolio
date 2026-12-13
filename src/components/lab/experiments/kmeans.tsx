"use client";

import { useEffect, useMemo, useState } from "react";
import { Button, Panel, Segmented, Slider, Stat } from "@/components/ui/controls";
import { useReducedMotion } from "@/lib/prefs";
import {
  distances,
  engineReadings,
  fromScaled,
  initState,
  median,
  step,
  type InitMethod,
  type KMeansState,
} from "@/lib/ml/kmeans";

/** Categorical cluster colours chosen to read on both the dark and light themes. */
const CLUSTER = ["#5b9bd5", "#e0a03a", "#6fbf73", "#c27bd6", "#e2736b", "#4fb6ae", "#b8945a", "#8e9aaf"];
const MAX_ITER = 60;

const W = 640;
const H = 420;
const M = { l: 56, r: 14, t: 14, b: 44 };
const PW = W - M.l - M.r;
const PH = H - M.t - M.b;
const sx = (x: number) => M.l + x * PW;
const sy = (y: number) => M.t + (1 - y) * PH;

export default function KMeansExperiment() {
  const reduced = useReducedMotion();
  const [k, setK] = useState(5);
  const [init, setInit] = useState<InitMethod>("kmeans++");
  const [dataSeed, setDataSeed] = useState(3);
  const [initSeed, setInitSeed] = useState(1);
  const [spread, setSpread] = useState(1);
  const [unusualMult, setUnusualMult] = useState(3);
  const [playing, setPlaying] = useState(false);

  const key = `${k}|${init}|${dataSeed}|${initSeed}|${spread}`;
  const points = useMemo(() => engineReadings(dataSeed, spread), [dataSeed, spread]);
  const initial = useMemo(() => initState(points, k, init, initSeed * 7 + 1), [points, k, init, initSeed]);
  const [run, setRun] = useState<{ key: string; s: KMeansState } | null>(null);
  const s = run && run.key === key ? run.s : initial;

  const done = s.converged || s.iteration >= MAX_ITER;
  const animating = playing && !done;

  useEffect(() => {
    if (!animating) return;
    const id = window.setInterval(() => {
      setRun((prev) => {
        const cur = prev && prev.key === key ? prev.s : initial;
        return { key, s: step(points, cur) };
      });
    }, 280);
    return () => window.clearInterval(id);
  }, [animating, key, points, initial]);

  const change = <T,>(set: (v: T) => void) => (v: T) => {
    setPlaying(false);
    set(v);
  };

  const onStep = () => {
    setPlaying(false);
    if (!done) setRun({ key, s: step(points, s) });
  };
  const onRun = () => {
    if (done) return;
    if (reduced) {
      let cur = s;
      while (!cur.converged && cur.iteration < MAX_ITER) cur = step(points, cur);
      setRun({ key, s: cur });
    } else {
      setPlaying((p) => !p);
    }
  };
  const onReset = () => {
    setPlaying(false);
    setRun(null);
  };

  const dist = useMemo(() => distances(points, s.centroids, s.labels), [points, s]);
  const threshold = unusualMult * median(dist);
  const unusual = dist.map((d) => d > threshold);
  const unusualCount = unusual.filter(Boolean).length;
  const injectedCaught = points.filter((p, i) => p.injectedOutlier && unusual[i]).length;
  const injectedTotal = points.filter((p) => p.injectedOutlier).length;
  const inertia = s.inertia[s.inertia.length - 1];

  const status = s.converged ? "Converged" : s.iteration >= MAX_ITER ? "Stopped at max iterations" : animating ? "Running" : s.iteration === 0 ? "Initialised" : "Paused";
  const summary = `${status}. Iteration ${s.iteration}, k = ${k}, inertia ${inertia.toFixed(3)}. ${unusualCount} readings flagged unusual (${injectedCaught} of ${injectedTotal} injected outliers).`;

  return (
    <div className="flex flex-col gap-5">
      <p className="text-ink-2">
        Step through Lloyd&apos;s algorithm on synthetic engine readings, or run it to convergence. Change k or the initialisation and compare.
      </p>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <figure className="min-w-0">
          <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Scatter plot of ${points.length} engine readings coloured by cluster. ${summary}`}>
            <rect x={M.l} y={M.t} width={PW} height={PH} className="fill-transparent stroke-rule" />
            {[0, 1000, 2000, 3000, 4000, 5000].map((v) => (
              <g key={`x${v}`}>
                <line x1={sx(v / 5000)} x2={sx(v / 5000)} y1={M.t} y2={M.t + PH} className="stroke-rule" strokeDasharray="2 4" />
                <text x={sx(v / 5000)} y={H - 24} textAnchor="middle" className="fill-ink-3 font-mono text-[11px]">
                  {v}
                </text>
              </g>
            ))}
            {[40, 60, 80, 100, 120].map((v) => (
              <g key={`y${v}`}>
                <line x1={M.l} x2={M.l + PW} y1={sy((v - 40) / 80)} y2={sy((v - 40) / 80)} className="stroke-rule" strokeDasharray="2 4" />
                <text x={M.l - 8} y={sy((v - 40) / 80) + 4} textAnchor="end" className="fill-ink-3 font-mono text-[11px]">
                  {v}
                </text>
              </g>
            ))}
            <text x={M.l + PW / 2} y={H - 6} textAnchor="middle" className="fill-ink-2 text-[12px]">
              Engine speed (RPM)
            </text>
            <text transform={`translate(14 ${M.t + PH / 2}) rotate(-90)`} textAnchor="middle" className="fill-ink-2 text-[12px]">
              Coolant temperature (°C)
            </text>

            {points.map((p, i) => (
              <circle
                key={i}
                cx={sx(p.x)}
                cy={sy(p.y)}
                r={unusual[i] ? 5 : 3}
                fill={unusual[i] ? "none" : CLUSTER[s.labels[i] % CLUSTER.length]}
                stroke={unusual[i] ? "var(--warn)" : "none"}
                strokeWidth={1.6}
                opacity={unusual[i] ? 1 : 0.85}
              />
            ))}

            {s.centroids.map((_, j) => (
              <polyline
                key={`t${j}`}
                points={s.history.map((h) => `${sx(h[j].x)},${sy(h[j].y)}`).join(" ")}
                fill="none"
                stroke={CLUSTER[j % CLUSTER.length]}
                strokeWidth={1.5}
                strokeDasharray="3 3"
              />
            ))}
            {s.centroids.map((c, j) => (
              <g key={`c${j}`} transform={`translate(${sx(c.x)} ${sy(c.y)})`}>
                <rect x={-6} y={-6} width={12} height={12} transform="rotate(45)" fill={CLUSTER[j % CLUSTER.length]} stroke="var(--ink)" strokeWidth={1.5} />
              </g>
            ))}
          </svg>
          <figcaption className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-3">
            <span>Dots: readings, coloured by cluster</span>
            <span>Diamonds: centroids, dashed lines show their path</span>
            <span className="text-warn">Rings: unusual (far from every centroid)</span>
          </figcaption>
        </figure>

        <div className="flex flex-col gap-4">
          <Slider label="Clusters (k)" value={k} min={2} max={8} onChange={change(setK)} />
          <Segmented
            label="Initialisation"
            value={init}
            onChange={change(setInit)}
            options={[
              { value: "random", label: "Random" },
              { value: "kmeans++", label: "k-means++" },
            ]}
          />
          <Slider label="Init seed" value={initSeed} min={1} max={30} onChange={change(setInitSeed)} />
          <Slider label="Data seed" value={dataSeed} min={1} max={30} onChange={change(setDataSeed)} />
          <Slider label="Data spread" value={spread} min={0.5} max={2.5} step={0.1} onChange={change(setSpread)} format={(v) => `${v.toFixed(1)}×`} />
          <Slider label="Unusual if distance >" value={unusualMult} min={1.5} max={6} step={0.5} onChange={setUnusualMult} format={(v) => `${v.toFixed(1)}× median`} />
          <div className="flex flex-wrap gap-2">
            <Button onClick={onStep} disabled={done}>
              Step
            </Button>
            <Button variant="primary" onClick={onRun} disabled={done}>
              {animating ? "Pause" : "Run to convergence"}
            </Button>
            <Button onClick={onReset}>Reset</Button>
          </div>
        </div>
      </div>

      <Panel className="grid gap-4 sm:grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,1.4fr)]">
        <Stat label="Iteration" value={s.iteration} />
        <Stat label="Status" value={<span className={s.converged ? "text-ok" : animating ? "text-signal" : "text-ink"}>{status.split(" ")[0]}</span>} />
        <Stat label="Inertia" value={inertia.toFixed(3)} hint="sum of squared distances (scaled units)" />
        <Stat label="Unusual" value={unusualCount} hint={`${injectedCaught}/${injectedTotal} injected outliers caught`} />
        <div className="flex flex-col">
          <span className="text-sm text-ink-2">Inertia per iteration</span>
          <Sparkline values={s.inertia} />
        </div>
      </Panel>

      <p aria-live="polite" className="text-sm text-ink-2">
        {summary}
        {" "}
        <span className="text-ink-3">
          Threshold {threshold.toFixed(3)} scaled units. Clustering runs on RPM and temperature rescaled to 0–1 so neither axis dominates. Example
          unusual reading: {(() => {
            const i = unusual.findIndex(Boolean);
            if (i < 0) return "none";
            const r = fromScaled(points[i]);
            return `${Math.round(r.rpm)} RPM at ${r.temp.toFixed(0)} °C`;
          })()}
          .
        </span>
      </p>
    </div>
  );
}

function Sparkline({ values }: { values: number[] }) {
  const w = 220;
  const h = 44;
  if (values.length < 2) {
    return <span className="font-mono text-sm text-ink-3">step to record</span>;
  }
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const x = (i: number) => (i / (values.length - 1)) * (w - 4) + 2;
  const y = (v: number) => (hi === lo ? h / 2 : 2 + (1 - (v - lo) / (hi - lo)) * (h - 4));
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="mt-1 h-11 w-full max-w-[260px]" aria-hidden="true" preserveAspectRatio="none">
      <polyline points={values.map((v, i) => `${x(i)},${y(v)}`).join(" ")} fill="none" stroke="var(--ink-2)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
      <circle cx={x(values.length - 1)} cy={y(values[values.length - 1])} r={2.5} fill="var(--ink)" />
    </svg>
  );
}
