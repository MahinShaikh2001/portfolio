import { describe, expect, it } from "vitest";
import { HOG_BIN_ANGLE, HOG_BINS, HOG_SIDE, extractHog, makeHogImage } from "@/lib/ml/hog";

describe("histogram of oriented gradients", () => {
  it("returns a zero descriptor for a flat image", () => {
    const result = extractHog(makeHogImage(30, "edge", 0));
    expect(result.cells).toHaveLength(HOG_SIDE ** 2);
    expect(result.descriptor).toHaveLength((HOG_SIDE - 1) ** 2 * 4 * HOG_BINS);
    expect(result.descriptor.every((value) => value === 0)).toBe(true);
  });

  it("moves the dominant gradient as a synthetic edge rotates", () => {
    const horizontal = extractHog(makeHogImage(0, "edge", 1));
    const steep = extractHog(makeHogImage(100, "edge", 1));
    const dominant = (votes: Float64Array) => votes.indexOf(Math.max(...votes)) * HOG_BIN_ANGLE;
    expect(dominant(horizontal.totals)).toBe(0);
    expect(dominant(steep.totals)).toBe(100);
  });

  it("keeps the L2-Hys descriptor close when only contrast changes", () => {
    const high = extractHog(makeHogImage(55, "stripes", 1));
    const low = extractHog(makeHogImage(55, "stripes", 0.4));
    expect(Math.max(...high.descriptor.map((value, i) => Math.abs(value - low.descriptor[i])))).toBeLessThan(0.001);
  });
});
