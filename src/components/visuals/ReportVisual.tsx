import { mulberry32, gaussian } from "@/lib/ml/prng";
import { movingAverage, stats } from "@/lib/ml/formula-engine";
import { AnimatedPlot } from "./AnimatedPlot";

const rnd = mulberry32(11);
const days = Array.from({ length: 28 }, (_, i) => Math.round(310 + Math.sin((i / 7) * Math.PI * 2) * 46 + gaussian(rnd) * 16 + (i === 11 ? 190 : 0) + (i === 21 ? -185 : 0)));
const avg = movingAverage(days, 7);
const mean = stats.mean(days);
const sd = stats.std(days);
const out = days.map((d) => Math.abs(d - mean) > 2 * sd);

const W = 560;
const H = 270;
const max = 560;
const x = (i: number) => (i + 0.5) * (W / days.length);
const y = (v: number) => H - (v / max) * H;

const code: [string, string][] = [
  ["{", ""],
  ['  "source"', ': "trips",'],
  ['  "field"', ': "distance_km",'],
  ['  "group_by"', ': "day",'],
  ['  "formulas"', ": ["],
  ['    "moving_avg(7)"', ","],
  ['    "outliers(2σ)"', ""],
  ["  ]", ""],
  ["}", ""],
];

/** Definition in, computed chart and plain-language summary out. The numbers are really computed here. */
export function ReportVisual() {
  const n = out.filter(Boolean).length;
  const hi = days.indexOf(Math.max(...days));
  const lo = days.indexOf(Math.min(...days));
  const pts = avg.map((v, i) => (v === null ? null : `${x(i).toFixed(1)},${y(v).toFixed(1)}`)).filter(Boolean).join(" ");
  return (
    <AnimatedPlot label="Analytics report calculation">
      <div className="grid overflow-hidden rounded-xl bg-bg-2 lg:grid-cols-[0.8fr_1.35fr_0.95fr]">
        <div data-theme="dark" data-ground="midnight" className="p-6">
          <p className="text-[0.95rem] text-ink-2">What the user defines</p>
          <pre className="mt-4 overflow-x-auto font-mono text-[0.92rem] leading-[1.75]">
            {code.map(([k, v], i) => (
              <span key={i} className="block">
                <span className="text-signal">{k}</span>
                {v}
              </span>
            ))}
          </pre>
        </div>
        <div className="p-6">
          <p className="text-[0.95rem] text-ink-2">What the engine computes: distance per day, km</p>
          <svg viewBox={`-34 -16 ${W + 36} ${H + 44}`} className="mt-4 w-full" role="img" aria-label={`Bar chart of 28 days of distance with a seven-day moving average. ${n} days are flagged as outliers.`}>
            {[0, 200, 400].map((v) => (
              <g key={v}>
                <line x1={0} x2={W} y1={y(v)} y2={y(v)} stroke="var(--rule-strong)" strokeWidth="1" />
                <text x={-8} y={y(v) + 5} textAnchor="end" fontSize="14" fill="var(--ink-2)">{v}</text>
              </g>
            ))}
            {days.map((d, i) => (
              <rect className="plot-bar" key={i} x={x(i) - 6.5} width="13" y={y(d)} height={H - y(d)} rx="2" fill={out[i] ? "var(--signal)" : "var(--bg-3)"} style={{ animationDelay: `${i * 27}ms` }} />
            ))}
            <polyline className="plot-line" pathLength="1" points={pts} fill="none" stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            {days.map((d, i) => out[i] && <text key={i} x={x(i)} y={y(d) - 7} textAnchor="middle" fontSize="15" fontWeight="600" fill="var(--signal)">{d}</text>)}
            <text x={0} y={H + 22} fontSize="14" fill="var(--ink-2)">Day 1</text>
            <text x={W} y={H + 22} fontSize="14" textAnchor="end" fill="var(--ink-2)">Day 28</text>
          </svg>
        </div>
        <div className="border-t border-rule p-6 lg:border-l lg:border-t-0">
          <p className="text-[0.95rem] text-ink-2">What the reader gets</p>
          <dl className="mt-4 space-y-3 text-[1rem] leading-snug">
            <div>
              <dt className="font-semibold">Key insight</dt>
              <dd className="text-ink-2">{n} of 28 days fall outside the normal range.</dd>
            </div>
            <div>
              <dt className="font-semibold">Trend</dt>
              <dd className="text-ink-2">The fleet averages {Math.round(mean)} km a day with a steady weekly cycle.</dd>
            </div>
            <div>
              <dt className="font-semibold">Recommendation</dt>
              <dd className="text-ink-2">
                Check day {hi + 1} ({days[hi]} km) and day {lo + 1} ({days[lo]} km) first.
              </dd>
            </div>
          </dl>
        </div>
      </div>
      <figcaption className="mt-4 text-[0.9rem] text-ink-3">Chart computed from synthetic data. In the real system an LLM writes the summary; this one is a template.</figcaption>
    </AnimatedPlot>
  );
}
