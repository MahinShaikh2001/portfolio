/**
 * KMeans (Lloyd's algorithm) on 2D points, with random or k-means++ initialisation.
 * Pure functions: the lab UI steps through these one iteration at a time.
 */
import { gaussian, mulberry32 } from "./prng";

export type Pt = { x: number; y: number };
export type InitMethod = "random" | "kmeans++";

export type KMeansState = {
  k: number;
  centroids: Pt[];
  labels: number[];
  /** Centroid positions after each iteration, index 0 = initialisation. */
  history: Pt[][];
  /** Inertia (sum of squared distances to assigned centroid) per iteration. */
  inertia: number[];
  iteration: number;
  converged: boolean;
};

export const dist2 = (a: Pt, b: Pt) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

export function initCentroids(points: Pt[], k: number, method: InitMethod, seed: number): Pt[] {
  const rand = mulberry32(seed);
  const n = points.length;
  if (n === 0) return [];
  if (method === "random") {
    // k distinct points chosen uniformly (partial Fisher–Yates).
    const idx = points.map((_, i) => i);
    const out: Pt[] = [];
    for (let i = 0; i < Math.min(k, n); i++) {
      const j = i + Math.floor(rand() * (n - i));
      [idx[i], idx[j]] = [idx[j], idx[i]];
      out.push({ ...points[idx[i]] });
    }
    return out;
  }
  // k-means++: first centroid uniform, then each next with probability ∝ D(x)².
  const out: Pt[] = [{ ...points[Math.floor(rand() * n)] }];
  const d = points.map((p) => dist2(p, out[0]));
  while (out.length < Math.min(k, n)) {
    const total = d.reduce((s, v) => s + v, 0);
    let pick = 0;
    if (total > 0) {
      let r = rand() * total;
      for (let i = 0; i < n; i++) {
        r -= d[i];
        if (r <= 0) {
          pick = i;
          break;
        }
        pick = i;
      }
    }
    const c = { ...points[pick] };
    out.push(c);
    for (let i = 0; i < n; i++) d[i] = Math.min(d[i], dist2(points[i], c));
  }
  return out;
}

export function assign(points: Pt[], centroids: Pt[]): number[] {
  return points.map((p) => {
    let best = 0;
    let bd = Infinity;
    for (let c = 0; c < centroids.length; c++) {
      const v = dist2(p, centroids[c]);
      if (v < bd) {
        bd = v;
        best = c;
      }
    }
    return best;
  });
}

/** Mean of each cluster; an empty cluster keeps its previous centroid. */
export function updateCentroids(points: Pt[], labels: number[], prev: Pt[]): Pt[] {
  const sx = prev.map(() => 0);
  const sy = prev.map(() => 0);
  const cnt = prev.map(() => 0);
  points.forEach((p, i) => {
    sx[labels[i]] += p.x;
    sy[labels[i]] += p.y;
    cnt[labels[i]]++;
  });
  return prev.map((c, j) => (cnt[j] ? { x: sx[j] / cnt[j], y: sy[j] / cnt[j] } : { ...c }));
}

export function inertiaOf(points: Pt[], labels: number[], centroids: Pt[]): number {
  let s = 0;
  points.forEach((p, i) => (s += dist2(p, centroids[labels[i]])));
  return s;
}

export function initState(points: Pt[], k: number, method: InitMethod, seed: number): KMeansState {
  const centroids = initCentroids(points, k, method, seed);
  const labels = assign(points, centroids);
  return {
    k,
    centroids,
    labels,
    history: [centroids],
    inertia: [inertiaOf(points, labels, centroids)],
    iteration: 0,
    converged: false,
  };
}

/** One Lloyd iteration: move centroids to cluster means, then reassign points. */
export function step(points: Pt[], s: KMeansState): KMeansState {
  if (s.converged) return s;
  const centroids = updateCentroids(points, s.labels, s.centroids);
  const labels = assign(points, centroids);
  const unchanged = labels.every((l, i) => l === s.labels[i]);
  return {
    ...s,
    centroids,
    labels,
    history: [...s.history, centroids],
    inertia: [...s.inertia, inertiaOf(points, labels, centroids)],
    iteration: s.iteration + 1,
    converged: unchanged,
  };
}

export function run(points: Pt[], k: number, method: InitMethod, seed: number, maxIter = 100): KMeansState {
  let s = initState(points, k, method, seed);
  while (!s.converged && s.iteration < maxIter) s = step(points, s);
  return s;
}

/** Distance from each point to its assigned centroid. */
export function distances(points: Pt[], s: Pt[], labels: number[]): number[] {
  return points.map((p, i) => Math.sqrt(dist2(p, s[labels[i]])));
}

export function median(v: number[]): number {
  if (!v.length) return 0;
  const a = [...v].sort((x, y) => x - y);
  const m = a.length >> 1;
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

/* ───────────── Synthetic "engine readings" ─────────────
   x = engine RPM, y = coolant temperature (°C). Clustering runs on the values
   scaled to [0, 1] so neither axis dominates the distance. */

export const RPM_MAX = 5000;
export const TEMP_MIN = 40;
export const TEMP_MAX = 120;
export const toScaled = (rpm: number, temp: number): Pt => ({
  x: rpm / RPM_MAX,
  y: (temp - TEMP_MIN) / (TEMP_MAX - TEMP_MIN),
});
export const fromScaled = (p: Pt) => ({ rpm: p.x * RPM_MAX, temp: TEMP_MIN + p.y * (TEMP_MAX - TEMP_MIN) });

const REGIMES = [
  { name: "idle", rpm: 800, rs: 110, temp: 88, ts: 2.5 },
  { name: "urban", rpm: 1800, rs: 220, temp: 91, ts: 3 },
  { name: "highway", rpm: 2900, rs: 260, temp: 95, ts: 3 },
  { name: "high load", rpm: 3900, rs: 260, temp: 104, ts: 3.5 },
  { name: "cold start", rpm: 1150, rs: 180, temp: 56, ts: 5 },
];

export type EngineReading = Pt & { regime: string; injectedOutlier: boolean };

export function engineReadings(seed: number, spread = 1, perCluster = 45): EngineReading[] {
  const rand = mulberry32(seed * 7919 + 13);
  const out: EngineReading[] = [];
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  for (const r of REGIMES) {
    for (let i = 0; i < perCluster; i++) {
      const p = toScaled(r.rpm + gaussian(rand) * r.rs * spread, r.temp + gaussian(rand) * r.ts * spread);
      out.push({ x: clamp(p.x), y: clamp(p.y), regime: r.name, injectedOutlier: false });
    }
  }
  // A few readings that fit no regime: hot at idle, cold at high RPM, over-rev.
  const odd = [
    [650, 117],
    [4600, 60],
    [4800, 114],
    [2300, 47],
    [3400, 72],
    [300, 105],
  ];
  for (const [rpm, t] of odd) {
    const p = toScaled(rpm + gaussian(rand) * 80, t + gaussian(rand) * 1.5);
    out.push({ x: clamp(p.x), y: clamp(p.y), regime: "outlier", injectedOutlier: true });
  }
  return out;
}
