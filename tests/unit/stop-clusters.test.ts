import { describe, expect, it } from "vitest";
import { clusterStops } from "@/lib/ml/stop-clusters";

describe("synthetic stop clustering", () => {
  const positions = [
    { x: 3, y: 2 }, { x: 5, y: 2 }, { x: 4, y: 2 },
    { x: 24, y: 2 }, { x: 26, y: 2 }, { x: 25, y: 2 },
    { x: 60, y: 2 },
  ];

  it("computes centroids for density groups and excludes isolated samples", () => {
    const result = clusterStops(positions, 3, 3);
    expect(result.stops).toEqual([{ x: 4, y: 2, count: 3 }, { x: 25, y: 2, count: 3 }]);
    expect(result.labels.at(-1)).toBe(-1);
  });

  it("admits a border sample first visited as noise", () => {
    const result = clusterStops([
      { x: 0, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }, { x: 4, y: 0 },
    ], 2, 3);
    expect(result.labels).toEqual([0, 0, 0, 0]);
  });
});
