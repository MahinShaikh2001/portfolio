import { describe, it, expect } from "vitest";
import { respond, extractSlots } from "@/lib/lab/voice-intent";

describe("voice intent responder", () => {
  it("books with trade, day and time slots", () => {
    const r = respond("Can you book a plumber for tomorrow at 10am, my tap is leaking");
    expect(r.intent).toBe("book");
    expect(r.slots).toMatchObject({ trade: "plumber", day: "tomorrow", time: "10 am" });
  });
  it("detects emergencies before bookings", () => {
    expect(respond("A pipe has burst and the kitchen is flooding").intent).toBe("emergency");
  });
  it("handles quotes, cancellations and unknowns", () => {
    expect(respond("How much does an electrician cost?").intent).toBe("quote");
    expect(respond("Please cancel my appointment").intent).toBe("cancel");
    expect(respond("Tell me a joke").intent).toBe("unknown");
    expect(respond("").intent).toBe("unknown");
  });
  it("extracts times", () => {
    expect(extractSlots("friday 14:30").time).toBe("14:30");
  });
});
