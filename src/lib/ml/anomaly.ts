/**
 * Fuel-level anomaly detection: rolling z-score on first differences.
 * Sudden negative jumps are flagged as theft-like drops; sudden positive
 * jumps as refuels. Includes a seeded synthetic series with known ground truth.
 */
import { gaussian, mulberry32 } from "./prng";

export type TruthEvent = { index: number; kind: "theft" | "refuel"; size: number };
export type FuelSeries = { level: number[]; truth: TruthEvent[]; hoursPerSample: number };

export type FuelOptions = {
  seed: number;
  /** Sensor noise standard deviation in % of tank. */
  noise: number;
  /** Number of injected theft-like drops. */
  thefts: number;
  samples?: number;
};

/**
 * Hourly fuel level (% of tank) over ~14 days. The vehicle drives in daytime
 * hours (consumption ~1–3 %/h), idles at night (tiny drain), refuels when low,
 * and suffers `thefts` sudden drops at seeded random times.
 */
export function generateFuel({ seed, noise, thefts, samples = 336 }: FuelOptions): FuelSeries {
  const rand = mulberry32(seed * 2654435761 + 17);
  // Choose theft times first, spread out and away from the first day (warm-up window).
  const theftAt = new Set<number>();
  let guard = 0;
  while (theftAt.size < thefts && guard++ < 1000) {
    const i = 30 + Math.floor(rand() * (samples - 40));
    let ok = true;
    for (const j of theftAt) if (Math.abs(j - i) < 12) ok = false;
    if (ok) theftAt.add(i);
  }

  const truth: TruthEvent[] = [];
  const clean: number[] = [];
  let lvl = 80;
  for (let i = 0; i < samples; i++) {
    if (i > 0) {
      const hour = i % 24;
      const driving = hour >= 7 && hour <= 19;
      lvl -= driving ? 1 + rand() * 2 : 0.05 + rand() * 0.1;
      if (theftAt.has(i) && lvl > 25) {
        const size = 6 + rand() * 10;
        lvl -= size;
        truth.push({ index: i, kind: "theft", size });
      } else if (lvl < 18 && driving) {
        const before = lvl;
        lvl = 92 + rand() * 6;
        truth.push({ index: i, kind: "refuel", size: lvl - before });
      }
      lvl = Math.max(0, lvl);
    }
    clean.push(lvl);
  }
  const level = clean.map((v) => Math.min(100, Math.max(0, v + gaussian(rand) * noise)));
  return { level, truth, hoursPerSample: 1 };
}

export type Flag = { index: number; kind: "drop" | "refuel"; z: number; diff: number };

/**
 * For each sample i ≥ 1, d[i] = x[i] − x[i−1]. The baseline mean/std come from
 * the previous `window` differences that were NOT themselves flagged (so one
 * refuel does not mask the next anomaly). |z| ≥ threshold → flag.
 * A small std floor avoids infinite z on perfectly smooth data.
 */
export function detectAnomalies(level: number[], window: number, threshold: number, stdFloor = 0.15): { flags: Flag[]; z: (number | null)[] } {
  const flags: Flag[] = [];
  const z: (number | null)[] = level.map(() => null);
  const baseline: number[] = [];
  const minHistory = Math.max(3, Math.floor(window / 2));
  for (let i = 1; i < level.length; i++) {
    const d = level[i] - level[i - 1];
    if (baseline.length >= minHistory) {
      const w = baseline.slice(-window);
      const mean = w.reduce((s, v) => s + v, 0) / w.length;
      const sd = Math.max(stdFloor, Math.sqrt(w.reduce((s, v) => s + (v - mean) ** 2, 0) / w.length));
      const zi = (d - mean) / sd;
      z[i] = zi;
      if (zi <= -threshold) {
        flags.push({ index: i, kind: "drop", z: zi, diff: d });
        continue;
      }
      if (zi >= threshold) {
        flags.push({ index: i, kind: "refuel", z: zi, diff: d });
        continue;
      }
    }
    baseline.push(d);
  }
  return { flags, z };
}

export type Evaluation = {
  tp: number;
  fp: number;
  fn: number;
  precision: number;
  recall: number;
  refuelsFound: number;
  refuelsTotal: number;
  matched: Set<number>;
  missed: TruthEvent[];
};

/** Compare drop flags with injected thefts; a flag within ±tolerance samples counts. */
export function evaluate(flags: Flag[], truth: TruthEvent[], tolerance = 1): Evaluation {
  const thefts = truth.filter((t) => t.kind === "theft");
  const refuels = truth.filter((t) => t.kind === "refuel");
  const drops = flags.filter((f) => f.kind === "drop");
  const used = new Set<number>();
  const matched = new Set<number>();
  for (const f of drops) {
    const hit = thefts.find((t) => !used.has(t.index) && Math.abs(t.index - f.index) <= tolerance);
    if (hit) {
      used.add(hit.index);
      matched.add(f.index);
    }
  }
  const tp = matched.size;
  const fp = drops.length - tp;
  const fn = thefts.length - tp;
  const refuelFlags = flags.filter((f) => f.kind === "refuel");
  const refuelsFound = refuels.filter((r) => refuelFlags.some((f) => Math.abs(f.index - r.index) <= tolerance)).length;
  return {
    tp,
    fp,
    fn,
    precision: tp + fp ? tp / (tp + fp) : 1,
    recall: thefts.length ? tp / thefts.length : 1,
    refuelsFound,
    refuelsTotal: refuels.length,
    matched,
    missed: thefts.filter((t) => !used.has(t.index)),
  };
}
