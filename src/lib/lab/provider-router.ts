/**
 * LLM provider fallback router — pure policy code.
 *
 * Providers are simulated (no network). The retry / backoff / fallback policy
 * is real: given an ordered provider list and each provider's failure mode it
 * produces the exact attempt timeline a request would follow.
 */

export type ProviderId = "openai" | "anthropic" | "gemini";
export type ProviderMode = "healthy" | "rate_limited" | "quota_exhausted" | "model_error" | "down";
export type AttemptOutcome = "ok" | "rate_limited" | "quota_exhausted" | "server_error" | "unreachable";
export type Decision = "served" | "retry" | "fallback" | "give_up";

export const PROVIDER_LABEL: Record<ProviderId, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic Claude",
  gemini: "Google Gemini",
};

export const MODE_LABEL: Record<ProviderMode, string> = {
  healthy: "Healthy",
  rate_limited: "Rate-limited (429)",
  quota_exhausted: "Quota exhausted",
  model_error: "Model error (5xx)",
  down: "Down",
};

export const OUTCOME_CODE: Record<AttemptOutcome, string> = {
  ok: "200",
  rate_limited: "429",
  quota_exhausted: "429 insufficient_quota",
  server_error: "503",
  unreachable: "ECONNREFUSED",
};

/** Whether retrying the *same* provider can help. */
export function isRetryable(o: AttemptOutcome): boolean {
  return o === "rate_limited" || o === "server_error";
}

/** Probability that a single attempt fails, per mode. Intermittent modes are below 1. */
export const FAILURE_RATE: Record<ProviderMode, number> = {
  healthy: 0,
  rate_limited: 0.7,
  quota_exhausted: 1,
  model_error: 0.6,
  down: 1,
};

const FAILURE_OUTCOME: Record<Exclude<ProviderMode, "healthy">, AttemptOutcome> = {
  rate_limited: "rate_limited",
  quota_exhausted: "quota_exhausted",
  model_error: "server_error",
  down: "unreachable",
};

/** Deterministic PRNG (mulberry32). Same seed → same sequence. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Sample one attempt's outcome for a provider in a given mode. */
export function sampleOutcome(mode: ProviderMode, rng: () => number): AttemptOutcome {
  if (mode === "healthy") return "ok";
  const r = rng();
  return r < FAILURE_RATE[mode] ? FAILURE_OUTCOME[mode] : "ok";
}

export type Attempt = {
  n: number;
  provider: ProviderId;
  /** 1-based try count against this provider. */
  providerTry: number;
  outcome: AttemptOutcome;
  /** Wait before the *next* attempt (0 if none or immediate fallback). */
  waitMs: number;
  decision: Decision;
  note: string;
};

export type RouteConfig = {
  order: ProviderId[];
  modes: Record<ProviderId, ProviderMode>;
  /** Retries per provider after the first attempt (retryable errors only). */
  maxRetries: number;
  backoffBaseMs: number;
  backoffCapMs?: number;
};

export type RouteResult = { attempts: Attempt[]; servedBy: ProviderId | null; totalWaitMs: number };

export function backoffMs(base: number, retryIndex: number, cap = 8000): number {
  return Math.min(cap, base * 2 ** retryIndex);
}

/**
 * Route one request. `outcomeFor` defaults to seeded sampling; tests can inject
 * a scripted function to make the timeline exact.
 */
export function routeRequest(
  cfg: RouteConfig,
  rng: () => number,
  outcomeFor: (p: ProviderId, mode: ProviderMode, rng: () => number) => AttemptOutcome = (_p, m, r) => sampleOutcome(m, r),
): RouteResult {
  const attempts: Attempt[] = [];
  let n = 0;
  let totalWaitMs = 0;
  const maxRetries = Math.max(0, Math.floor(cfg.maxRetries));

  for (let pi = 0; pi < cfg.order.length; pi++) {
    const provider = cfg.order[pi];
    const isLast = pi === cfg.order.length - 1;
    for (let t = 0; t <= maxRetries; t++) {
      n += 1;
      const outcome = outcomeFor(provider, cfg.modes[provider], rng);
      if (outcome === "ok") {
        attempts.push({ n, provider, providerTry: t + 1, outcome, waitMs: 0, decision: "served", note: "response returned" });
        return { attempts, servedBy: provider, totalWaitMs };
      }
      const canRetry = isRetryable(outcome) && t < maxRetries;
      if (canRetry) {
        const wait = backoffMs(cfg.backoffBaseMs, t, cfg.backoffCapMs);
        totalWaitMs += wait;
        attempts.push({ n, provider, providerTry: t + 1, outcome, waitMs: wait, decision: "retry", note: `retryable; backoff ${wait} ms then retry ${t + 1}/${maxRetries}` });
        continue;
      }
      const why = isRetryable(outcome) ? `retries exhausted (${maxRetries})` : "non-retryable for this provider";
      attempts.push({
        n,
        provider,
        providerTry: t + 1,
        outcome,
        waitMs: 0,
        decision: isLast ? "give_up" : "fallback",
        note: isLast ? `${why}; no providers left` : `${why}; fall back to ${PROVIDER_LABEL[cfg.order[pi + 1]]}`,
      });
      break;
    }
  }
  return { attempts, servedBy: null, totalWaitMs };
}

export type BurstSummary = { served: Record<ProviderId, number>; failed: number; attempts: number; totalWaitMs: number; results: RouteResult[] };

export function routeBurst(cfg: RouteConfig, count: number, rng: () => number): BurstSummary {
  const served: Record<ProviderId, number> = { openai: 0, anthropic: 0, gemini: 0 };
  let failed = 0;
  let attempts = 0;
  let totalWaitMs = 0;
  const results: RouteResult[] = [];
  for (let i = 0; i < count; i++) {
    const r = routeRequest(cfg, rng);
    results.push(r);
    attempts += r.attempts.length;
    totalWaitMs += r.totalWaitMs;
    if (r.servedBy) served[r.servedBy] += 1;
    else failed += 1;
  }
  return { served, failed, attempts, totalWaitMs, results };
}
