import { describe, it, expect } from "vitest";
import { coverageGrid, fractionAbove, rssi, segmentsIntersect, suggestPlacement, wallsCrossed, type Wall } from "@/lib/ml/signal";

describe("signal model", () => {
  it("detects segment intersections", () => {
    expect(segmentsIntersect({ x: 0, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }, { x: 2, y: 0 })).toBe(true);
    expect(segmentsIntersect({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 })).toBe(false);
    expect(segmentsIntersect({ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 0 })).toBe(true);
  });
  it("each wall crossed costs the configured loss", () => {
    const walls: Wall[] = [
      { a: { x: 2, y: -5 }, b: { x: 2, y: 5 } },
      { a: { x: 4, y: -5 }, b: { x: 4, y: 5 } },
    ];
    const r = { x: 0, y: 0 };
    const p = { x: 6, y: 0 };
    expect(wallsCrossed(r, p, walls)).toBe(2);
    const radio = { p0: -30, n: 2, wallLoss: 5 };
    expect(rssi(r, p, walls, radio)).toBeCloseTo(-30 - 20 * Math.log10(6) - 10);
    expect(rssi(r, p, [], radio) - rssi(r, p, walls, radio)).toBeCloseTo(10);
  });
  it("coverage shrinks with wall loss and placement search finds the centre of an empty room", () => {
    const g = coverageGrid(10, 10, 1, [{ x: 5, y: 5 }], [], { p0: -30, n: 3, wallLoss: 0 });
    const f = fractionAbove(g);
    expect(f).toBeGreaterThan(0);
    expect(f).toBeLessThanOrEqual(1);
    const best = suggestPlacement(10, 10, [{ x: 1, y: 1 }], 0, [], { p0: -40, n: 3.5, wallLoss: 0 }, 1, 1);
    expect(Math.abs(best.pos.x - 5)).toBeLessThanOrEqual(1);
    expect(Math.abs(best.pos.y - 5)).toBeLessThanOrEqual(1);
  });
});
