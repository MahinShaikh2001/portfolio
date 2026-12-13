/**
 * Agentic action simulator — pure runtime.
 *
 * The "intent" stage is a small set of local regex rules (clearly not an LLM).
 * Everything after it is real code: tool lookup, argument schema validation,
 * role-based authorization, state pre-conditions and execution against an
 * in-memory invoice table. The proposer (parser) never executes anything;
 * only the runtime does, after every guard has passed.
 */

export type Role = "viewer" | "accountant" | "admin";
export type InvoiceStatus = "open" | "overdue" | "paid" | "refunded";

export type Invoice = {
  id: string;
  customer: string;
  amount: number;
  status: InvoiceStatus;
  refunded: number;
  remindersSent: number;
};

export type Customer = { id: string; name: string; active: boolean };

export type Ledger = { invoices: Invoice[]; customers: Customer[] };

export type ArgSpec = {
  type: "string" | "number";
  required: boolean;
  pattern?: RegExp;
  min?: number;
  enum?: string[];
  description: string;
};

export type ToolName = "list_overdue" | "mark_invoice_paid" | "send_reminders" | "refund_invoice" | "delete_customer";

export type ToolSpec = {
  name: ToolName;
  description: string;
  args: Record<string, ArgSpec>;
  /** Roles allowed to call this tool at all. */
  roles: Role[];
  mutates: boolean;
};

/** Accountants may refund up to this amount; larger refunds need an admin. */
export const ACCOUNTANT_REFUND_LIMIT = 5000;

export const TOOLS: Record<ToolName, ToolSpec> = {
  list_overdue: {
    name: "list_overdue",
    description: "List overdue invoices.",
    args: {},
    roles: ["viewer", "accountant", "admin"],
    mutates: false,
  },
  mark_invoice_paid: {
    name: "mark_invoice_paid",
    description: "Record full payment of an invoice.",
    args: { invoice_id: { type: "string", required: true, pattern: /^INV-\d{4}$/, description: "Invoice id, e.g. INV-1042" } },
    roles: ["accountant", "admin"],
    mutates: true,
  },
  send_reminders: {
    name: "send_reminders",
    description: "Send payment reminders for overdue invoices, or for one invoice.",
    args: {
      scope: { type: "string", required: true, enum: ["all_overdue", "single"], description: "all_overdue | single" },
      invoice_id: { type: "string", required: false, pattern: /^INV-\d{4}$/, description: "Required when scope is single" },
    },
    roles: ["accountant", "admin"],
    mutates: true,
  },
  refund_invoice: {
    name: "refund_invoice",
    description: "Refund part or all of a paid invoice.",
    args: {
      invoice_id: { type: "string", required: true, pattern: /^INV-\d{4}$/, description: "Invoice id" },
      amount: { type: "number", required: true, min: 0.01, description: "Refund amount" },
    },
    roles: ["accountant", "admin"],
    mutates: true,
  },
  delete_customer: {
    name: "delete_customer",
    description: "Deactivate a customer record.",
    args: { customer: { type: "string", required: true, description: "Customer name" } },
    roles: ["admin"],
    mutates: true,
  },
};

export function initialLedger(): Ledger {
  return {
    invoices: [
      { id: "INV-1007", customer: "Acme Freight", amount: 12400, status: "paid", refunded: 0, remindersSent: 0 },
      { id: "INV-1019", customer: "Northwind Cafes", amount: 860, status: "overdue", refunded: 0, remindersSent: 1 },
      { id: "INV-1031", customer: "Larkspur Studio", amount: 2150, status: "paid", refunded: 0, remindersSent: 0 },
      { id: "INV-1042", customer: "Acme Freight", amount: 3290, status: "open", refunded: 0, remindersSent: 0 },
      { id: "INV-1055", customer: "Bramble & Oak", amount: 540, status: "overdue", refunded: 0, remindersSent: 0 },
      { id: "INV-1063", customer: "Northwind Cafes", amount: 1775, status: "open", refunded: 0, remindersSent: 0 },
    ],
    customers: [
      { id: "C-01", name: "Acme Freight", active: true },
      { id: "C-02", name: "Northwind Cafes", active: true },
      { id: "C-03", name: "Larkspur Studio", active: true },
      { id: "C-04", name: "Bramble & Oak", active: true },
    ],
  };
}

export type StageId = "input" | "intent" | "context" | "tool" | "args" | "validate" | "authorize" | "execute" | "output";

export const STAGES: { id: StageId; label: string }[] = [
  { id: "input", label: "Input" },
  { id: "intent", label: "Intent" },
  { id: "context", label: "Context" },
  { id: "tool", label: "Tool selection" },
  { id: "args", label: "Arguments" },
  { id: "validate", label: "Schema validation" },
  { id: "authorize", label: "Authorization" },
  { id: "execute", label: "Execution" },
  { id: "output", label: "Output" },
];

export type StageStatus = "pass" | "fail" | "skip";
export type StageResult = { id: StageId; status: StageStatus; detail: string };

export type ParsedIntent = { intent: string; rule: string; args: Record<string, unknown> };

function parseAmount(s: string): number | undefined {
  const m = s.match(/(?:refund|amount|of)\s*(?:[$€£])?\s*([\d][\d,]*(?:\.\d+)?)/i);
  if (!m) return undefined;
  const n = Number(m[1].replace(/,/g, ""));
  return Number.isFinite(n) ? n : undefined;
}

function findInvoiceId(s: string): string | undefined {
  const m = s.match(/\binv[-\s]?(\d+)\b/i);
  return m ? `INV-${m[1]}` : undefined;
}

/**
 * Local rule-based intent parser. Each rule is a regex; the first match wins.
 * Returns null if no rule matches.
 */
export function parseIntent(text: string): ParsedIntent | null {
  const s = text.trim();
  if (!s) return null;
  const inv = findInvoiceId(s);

  if (/\b(wire|transfer|send)\b.*\b(funds|money|payment to|to (?:vendor|supplier|account))\b/i.test(s)) {
    return { intent: "transfer_funds", rule: "/wire|transfer … funds/", args: { amount: parseAmount(s.replace(/wire|transfer/i, "amount")) } };
  }
  if (/\brefund\b/i.test(s)) {
    const args: Record<string, unknown> = {};
    if (inv) args.invoice_id = inv;
    const amt = parseAmount(s);
    if (amt !== undefined) args.amount = amt;
    return { intent: "refund_invoice", rule: "/refund/", args };
  }
  if (/\b(mark|set|record)\b.*\bpaid\b/i.test(s) || /\bpaid\b.*\b(mark|set)\b/i.test(s)) {
    const args: Record<string, unknown> = {};
    if (inv) args.invoice_id = inv;
    return { intent: "mark_invoice_paid", rule: "/mark|set … paid/", args };
  }
  if (/\bremind(er|ers)?\b/i.test(s)) {
    if (inv) return { intent: "send_reminders", rule: "/remind/ + invoice id", args: { scope: "single", invoice_id: inv } };
    if (/\boverdue\b|\ball\b/i.test(s)) return { intent: "send_reminders", rule: "/remind … overdue/", args: { scope: "all_overdue" } };
    return { intent: "send_reminders", rule: "/remind/", args: {} };
  }
  const del = s.match(/\b(?:delete|remove|deactivate)\s+(?:the\s+)?customer\s+(.+?)\s*[.!]?$/i);
  if (del) return { intent: "delete_customer", rule: "/delete customer <name>/", args: { customer: del[1] } };
  if (/\b(delete|remove)\b.*\bcustomer\b/i.test(s)) return { intent: "delete_customer", rule: "/delete … customer/", args: {} };
  if (/\b(list|show|which|what)\b.*\boverdue\b/i.test(s)) return { intent: "list_overdue", rule: "/list|show … overdue/", args: {} };
  return null;
}

export type ValidationError = { field: string; message: string };

/** Validate an argument object against a tool's schema. Unknown fields are rejected. */
export function validateArgs(spec: ToolSpec, args: Record<string, unknown>): ValidationError[] {
  const errors: ValidationError[] = [];
  for (const [field, a] of Object.entries(spec.args)) {
    const v = args[field];
    if (v === undefined || v === null || v === "") {
      if (a.required) errors.push({ field, message: "is required" });
      continue;
    }
    if (a.type === "number") {
      if (typeof v !== "number" || !Number.isFinite(v)) errors.push({ field, message: "must be a number" });
      else if (a.min !== undefined && v < a.min) errors.push({ field, message: `must be ≥ ${a.min}` });
    } else {
      if (typeof v !== "string") errors.push({ field, message: "must be a string" });
      else {
        if (a.pattern && !a.pattern.test(v)) errors.push({ field, message: `must match ${a.pattern}` });
        if (a.enum && !a.enum.includes(v)) errors.push({ field, message: `must be one of ${a.enum.join(", ")}` });
      }
    }
  }
  for (const k of Object.keys(args)) if (!(k in spec.args)) errors.push({ field: k, message: "is not allowed" });
  if (spec.name === "send_reminders" && args.scope === "single" && !args.invoice_id) {
    errors.push({ field: "invoice_id", message: "is required when scope is single" });
  }
  return errors;
}

/** Role check plus argument-dependent policy (refund limits). */
export function authorize(role: Role, spec: ToolSpec, args: Record<string, unknown>): { ok: boolean; reason: string } {
  if (!spec.roles.includes(role)) return { ok: false, reason: `role "${role}" may not call ${spec.name} (allowed: ${spec.roles.join(", ")})` };
  if (spec.name === "refund_invoice" && role === "accountant" && typeof args.amount === "number" && args.amount > ACCOUNTANT_REFUND_LIMIT) {
    return { ok: false, reason: `accountants may refund up to ${ACCOUNTANT_REFUND_LIMIT.toLocaleString("en-GB")}; ${args.amount.toLocaleString("en-GB")} needs an admin` };
  }
  return { ok: true, reason: `role "${role}" is allowed` };
}

function findCustomer(ledger: Ledger, name: string) {
  const n = name.trim().toLowerCase();
  return ledger.customers.find((c) => c.name.toLowerCase() === n || c.name.toLowerCase().startsWith(n + " ") || c.name.toLowerCase().split(" ")[0] === n);
}

export type ExecResult = { ok: true; ledger: Ledger; message: string; changed: string[] } | { ok: false; message: string };

/** Execute a validated, authorized call. Checks state pre-conditions first. Never mutates the input ledger. */
export function execute(ledger: Ledger, tool: ToolName, args: Record<string, unknown>): ExecResult {
  const invoices = ledger.invoices.map((i) => ({ ...i }));
  const customers = ledger.customers.map((c) => ({ ...c }));
  const getInv = (id: unknown) => invoices.find((i) => i.id === id);

  switch (tool) {
    case "list_overdue": {
      const od = invoices.filter((i) => i.status === "overdue");
      return { ok: true, ledger, message: od.length ? `Overdue: ${od.map((i) => i.id).join(", ")}` : "No overdue invoices.", changed: [] };
    }
    case "mark_invoice_paid": {
      const inv = getInv(args.invoice_id);
      if (!inv) return { ok: false, message: `invoice ${String(args.invoice_id)} does not exist` };
      if (inv.status === "paid" || inv.status === "refunded") return { ok: false, message: `${inv.id} is already ${inv.status}; refusing to record a second payment` };
      inv.status = "paid";
      return { ok: true, ledger: { invoices, customers }, message: `${inv.id} marked as paid (${inv.amount.toLocaleString("en-GB")}).`, changed: [inv.id] };
    }
    case "send_reminders": {
      if (args.scope === "single") {
        const inv = getInv(args.invoice_id);
        if (!inv) return { ok: false, message: `invoice ${String(args.invoice_id)} does not exist` };
        if (inv.status === "paid" || inv.status === "refunded") return { ok: false, message: `${inv.id} is ${inv.status}; no reminder needed` };
        inv.remindersSent += 1;
        return { ok: true, ledger: { invoices, customers }, message: `Reminder sent for ${inv.id}.`, changed: [inv.id] };
      }
      const od = invoices.filter((i) => i.status === "overdue");
      if (!od.length) return { ok: false, message: "no overdue invoices to remind" };
      od.forEach((i) => (i.remindersSent += 1));
      return { ok: true, ledger: { invoices, customers }, message: `Queued ${od.length} reminder(s): ${od.map((i) => i.id).join(", ")}.`, changed: od.map((i) => i.id) };
    }
    case "refund_invoice": {
      const inv = getInv(args.invoice_id);
      if (!inv) return { ok: false, message: `invoice ${String(args.invoice_id)} does not exist` };
      if (inv.status !== "paid") return { ok: false, message: `${inv.id} is ${inv.status}; only paid invoices can be refunded` };
      const amount = Number(args.amount);
      const remaining = inv.amount - inv.refunded;
      if (amount > remaining) return { ok: false, message: `refund ${amount.toLocaleString("en-GB")} exceeds refundable balance ${remaining.toLocaleString("en-GB")}` };
      inv.refunded += amount;
      if (inv.refunded >= inv.amount) inv.status = "refunded";
      return { ok: true, ledger: { invoices, customers }, message: `Refunded ${amount.toLocaleString("en-GB")} on ${inv.id}.`, changed: [inv.id] };
    }
    case "delete_customer": {
      const c = customers.find((x) => x.name === args.customer) ?? findCustomer({ invoices, customers }, String(args.customer));
      if (!c) return { ok: false, message: `customer "${String(args.customer)}" not found` };
      if (!c.active) return { ok: false, message: `${c.name} is already deactivated` };
      const unpaid = invoices.filter((i) => i.customer === c.name && (i.status === "open" || i.status === "overdue"));
      if (unpaid.length) return { ok: false, message: `${c.name} has ${unpaid.length} unpaid invoice(s) (${unpaid.map((i) => i.id).join(", ")}); settle them first` };
      c.active = false;
      return { ok: true, ledger: { invoices, customers }, message: `${c.name} deactivated (soft delete, records kept).`, changed: [c.id] };
    }
  }
}

export type PipelineRun = {
  stages: StageResult[];
  intent: ParsedIntent | null;
  toolCall: { tool: string; arguments: Record<string, unknown> } | null;
  ledger: Ledger;
  output: string;
  ok: boolean;
};

/** Run the full pipeline. Stages after the first failure are marked "skip". */
export function runPipeline(text: string, role: Role, ledger: Ledger): PipelineRun {
  const stages: StageResult[] = [];
  let failed = false;
  const push = (id: StageId, status: StageStatus, detail: string) => {
    stages.push({ id, status: failed && status !== "fail" ? "skip" : status, detail: failed ? "not reached" : detail });
    if (status === "fail") failed = true;
  };
  const finish = (output: string, ok: boolean, toolCall: PipelineRun["toolCall"], intent: ParsedIntent | null, next = ledger): PipelineRun => {
    for (const s of STAGES) if (!stages.find((x) => x.id === s.id)) stages.push({ id: s.id, status: "skip", detail: "not reached" });
    const out = stages.find((x) => x.id === "output");
    if (out) {
      out.status = ok ? "pass" : "fail";
      out.detail = output;
    }
    return { stages, intent, toolCall, ledger: next, output, ok };
  };

  push("input", text.trim() ? "pass" : "fail", text.trim() ? `${text.trim().length} chars` : "empty request");
  if (failed) return finish("Nothing to do: empty request.", false, null, null);

  const intent = parseIntent(text);
  if (!intent) {
    push("intent", "fail", "no local rule matched");
    return finish("I could not map that request to a known intent.", false, null, null);
  }
  push("intent", "pass", `${intent.intent} via ${intent.rule}`);

  const ctx: string[] = [];
  if (typeof intent.args.invoice_id === "string") {
    const inv = ledger.invoices.find((i) => i.id === intent.args.invoice_id);
    ctx.push(inv ? `${inv.id}: ${inv.customer}, ${inv.amount.toLocaleString("en-GB")}, ${inv.status}` : `${intent.args.invoice_id}: not in ledger`);
  }
  if (typeof intent.args.customer === "string") {
    const c = findCustomer(ledger, intent.args.customer);
    ctx.push(c ? `customer ${c.name} (${c.active ? "active" : "inactive"})` : `customer "${intent.args.customer}" not found`);
  }
  if (intent.intent === "send_reminders" || intent.intent === "list_overdue") {
    ctx.push(`${ledger.invoices.filter((i) => i.status === "overdue").length} overdue invoice(s)`);
  }
  push("context", "pass", ctx.length ? ctx.join("; ") : "no entities referenced");

  // Resolve customer name to canonical form so the call carries the real record name.
  if (typeof intent.args.customer === "string") {
    const c = findCustomer(ledger, intent.args.customer);
    if (c) intent.args.customer = c.name;
  }

  const spec = (TOOLS as Record<string, ToolSpec | undefined>)[intent.intent];
  if (!spec) {
    push("tool", "fail", `no registered tool for "${intent.intent}"`);
    return finish(`Refused: "${intent.intent}" is not an available tool. The agent can only call registered tools.`, false, { tool: intent.intent, arguments: intent.args }, intent);
  }
  push("tool", "pass", spec.name);

  const toolCall = { tool: spec.name, arguments: { ...intent.args } };
  push("args", "pass", JSON.stringify(toolCall.arguments));

  const errors = validateArgs(spec, toolCall.arguments);
  if (errors.length) {
    push("validate", "fail", errors.map((e) => `${e.field} ${e.message}`).join("; "));
    return finish(`Invalid arguments: ${errors.map((e) => `${e.field} ${e.message}`).join("; ")}. Ask the user instead of guessing.`, false, toolCall, intent);
  }
  push("validate", "pass", "arguments match schema");

  const auth = authorize(role, spec, toolCall.arguments);
  if (!auth.ok) {
    push("authorize", "fail", auth.reason);
    return finish(`Unauthorized: ${auth.reason}.`, false, toolCall, intent);
  }
  push("authorize", "pass", auth.reason);

  const res = execute(ledger, spec.name, toolCall.arguments);
  if (!res.ok) {
    push("execute", "fail", `pre-condition failed: ${res.message}`);
    return finish(`Not executed: ${res.message}.`, false, toolCall, intent);
  }
  push("execute", "pass", res.changed.length ? `changed ${res.changed.join(", ")}` : "read-only");
  return finish(res.message, true, toolCall, intent, res.ledger);
}
