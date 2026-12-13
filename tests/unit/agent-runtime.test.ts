import { describe, it, expect } from "vitest";
import { initialLedger, parseIntent, runPipeline, validateArgs, TOOLS, authorize } from "@/lib/lab/agent-runtime";

const stage = (run: ReturnType<typeof runPipeline>, id: string) => run.stages.find((s) => s.id === id)!;

describe("agent runtime", () => {
  it("parses intents with local rules", () => {
    expect(parseIntent("Mark invoice INV-1042 as paid")).toMatchObject({ intent: "mark_invoice_paid", args: { invoice_id: "INV-1042" } });
    expect(parseIntent("Refund 9,000 on INV-1007")).toMatchObject({ intent: "refund_invoice", args: { invoice_id: "INV-1007", amount: 9000 } });
    expect(parseIntent("Send reminder for overdue invoices")).toMatchObject({ intent: "send_reminders", args: { scope: "all_overdue" } });
    expect(parseIntent("what's the weather")).toBeNull();
  });

  it("marks an open invoice paid for an accountant and updates the ledger", () => {
    const run = runPipeline("Mark invoice INV-1042 as paid", "accountant", initialLedger());
    expect(run.ok).toBe(true);
    expect(run.ledger.invoices.find((i) => i.id === "INV-1042")!.status).toBe("paid");
    expect(run.stages.every((s) => s.status === "pass")).toBe(true);
  });

  it("refuses to pay an already-paid invoice (state check)", () => {
    const run = runPipeline("Mark invoice INV-1007 as paid", "admin", initialLedger());
    expect(run.ok).toBe(false);
    expect(stage(run, "execute").status).toBe("fail");
  });

  it("blocks viewers at authorization and leaves state untouched", () => {
    const ledger = initialLedger();
    const run = runPipeline("Mark invoice INV-1042 as paid", "viewer", ledger);
    expect(stage(run, "authorize").status).toBe("fail");
    expect(stage(run, "execute").status).toBe("skip");
    expect(run.ledger).toBe(ledger);
  });

  it("enforces the accountant refund limit", () => {
    expect(authorize("accountant", TOOLS.refund_invoice, { invoice_id: "INV-1007", amount: 9000 }).ok).toBe(false);
    expect(runPipeline("Refund 9,000 on INV-1007", "admin", initialLedger()).ok).toBe(true);
  });

  it("fails schema validation on a missing argument", () => {
    const run = runPipeline("Refund INV-1007", "admin", initialLedger());
    expect(stage(run, "validate").status).toBe("fail");
    expect(validateArgs(TOOLS.refund_invoice, { invoice_id: "INV-1007" })).toEqual([{ field: "amount", message: "is required" }]);
    expect(validateArgs(TOOLS.mark_invoice_paid, { invoice_id: "1042", extra: 1 }).map((e) => e.field)).toEqual(["invoice_id", "extra"]);
  });

  it("rejects intents with no registered tool", () => {
    const run = runPipeline("Wire 5,000 to vendor account", "admin", initialLedger());
    expect(stage(run, "tool").status).toBe("fail");
  });

  it("will not delete a customer with unpaid invoices", () => {
    expect(runPipeline("Delete customer Acme", "admin", initialLedger()).ok).toBe(false);
    expect(runPipeline("Delete customer Larkspur Studio", "admin", initialLedger()).ok).toBe(true);
  });
});
