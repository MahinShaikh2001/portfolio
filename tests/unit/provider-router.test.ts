import { describe, it, expect } from "vitest";
import { routeRequest, routeBurst, mulberry32, backoffMs, type RouteConfig, type AttemptOutcome } from "@/lib/lab/provider-router";

const base: RouteConfig = {
  order: ["openai", "anthropic", "gemini"],
  modes: { openai: "healthy", anthropic: "healthy", gemini: "healthy" },
  maxRetries: 2,
  backoffBaseMs: 200,
};

describe("provider router", () => {
  it("serves from the first healthy provider in one attempt", () => {
    const r = routeRequest(base, mulberry32(1));
    expect(r.servedBy).toBe("openai");
    expect(r.attempts).toHaveLength(1);
  });

  it("falls back immediately on quota exhaustion (non-retryable)", () => {
    const r = routeRequest({ ...base, modes: { ...base.modes, openai: "quota_exhausted" } }, mulberry32(1));
    expect(r.attempts.map((a) => a.decision)).toEqual(["fallback", "served"]);
    expect(r.servedBy).toBe("anthropic");
  });

  it("retries a retryable error with exponential backoff, then falls back", () => {
    const script: AttemptOutcome[] = ["rate_limited", "rate_limited", "rate_limited", "ok"];
    let i = 0;
    const r = routeRequest(base, mulberry32(1), () => script[i++]);
    expect(r.attempts.map((a) => [a.provider, a.decision, a.waitMs])).toEqual([
      ["openai", "retry", 200],
      ["openai", "retry", 400],
      ["openai", "fallback", 0],
      ["anthropic", "served", 0],
    ]);
    expect(r.totalWaitMs).toBe(600);
  });

  it("gives up when every provider fails", () => {
    const r = routeRequest({ ...base, modes: { openai: "down", anthropic: "quota_exhausted", gemini: "down" } }, mulberry32(1));
    expect(r.servedBy).toBeNull();
    expect(r.attempts.at(-1)!.decision).toBe("give_up");
    expect(r.attempts).toHaveLength(3);
  });

  it("is deterministic for a seed and caps backoff", () => {
    const cfg: RouteConfig = { ...base, modes: { openai: "rate_limited", anthropic: "model_error", gemini: "healthy" } };
    expect(routeBurst(cfg, 20, mulberry32(42))).toEqual(routeBurst(cfg, 20, mulberry32(42)));
    const b = routeBurst(cfg, 20, mulberry32(42));
    expect(b.served.openai + b.served.anthropic + b.served.gemini + b.failed).toBe(20);
    expect(b.failed).toBe(0);
    expect(backoffMs(1000, 10)).toBe(8000);
  });
});
