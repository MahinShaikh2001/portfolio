import { describe, expect, it } from "vitest";
import { applyJobAction, initialJob, jobActions } from "@/lib/lab/repair-workflow";
import { enrolled, featureSimilarity, probes } from "@/lib/ml/feature-match";

describe("repair workflow", () => {
  it("keeps the original state when the invoice is requested early", () => {
    const job = applyJobAction(initialJob, "invoice");
    expect(job.step).toBe(0);
    expect(job.events[0].outcome).toBe("blocked");
  });

  it("allows the full handoff and leaves the state unchanged on a duplicate invoice", () => {
    const completed = jobActions.reduce((job, action) => applyJobAction(job, action.id), initialJob);
    expect(completed.step).toBe(jobActions.length);
    const duplicate = applyJobAction(completed, "invoice");
    expect(duplicate.step).toBe(completed.step);
    expect(duplicate.events.at(-1)?.outcome).toBe("duplicate");
  });
});

describe("synthetic feature matching", () => {
  it("puts the similar and dissimilar probes on opposite sides of the threshold", () => {
    expect(featureSimilarity(enrolled, probes.similar)).toBeGreaterThan(0.85);
    expect(featureSimilarity(enrolled, probes.different)).toBeLessThan(0.85);
    expect(featureSimilarity(enrolled, enrolled)).toBeCloseTo(1);
  });
});
