import { describe, it, expect } from "vitest";
import { detectAnomalies, evaluate, generateFuel } from "@/lib/ml/anomaly";

describe("fuel anomaly detector", () => {
  it("flags a sudden drop in a smooth series and nothing else", () => {
    const level = Array.from({ length: 60 }, (_, i) => 90 - i * 0.5);
    for (let i = 40; i < 60; i++) level[i] -= 15;
    const { flags } = detectAnomalies(level, 12, 3);
    expect(flags).toHaveLength(1);
    expect(flags[0]).toMatchObject({ index: 40, kind: "drop" });
  });

  it("classifies positive jumps as refuels, not drops", () => {
    const level = Array.from({ length: 50 }, (_, i) => 60 - i * 0.8);
    for (let i = 30; i < 50; i++) level[i] += 50;
    const { flags } = detectAnomalies(level, 10, 3);
    expect(flags.map((f) => f.kind)).toEqual(["refuel"]);
  });

  it("a higher threshold never produces more flags", () => {
    const s = generateFuel({ seed: 4, noise: 1, thefts: 4 });
    let prev = Infinity;
    for (const z of [2, 3, 4, 5, 6]) {
      const n = detectAnomalies(s.level, 24, z).flags.length;
      expect(n).toBeLessThanOrEqual(prev);
      prev = n;
    }
  });

  it("finds injected thefts in low-noise synthetic data", () => {
    const s = generateFuel({ seed: 11, noise: 0.2, thefts: 4 });
    const thefts = s.truth.filter((t) => t.kind === "theft");
    expect(thefts.length).toBeGreaterThan(0);
    const e = evaluate(detectAnomalies(s.level, 24, 4).flags, s.truth);
    expect(e.recall).toBe(1);
    expect(e.precision).toBe(1);
  });

  it("evaluate counts TP/FP/FN with tolerance", () => {
    const e = evaluate(
      [
        { index: 10, kind: "drop", z: -5, diff: -10 },
        { index: 31, kind: "drop", z: -5, diff: -10 },
        { index: 50, kind: "drop", z: -4, diff: -6 },
      ],
      [
        { index: 10, kind: "theft", size: 10 },
        { index: 30, kind: "theft", size: 10 },
        { index: 70, kind: "theft", size: 10 },
        { index: 90, kind: "refuel", size: 60 },
      ],
    );
    expect([e.tp, e.fp, e.fn]).toEqual([2, 1, 1]);
    expect(e.precision).toBeCloseTo(2 / 3);
    expect(e.recall).toBeCloseTo(2 / 3);
    expect(e.refuelsTotal).toBe(1);
    expect(e.refuelsFound).toBe(0);
  });

  it("is deterministic per seed", () => {
    expect(generateFuel({ seed: 3, noise: 0.5, thefts: 3 })).toEqual(generateFuel({ seed: 3, noise: 0.5, thefts: 3 }));
  });
});
