import { describe, it, expect } from "vitest";
import { averagePrecision, iou, matchAt, prCurve, type Detection, type GroundTruth } from "@/lib/ml/detection";

describe("detection metrics", () => {
  it("computes IoU", () => {
    expect(iou({ x: 0, y: 0, w: 2, h: 2 }, { x: 0, y: 0, w: 2, h: 2 })).toBe(1);
    expect(iou({ x: 0, y: 0, w: 2, h: 2 }, { x: 1, y: 0, w: 2, h: 2 })).toBeCloseTo(1 / 3);
    expect(iou({ x: 0, y: 0, w: 1, h: 1 }, { x: 5, y: 5, w: 1, h: 1 })).toBe(0);
  });

  const gts: GroundTruth[] = [
    { id: "g1", x: 0, y: 0, w: 10, h: 2 },
    { id: "g2", x: 20, y: 0, w: 10, h: 2 },
    { id: "g3", x: 40, y: 0, w: 10, h: 2 },
  ];
  const dets: Detection[] = [
    { id: "d1", x: 0, y: 0, w: 10, h: 2, score: 0.9 }, // TP g1
    { id: "d2", x: 0.2, y: 0, w: 10, h: 2, score: 0.8 }, // duplicate of g1 → FP
    { id: "d3", x: 20, y: 0, w: 10, h: 2, score: 0.6 }, // TP g2
    { id: "d4", x: 70, y: 0, w: 10, h: 2, score: 0.4 }, // FP
  ];

  it("counts TP/FP/FN at a threshold, duplicates as FP", () => {
    const m = matchAt(dets, gts, 0.5);
    expect([m.tp, m.fp, m.fn]).toEqual([2, 1, 1]);
    expect(m.precision).toBeCloseTo(2 / 3);
    expect(m.recall).toBeCloseTo(2 / 3);
    expect(m.missed).toEqual(["g3"]);
    const all = matchAt(dets, gts, 0);
    expect([all.tp, all.fp, all.fn]).toEqual([2, 2, 1]);
    const none = matchAt(dets, gts, 0.95);
    expect([none.tp, none.fp, none.fn, none.precision, none.recall]).toEqual([0, 0, 3, 1, 0]);
  });

  it("builds the PR curve and AP with all-point interpolation", () => {
    const c = prCurve(dets, gts);
    expect(c.map((p) => [p.precision, p.recall])).toEqual([
      [1, 1 / 3],
      [0.5, 1 / 3],
      [2 / 3, 2 / 3],
      [0.5, 2 / 3],
    ]);
    // envelope: recall 0→1/3 at p=1, 1/3→2/3 at p=2/3 → 1/3 + 2/9
    expect(averagePrecision(c)).toBeCloseTo(1 / 3 + 2 / 9);
  });

  it("perfect detections give AP = 1", () => {
    const perfect = gts.map((g, i) => ({ ...g, id: `p${i}`, score: 0.9 - i * 0.1 }));
    expect(averagePrecision(prCurve(perfect, gts))).toBeCloseTo(1);
  });
});
