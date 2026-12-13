import { describe, it, expect } from "vitest";
import { engineReadings, initCentroids, initState, run, step, type Pt } from "@/lib/ml/kmeans";
import { gaussian, mulberry32 } from "@/lib/ml/prng";

function blobs(seed: number): { pts: Pt[]; truth: number[] } {
  const r = mulberry32(seed);
  const centres = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 5, y: 9 },
  ];
  const pts: Pt[] = [];
  const truth: number[] = [];
  centres.forEach((c, j) => {
    for (let i = 0; i < 40; i++) {
      pts.push({ x: c.x + gaussian(r) * 0.5, y: c.y + gaussian(r) * 0.5 });
      truth.push(j);
    }
  });
  return { pts, truth };
}

describe("kmeans", () => {
  it("converges on well-separated blobs and recovers them", () => {
    const { pts, truth } = blobs(1);
    const s = run(pts, 3, "kmeans++", 42);
    expect(s.converged).toBe(true);
    // every true blob maps to exactly one cluster label
    const map = new Map<number, Set<number>>();
    truth.forEach((t, i) => map.set(t, (map.get(t) ?? new Set()).add(s.labels[i])));
    for (const set of map.values()) expect(set.size).toBe(1);
    expect(new Set(s.labels).size).toBe(3);
  });

  it("inertia never increases across iterations", () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const pts = engineReadings(seed, 1.4);
      for (const init of ["random", "kmeans++"] as const) {
        let s = initState(pts, 6, init, seed);
        while (!s.converged && s.iteration < 100) s = step(pts, s);
        for (let i = 1; i < s.inertia.length; i++) expect(s.inertia[i]).toBeLessThanOrEqual(s.inertia[i - 1] + 1e-12);
      }
    }
  });

  it("k-means++ initialisation is deterministic for a seed", () => {
    const pts = engineReadings(3, 1);
    expect(initCentroids(pts, 5, "kmeans++", 99)).toEqual(initCentroids(pts, 5, "kmeans++", 99));
    expect(initCentroids(pts, 5, "kmeans++", 99)).not.toEqual(initCentroids(pts, 5, "kmeans++", 100));
  });

  it("k-means++ picks distinct centroids", () => {
    const pts = engineReadings(8, 1);
    const c = initCentroids(pts, 8, "kmeans++", 5);
    expect(new Set(c.map((p) => `${p.x},${p.y}`)).size).toBe(8);
  });
});
