import { engineReadings, run } from "@/lib/ml/kmeans";
import { detectAnomalies, generateFuel } from "@/lib/ml/anomaly";
import { coverageGrid, type Wall } from "@/lib/ml/signal";
import { mulberry32 } from "@/lib/ml/prng";

const frame = "block aspect-[4/3] w-full";
const r2 = (n: number) => Math.round(n * 100) / 100;

const pts = engineReadings(5, 1, 45);
const km = run(pts, 3, "kmeans++", 3);
const tones = ["var(--signal)", "var(--ink)", "#5b8def"];

export function ClusterPlot() {
  return (
    <svg viewBox="0 0 400 300" className={frame} role="img" aria-label="Scatter plot of synthetic engine readings in three clusters">
      {pts.map((p, i) => (
        <circle className="plot-dot" key={i} cx={r2(20 + p.x * 360)} cy={r2(285 - p.y * 270)} r="4" fill={tones[km.labels[i]]} opacity="0.8" style={{ animationDelay: `${i * 13}ms` }} />
      ))}
      {km.centroids.map((c, i) => (
        <circle className="plot-mark" key={i} cx={r2(20 + c.x * 360)} cy={r2(285 - c.y * 270)} r="17" fill="none" stroke={tones[i]} strokeWidth="2.5" />
      ))}
    </svg>
  );
}

const fuel = generateFuel({ seed: 4, noise: 0.4, thefts: 3, samples: 220 });
const flags = detectAnomalies(fuel.level, 24, 4.5).flags.filter((f) => f.kind === "drop");
export function FuelPlot() {
  const x = (i: number) => r2((i / (fuel.level.length - 1)) * 400);
  const y = (v: number) => r2(290 - v * 2.75);
  return (
    <svg viewBox="0 0 400 300" className={frame} role="img" aria-label="Line chart of a synthetic fuel level with sudden drops marked">
      <polyline className="plot-line" pathLength="1" points={fuel.level.map((v, i) => `${x(i)},${y(v)}`).join(" ")} fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" />
      {flags.map((f) => (
        <g key={f.index} className="plot-mark">
          <line x1={x(f.index)} x2={x(f.index)} y1="0" y2="300" stroke="var(--warn)" strokeWidth="1.2" strokeDasharray="4 5" />
          <circle cx={x(f.index)} cy={y(fuel.level[f.index])} r="7" fill="var(--warn)" />
        </g>
      ))}
    </svg>
  );
}

const walls: Wall[] = [
  { a: { x: 6, y: 0 }, b: { x: 6, y: 5 } },
  { a: { x: 0, y: 7 }, b: { x: 4, y: 7 } },
  { a: { x: 6, y: 7 }, b: { x: 12, y: 7 } },
  { a: { x: 10, y: 7 }, b: { x: 10, y: 12 } },
  { a: { x: 11, y: 0 }, b: { x: 11, y: 4 } },
];
const grid = coverageGrid(16, 12, 0.5, [{ x: 8.2, y: 5.2 }], walls);
export function CoveragePlot() {
  return (
    <svg viewBox="0 0 16 12" className={frame} role="img" aria-label="Signal strength around a router, weaker behind each wall">
      {Array.from(grid.values, (v, i) => {
        const s = Math.min(1, Math.max(0, (v + 88) / 46));
        return <circle key={i} cx={((i % grid.cols) + 0.5) * 0.5} cy={(Math.floor(i / grid.cols) + 0.5) * 0.5} r={r2(0.04 + s * 0.2)} fill="var(--signal)" />;
      })}
      {walls.map((w, i) => (
        <line key={i} x1={w.a.x} y1={w.a.y} x2={w.b.x} y2={w.b.y} stroke="var(--ink)" strokeWidth="0.22" />
      ))}
      <circle cx="8.2" cy="5.2" r="0.5" fill="var(--ink)" />
      <circle className="plot-radar" cx="8.2" cy="5.2" r="5.6" fill="none" stroke="var(--ink)" strokeWidth="0.16" />
    </svg>
  );
}

const rnd = mulberry32(21);
const vecA = Array.from({ length: 40 }, () => rnd());
const vecs = [vecA, vecA.map((v) => Math.min(1, Math.max(0, v + (rnd() - 0.5) * 0.22))), Array.from({ length: 40 }, () => rnd())];
export function MatchPlot() {
  return (
    <svg viewBox="0 0 400 300" className={frame} role="img" aria-label="Three feature vectors drawn as bars. The first two are alike, the third is different.">
      {vecs.map((v, r) => (
        <g key={r} className="plot-mark" style={{ animationDelay: `${r * 270}ms` }}>
          {v.map((h, i) => (
            <rect key={i} x={i * 10} y={r2(70 + r * 98 - h * 64)} width="6" height={r2(h * 64)} fill={r === 2 ? "var(--ink-3)" : "var(--signal)"} />
          ))}
          <text x="0" y={88 + r * 98} fontSize="15" fill="var(--ink-2)">{["Enrolled driver", "Same person, new photo", "Someone else"][r]}</text>
        </g>
      ))}
    </svg>
  );
}
