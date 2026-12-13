export const jobStates = ["Draft", "Posted", "Matched", "Quotes ready", "Quote selected", "Visit proposed", "Booked", "Complete", "Invoiced"] as const;

export const repairSamples = {
  plumbing: { category: "Plumbing", description: "The kitchen tap leaks at the base. Replace the washer and check for further leaks.", price: 85 },
  heating: { category: "Heating", description: "The upstairs radiator stays cold. Diagnose the fault and restore heat.", price: 115 },
};

export type RepairSample = keyof typeof repairSamples;

export function repairCandidates(sample: RepairSample) {
  const base = repairSamples[sample].price;
  return [
    { name: "Provider A", distance: "3 km", verdict: "Eligible", eligible: true, price: base, visit: "Thursday · 14:00" },
    { name: "Provider B", distance: "7 km", verdict: "Eligible", eligible: true, price: base + 15, visit: "Wednesday · 10:30" },
    { name: "Provider C", distance: "22 km", verdict: "Outside service area", eligible: false, price: 0, visit: "" },
    { name: "Provider D", distance: "2 km", verdict: "Verification pending", eligible: false, price: 0, visit: "" },
  ];
}

export const jobActions = [
  { id: "request", role: "Homeowner", label: "Post job", detail: "Job R-104 and its dispatch event were recorded." },
  { id: "match", role: "Dispatch", label: "Match providers", detail: "Dispatch invited two eligible providers. Two candidates failed eligibility checks." },
  { id: "quote", role: "Trade", label: "Submit sample quotes", detail: "Both invited providers submitted a sample quote." },
  { id: "select", role: "Homeowner", label: "Select this quote", detail: "The homeowner selected a quote. A visit is still pending." },
  { id: "propose", role: "Trade", label: "Propose the visit", detail: "The selected provider proposed an appointment." },
  { id: "confirm", role: "Homeowner", label: "Confirm the booking", detail: "The homeowner accepted the proposed appointment." },
  { id: "complete", role: "Homeowner", label: "Confirm work complete", detail: "Completion was confirmed for the booked job." },
  { id: "invoice", role: "Trade", label: "Issue the invoice", detail: "The selected provider issued invoice I-104 at the accepted price." },
] as const;

export type JobAction = typeof jobActions[number]["id"];
type JobEvent = { action: JobAction; outcome: "accepted" | "blocked" | "duplicate"; message: string };
export type JobWorkflow = { step: number; events: JobEvent[] };

export const initialJob: JobWorkflow = { step: 0, events: [] };

/** Teaching model of an ordered job handoff on synthetic data. */
export function applyJobAction(job: JobWorkflow, action: JobAction): JobWorkflow {
  const index = jobActions.findIndex((entry) => entry.id === action);
  let outcome: JobEvent["outcome"];
  let message: string;

  if (index < job.step) {
    outcome = "duplicate";
    message = "Duplicate ignored. The job state did not change.";
  } else if (index > job.step) {
    outcome = "blocked";
    message = `Blocked. Complete “${jobActions[job.step].label}” first.`;
  } else {
    outcome = "accepted";
    message = jobActions[index].detail;
  }

  return {
    step: job.step + Number(outcome === "accepted"),
    events: [...job.events.slice(-4), { action, outcome, message }],
  };
}
