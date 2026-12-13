import type { Detection, GroundTruth } from "./detection";

/* ───────────── Synthetic plans (units ≈ 10 cm; plan is 100 × 64) ───────────── */

export const PW = 100;
export const PH = 64;
export type Rect = [number, number, number, number];
export type Plan = { walls: GroundTruth[]; rooms: { name: string; x: number; y: number }[]; furniture: Rect[] };

const toGT = (r: Rect[], p: string): GroundTruth[] => r.map(([x, y, w, h], i) => ({ id: `${p}${i + 1}`, x, y, w, h }));

export const PLAN_A: Plan = {
  walls: toGT(
    [
      [0, 0, 100, 1.5],
      [0, 62.5, 100, 1.5],
      [0, 0, 1.5, 64],
      [98.5, 0, 1.5, 64],
      [39.25, 1.5, 1.5, 36.5],
      [1.5, 37.25, 26.5, 1.5],
      [34, 37.25, 36, 1.5],
      [69.25, 38, 1.5, 24.5],
      [69.25, 1.5, 1.5, 22.5],
      [76, 23.25, 22.5, 1.5],
      [54.25, 38.75, 1.5, 23.75],
      [81.25, 38.75, 1.5, 12],
      [76, 37.25, 22.5, 1.5],
      [19.25, 38.75, 1.5, 16],
    ],
    "W",
  ),
  rooms: [
    { name: "Bedroom 1", x: 20, y: 19 },
    { name: "Living", x: 54, y: 19 },
    { name: "Study", x: 84, y: 12 },
    { name: "Hall", x: 87, y: 31 },
    { name: "Bedroom 2", x: 10, y: 59 },
    { name: "Dining", x: 37, y: 58 },
    { name: "Bath", x: 62, y: 58 },
    { name: "Kitchen", x: 90, y: 47 },
  ],
  furniture: [
    [45, 48, 8, 5],
    [3, 45, 6.4, 10],
    [88, 55, 9, 6],
    [58, 8, 6, 10],
    [6, 6, 12, 8],
  ],
};

export const PLAN_B: Plan = {
  walls: toGT(
    [
      [0, 0, 100, 1.5],
      [0, 62.5, 100, 1.5],
      [0, 0, 1.5, 64],
      [98.5, 0, 1.5, 64],
      [49.25, 1.5, 1.5, 22],
      [49.25, 30, 1.5, 32.5],
      [1.5, 29.25, 40, 1.5],
      [50.75, 39.25, 30, 1.5],
      [74.25, 40.75, 1.5, 21.75],
    ],
    "B",
  ),
  rooms: [
    { name: "Office", x: 24, y: 15 },
    { name: "Open plan", x: 75, y: 20 },
    { name: "Meeting", x: 24, y: 47 },
    { name: "Store", x: 62, y: 52 },
    { name: "WC", x: 87, y: 52 },
  ],
  furniture: [
    [10, 40, 20, 10],
    [60, 8, 30, 4],
    [60, 20, 30, 4],
  ],
};

/**
 * PRECOMPUTED example detections for plan A: hand-written to mimic a wall
 * detector's typical output (good boxes, a duplicate, a badly localised box,
 * furniture mistaken for walls, and one miss). Not produced by a model here.
 */
export const DETECTIONS: Detection[] = (
  [
    [0.3, 0.1, 99.4, 1.6, 0.97],
    [0, 62.4, 99.5, 1.5, 0.95],
    [0.1, 0.4, 1.5, 63.2, 0.93],
    [98.4, 0.2, 1.6, 63.5, 0.91],
    [39.4, 1.8, 1.5, 35.9, 0.88],
    [34.5, 37.3, 35.2, 1.5, 0.86],
    [69.2, 38.3, 1.6, 23.9, 0.83],
    [1.8, 37.4, 25.4, 1.5, 0.79],
    [76.6, 23.2, 21.6, 1.6, 0.74],
    [0, 0.2, 60, 1.5, 0.71],
    [45, 48, 8, 1.4, 0.66],
    [53.4, 40, 1.5, 22, 0.61],
    [70.8, 37.4, 27.5, 1.5, 0.57],
    [19.3, 39, 1.4, 15.6, 0.52],
    [8, 45, 1.4, 10, 0.47],
    [69.3, 2, 1.5, 21.8, 0.42],
    [28, 36, 6, 1.4, 0.36],
    [81.4, 39, 1.4, 11, 0.31],
    [60, 10, 1.4, 8, 0.22],
    [88, 55, 9, 1.3, 0.14],
  ] as const
).map(([x, y, w, h, score], i) => ({ id: `D${i + 1}`, x, y, w, h, score }));
