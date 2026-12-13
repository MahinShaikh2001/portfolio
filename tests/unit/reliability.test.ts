import { describe, it, expect } from "vitest";
import { initialRuntime, processEvent, type RuntimeEvent } from "@/lib/lab/reliability";

const cfg = { maxRetries: 3, backoffBaseMs: 100 };
const webhook: RuntimeEvent = { eventId: "evt_1", source: "webhook", actor: { id: "payments", role: "system" }, action: "payment.succeeded", args: { job_id: "J-201", amount: 80 } };

describe("reliability runtime", () => {
  it("drops a duplicate event without side effects", () => {
    const a = processEvent(initialRuntime(), webhook, cfg);
    expect(a.outcome).toBe("executed");
    const b = processEvent(a.state, webhook, cfg);
    expect(b.outcome).toBe("dropped");
    expect(b.guards[0]).toMatchObject({ id: "dedup", status: "block" });
    expect(b.state).toBe(a.state);
  });

  it("executes an idempotent action exactly once", () => {
    const mk = (id: string): RuntimeEvent => ({ eventId: id, source: "agent", actor: { id: "assistant", role: "assistant" }, action: "charge_deposit", args: { job_id: "J-202", amount: 80 }, idempotencyKey: "idem-1" });
    const a = processEvent(initialRuntime(), mk("e1"), cfg);
    const b = processEvent(a.state, mk("e2"), cfg);
    const c = processEvent(b.state, mk("e3"), cfg);
    expect([a.outcome, b.outcome, c.outcome]).toEqual(["executed", "replayed", "replayed"]);
    expect(c.state.jobs.find((j) => j.id === "J-202")!.charges).toBe(1);
  });

  it("retries a flaky dependency and succeeds within the limit", () => {
    const ev: RuntimeEvent = { eventId: "e9", source: "agent", actor: { id: "assistant", role: "assistant" }, action: "schedule_job", args: { job_id: "J-201", slot: "Tue 10:00" }, dependencyFailures: 2 };
    const r = processEvent(initialRuntime(), ev, cfg);
    expect(r.outcome).toBe("executed");
    expect(r.attempts.map((a) => [a.ok, a.waitMs])).toEqual([[false, 100], [false, 200], [true, 0]]);
  });

  it("stops retrying at max and changes no state", () => {
    const ev: RuntimeEvent = { eventId: "e10", source: "agent", actor: { id: "assistant", role: "assistant" }, action: "schedule_job", args: { job_id: "J-201", slot: "Tue 10:00" }, dependencyFailures: 5 };
    const r = processEvent(initialRuntime(), { ...ev }, { maxRetries: 2, backoffBaseMs: 100 });
    expect(r.outcome).toBe("failed");
    expect(r.attempts).toHaveLength(3);
    expect(r.state.jobs.find((j) => j.id === "J-201")!.status).toBe("requested");
  });

  it("blocks malformed and unauthorized calls", () => {
    const bad = processEvent(initialRuntime(), { eventId: "m", source: "agent", actor: { id: "assistant", role: "assistant" }, action: "schedule_job", args: { job_id: 42, slot: "tomorrow-ish" } }, cfg);
    expect(bad.guards.find((g) => g.id === "schema")!.status).toBe("block");
    const unauth = processEvent(initialRuntime(), { eventId: "u", source: "agent", actor: { id: "assistant", role: "assistant" }, action: "refund_payment", args: { job_id: "J-203", amount: 80 } }, cfg);
    expect(unauth.guards.find((g) => g.id === "authz")!.status).toBe("block");
  });

  it("blocks state-inconsistent actions", () => {
    const r = processEvent(initialRuntime(), { eventId: "s", source: "agent", actor: { id: "staff", role: "staff" }, action: "schedule_job", args: { job_id: "J-203", slot: "Mon 09:00" } }, cfg);
    expect(r.guards.find((g) => g.id === "state")!.status).toBe("block");
  });
});
