"use client";

import { useMemo, useState } from "react";
import { engineReadings, initState, step, type Pt } from "@/lib/ml/kmeans";

const tones = ["var(--signal)", "var(--ink)", "#6f9cf5", "var(--warn)"];
// Rounded so server and browser render identical coordinates.
const round = (v: number) => Math.round(v * 1000) / 1000;
const base: Pt[] = engineReadings(9, 1.25, 40).map(({ x, y }) => ({ x: round(x), y: round(y) }));
const W = 900;
const H = 560;

/** A small, real KMeans: add points, move the algorithm one step at a time. */
export function ClusterToy() {
  const [extra, setExtra] = useState<Pt[]>([]);
  const [k, setK] = useState(3);
  const [n, setN] = useState(0);
  const pts = useMemo(() => [...base, ...extra], [extra]);
  const s = useMemo(() => {
    let st = initState(pts, k, "random", 8);
    for (let i = 0; i < n && !st.converged; i++) st = step(pts, st);
    return { ...st, centroids: st.centroids.map((c) => ({ x: round(c.x), y: round(c.y) })) };
  }, [pts, k, n]);

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="plot-grid w-full cursor-crosshair touch-manipulation rounded-xl bg-bg-2"
        role="img"
        aria-label={`KMeans on ${pts.length} points with ${k} clusters, step ${s.iteration}${s.converged ? ", settled" : ""}`}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setExtra((v) => [...v, { x: (e.clientX - r.left) / r.width, y: 1 - (e.clientY - r.top) / r.height }]);
        }}
      >
        {pts.map((p, i) => (
          <line key={`l${i}`} x1={Math.round(p.x * W)} y1={Math.round((1 - p.y) * H)} x2={Math.round(s.centroids[s.labels[i]].x * W)} y2={Math.round((1 - s.centroids[s.labels[i]].y) * H)} stroke={tones[s.labels[i]]} strokeWidth="1" opacity="0.16" />
        ))}
        {pts.map((p, i) => (
          <circle key={i} cx={Math.round(p.x * W)} cy={Math.round((1 - p.y) * H)} r={i >= base.length ? 8 : 5.5} fill={tones[s.labels[i]]} style={{ transition: "fill .4s" }} />
        ))}
        {s.centroids.map((c, i) => (
          <g key={i} style={{ transform: `translate(${Math.round(c.x * W)}px, ${Math.round((1 - c.y) * H)}px)`, transition: "transform .7s cubic-bezier(.16,1,.3,1)" }}>
            <circle r="20" fill="var(--bg)" stroke={tones[i]} strokeWidth="4" />
            <circle r="5" fill={tones[i]} />
          </g>
        ))}
      </svg>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-solid" onClick={() => (s.converged ? setN(0) : setN(s.iteration + 1))}>
          {s.converged ? "Start again" : "Run one step"}
        </button>
        <button type="button" className="btn btn-line" onClick={() => { setK(k === 4 ? 2 : k + 1); setN(0); }}>
          {k} clusters
        </button>
        <p className="text-ink-2" aria-live="polite">
          {s.converged ? `Settled after ${s.iteration} steps.` : `Step ${s.iteration}.`} Click the plot to add a point.
        </p>
      </div>
    </div>
  );
}
