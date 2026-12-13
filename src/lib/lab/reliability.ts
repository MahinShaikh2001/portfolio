/**
 * Miniature reliability runtime — pure, synchronous, deterministic.
 *
 * Every event passes through the same ordered guards:
 *   dedup store → schema validator → authorization → idempotency ledger →
 *   state consistency → execution (with retry + exponential backoff).
 * A guard either passes, blocks (the event stops there) or is skipped
 * (not applicable / not reached). State is never mutated in place.
 */

export type GuardId = "dedup" | "schema" | "authz" | "idempotency" | "state" | "retry";
export type GuardStatus = "pass" | "block" | "skip";
export type GuardResult = { id: GuardId; status: GuardStatus; detail: string };

export const GUARDS: { id: GuardId; label: string }[] = [
  { id: "dedup", label: "Dedup store" },
  { id: "schema", label: "Schema validator" },
  { id: "authz", label: "Authorization" },
  { id: "idempotency", label: "Idempotency ledger" },
  { id: "state", label: "State consistency" },
  { id: "retry", label: "Retry with backoff" },
];

export type Actor = { id: string; role: "assistant" | "staff" | "system" };

export type JobStatus = "requested" | "scheduled" | "completed";
export type Job = { id: string; customer: string; status: JobStatus; slot: string | null; depositPaid: boolean; charges: number };

export type RuntimeEvent = {
  /** Delivery id from the sender; used by the dedup store. */
  eventId: string;
  source: "webhook" | "agent";
  actor: Actor;
  action: string;
  args: unknown;
  idempotencyKey?: string;
  /** How many times the downstream dependency fails before succeeding. */
  dependencyFailures?: number;
};

export type LedgerEntry = { key: string; result: string };

export type RuntimeState = {
  seenEventIds: string[];
  idempotency: LedgerEntry[];
  jobs: Job[];
};

export type RuntimeConfig = { maxRetries: number; backoffBaseMs: number };

export type ProcessOutcome = "executed" | "dropped" | "rejected" | "replayed" | "failed";

export type ProcessResult = {
  state: RuntimeState;
  guards: GuardResult[];
  outcome: ProcessOutcome;
  message: string;
  /** Execution attempts made against the dependency (0 if not reached). */
  attempts: { n: number; ok: boolean; waitMs: number }[];
};

export function initialRuntime(): RuntimeState {
  return {
    seenEventIds: [],
    idempotency: [],
    jobs: [
      { id: "J-201", customer: "Wren Lettings", status: "requested", slot: null, depositPaid: false, charges: 0 },
      { id: "J-202", customer: "Harbour Flats", status: "requested", slot: null, depositPaid: false, charges: 0 },
      { id: "J-203", customer: "Copse Lane Ltd", status: "completed", slot: "Mon 09:00", depositPaid: true, charges: 1 },
    ],
  };
}

type Schema = Record<string, { type: "string" | "number"; pattern?: RegExp; min?: number }>;

export const ACTIONS: Record<string, { schema: Schema; roles: Actor["role"][]; description: string }> = {
  "payment.succeeded": {
    schema: { job_id: { type: "string", pattern: /^J-\d{3}$/ }, amount: { type: "number", min: 1 } },
    roles: ["system"],
    description: "Payment provider webhook: deposit captured",
  },
  schedule_job: {
    schema: { job_id: { type: "string", pattern: /^J-\d{3}$/ }, slot: { type: "string", pattern: /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d{2}:\d{2}$/ } },
    roles: ["assistant", "staff"],
    description: "Book a job into a calendar slot (calls calendar dependency)",
  },
  charge_deposit: {
    schema: { job_id: { type: "string", pattern: /^J-\d{3}$/ }, amount: { type: "number", min: 1 } },
    roles: ["assistant", "staff"],
    description: "Charge the customer's deposit (must happen once)",
  },
  refund_payment: {
    schema: { job_id: { type: "string", pattern: /^J-\d{3}$/ }, amount: { type: "number", min: 1 } },
    roles: ["staff"],
    description: "Refund money — staff only",
  },
};

export function validateSchema(schema: Schema, args: unknown): string[] {
  if (typeof args !== "object" || args === null || Array.isArray(args)) return ["arguments must be an object"];
  const a = args as Record<string, unknown>;
  const errs: string[] = [];
  for (const [k, s] of Object.entries(schema)) {
    const v = a[k];
    if (v === undefined) {
      errs.push(`${k} is required`);
      continue;
    }
    if (typeof v !== s.type) {
      errs.push(`${k} must be ${s.type}, got ${typeof v}`);
      continue;
    }
    if (s.pattern && typeof v === "string" && !s.pattern.test(v)) errs.push(`${k} "${v}" does not match ${s.pattern}`);
    if (s.min !== undefined && typeof v === "number" && v < s.min) errs.push(`${k} must be ≥ ${s.min}`);
  }
  for (const k of Object.keys(a)) if (!(k in schema)) errs.push(`${k} is not allowed`);
  return errs;
}

export function backoff(base: number, retryIndex: number): number {
  return base * 2 ** retryIndex;
}

function checkState(jobs: Job[], action: string, args: Record<string, unknown>): string | null {
  const job = jobs.find((j) => j.id === args.job_id);
  if (!job) return `job ${String(args.job_id)} does not exist`;
  if (action === "payment.succeeded" && job.depositPaid) return `${job.id} deposit already recorded`;
  if (action === "charge_deposit" && job.depositPaid) return `${job.id} deposit already captured`;
  if (action === "schedule_job" && job.status === "completed") return `${job.id} is completed; cannot reschedule`;
  if (action === "refund_payment" && !job.depositPaid) return `${job.id} has nothing to refund`;
  return null;
}

function apply(jobs: Job[], action: string, args: Record<string, unknown>): { jobs: Job[]; message: string } {
  const next = jobs.map((j) => ({ ...j }));
  const job = next.find((j) => j.id === args.job_id)!;
  switch (action) {
    case "payment.succeeded":
      job.depositPaid = true;
      return { jobs: next, message: `${job.id} deposit recorded from webhook` };
    case "schedule_job":
      job.status = "scheduled";
      job.slot = String(args.slot);
      return { jobs: next, message: `${job.id} scheduled for ${job.slot}` };
    case "charge_deposit":
      job.depositPaid = true;
      job.charges += 1;
      return { jobs: next, message: `${job.id} deposit charged (${String(args.amount)})` };
    case "refund_payment":
      job.depositPaid = false;
      return { jobs: next, message: `${job.id} refunded` };
    default:
      return { jobs: next, message: "no-op" };
  }
}

/** Process one event through every guard. Pure: returns a new state. */
export function processEvent(state: RuntimeState, ev: RuntimeEvent, cfg: RuntimeConfig): ProcessResult {
  const guards: GuardResult[] = [];
  const rest = (from: number, detail = "not reached") => {
    for (let i = from; i < GUARDS.length; i++) guards.push({ id: GUARDS[i].id, status: "skip", detail });
  };
  const done = (outcome: ProcessOutcome, message: string, next: RuntimeState, attempts: ProcessResult["attempts"] = []): ProcessResult => ({
    state: next,
    guards,
    outcome,
    message,
    attempts,
  });

  // 1. Dedup store — same delivery id is dropped, no side effects at all.
  if (state.seenEventIds.includes(ev.eventId)) {
    guards.push({ id: "dedup", status: "block", detail: `${ev.eventId} already processed` });
    rest(1);
    return done("dropped", `Duplicate delivery ${ev.eventId} dropped`, state);
  }
  guards.push({ id: "dedup", status: "pass", detail: `${ev.eventId} is new` });
  // Record the id once it has been seen, whatever happens next: a redelivery of a rejected event is still a duplicate.
  const seen: RuntimeState = { ...state, seenEventIds: [...state.seenEventIds, ev.eventId] };

  // 2. Schema
  const spec = ACTIONS[ev.action];
  if (!spec) {
    guards.push({ id: "schema", status: "block", detail: `unknown action "${ev.action}"` });
    rest(2);
    return done("rejected", `Unknown action ${ev.action}`, seen);
  }
  const errs = validateSchema(spec.schema, ev.args);
  if (errs.length) {
    guards.push({ id: "schema", status: "block", detail: errs.join("; ") });
    rest(2);
    return done("rejected", `Malformed ${ev.action}: ${errs.join("; ")}`, seen);
  }
  guards.push({ id: "schema", status: "pass", detail: "arguments valid" });
  const args = ev.args as Record<string, unknown>;

  // 3. Authorization
  if (!spec.roles.includes(ev.actor.role)) {
    guards.push({ id: "authz", status: "block", detail: `${ev.actor.role} "${ev.actor.id}" may not ${ev.action} (needs ${spec.roles.join("/")})` });
    rest(3);
    return done("rejected", `Unauthorized ${ev.action} by ${ev.actor.id}`, seen);
  }
  guards.push({ id: "authz", status: "pass", detail: `${ev.actor.role} allowed` });

  // 4. Idempotency ledger
  if (ev.idempotencyKey) {
    const prior = seen.idempotency.find((e) => e.key === ev.idempotencyKey);
    if (prior) {
      guards.push({ id: "idempotency", status: "block", detail: `key ${ev.idempotencyKey} seen; returning stored result` });
      rest(4, "not executed again");
      return done("replayed", `Replayed stored result: ${prior.result}`, seen);
    }
    guards.push({ id: "idempotency", status: "pass", detail: `key ${ev.idempotencyKey} is new` });
  } else {
    guards.push({ id: "idempotency", status: "skip", detail: "no idempotency key supplied" });
  }

  // 5. State consistency
  const conflict = checkState(seen.jobs, ev.action, args);
  if (conflict) {
    guards.push({ id: "state", status: "block", detail: conflict });
    rest(5);
    return done("rejected", `State check failed: ${conflict}`, seen);
  }
  guards.push({ id: "state", status: "pass", detail: "pre-conditions hold" });

  // 6. Execute with retry + backoff against the (simulated) dependency.
  const failures = Math.max(0, ev.dependencyFailures ?? 0);
  const maxRetries = Math.max(0, Math.floor(cfg.maxRetries));
  const attempts: ProcessResult["attempts"] = [];
  for (let t = 0; t <= maxRetries; t++) {
    const ok = t >= failures;
    const waitMs = !ok && t < maxRetries ? backoff(cfg.backoffBaseMs, t) : 0;
    attempts.push({ n: t + 1, ok, waitMs });
    if (ok) {
      const { jobs, message } = apply(seen.jobs, ev.action, args);
      const idempotency = ev.idempotencyKey ? [...seen.idempotency, { key: ev.idempotencyKey, result: message }] : seen.idempotency;
      guards.push({
        id: "retry",
        status: "pass",
        detail: t === 0 ? "succeeded first try" : `succeeded on attempt ${t + 1} after ${t} retr${t === 1 ? "y" : "ies"}`,
      });
      return done("executed", message, { ...seen, jobs, idempotency }, attempts);
    }
  }
  guards.push({ id: "retry", status: "block", detail: `dependency failed ${attempts.length} time(s); retries stopped at max ${maxRetries}` });
  return done("failed", `Gave up after ${attempts.length} attempt(s); no state changed`, seen, attempts);
}
