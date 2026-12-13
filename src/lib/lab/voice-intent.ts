/**
 * Tiny local intent responder for the voice pipeline (fictional home-services
 * company "Harbourline Home Services"). Keyword rules + slot extraction —
 * deliberately simple and transparent; this is not a language model.
 */

export type VoiceIntent = "emergency" | "book" | "reschedule" | "cancel" | "quote" | "greeting" | "unknown";

export type VoiceResult = {
  intent: VoiceIntent;
  matched: string[];
  slots: { trade?: string; day?: string; time?: string; issue?: string };
  reply: string;
};

const DAYS = ["today", "tomorrow", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

const TRADES: Record<string, string[]> = {
  plumber: ["plumber", "plumbing", "leak", "leaking", "tap", "pipe", "toilet", "drain", "sink", "boiler", "radiator"],
  electrician: ["electrician", "electric", "socket", "fuse", "wiring", "light", "lights"],
  locksmith: ["locksmith", "lock", "locked", "key", "keys"],
};

const RULES: { intent: VoiceIntent; words: string[] }[] = [
  { intent: "emergency", words: ["flood", "flooding", "burst", "gas smell", "smell gas", "sparking", "emergency", "urgent"] },
  { intent: "cancel", words: ["cancel", "call off"] },
  { intent: "reschedule", words: ["reschedule", "move my", "change my booking", "different day", "another day"] },
  { intent: "quote", words: ["how much", "price", "cost", "quote", "charge"] },
  { intent: "book", words: ["book", "booking", "appointment", "come out", "send someone", "need a", "need someone", "fix", "broken", "leak", "leaking"] },
  { intent: "greeting", words: ["hello", "hi", "hey", "good morning", "good afternoon"] },
];

function has(text: string, phrase: string): boolean {
  return new RegExp(`\\b${phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(text);
}

export function extractSlots(text: string): VoiceResult["slots"] {
  const s = text.toLowerCase();
  const slots: VoiceResult["slots"] = {};
  for (const [trade, words] of Object.entries(TRADES)) {
    const w = words.find((x) => has(s, x));
    if (w) {
      slots.trade = trade;
      if (w !== trade) slots.issue = w;
      break;
    }
  }
  const day = DAYS.find((d) => has(s, d));
  if (day) slots.day = day;
  const t = s.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/) ?? s.match(/\b(\d{1,2}):(\d{2})\b/);
  if (t) slots.time = `${t[1]}${t[2] ? `:${t[2]}` : ""}${t[3] ? ` ${t[3]}` : ""}`;
  else if (has(s, "morning")) slots.time = "morning";
  else if (has(s, "afternoon")) slots.time = "afternoon";
  else if (has(s, "evening")) slots.time = "evening";
  return slots;
}

/** Route a transcript to an intent and compose a short spoken reply. */
export function respond(transcript: string): VoiceResult {
  const text = transcript.trim();
  const slots = extractSlots(text);
  if (!text) return { intent: "unknown", matched: [], slots, reply: "I didn't catch anything. Could you say that again?" };

  for (const rule of RULES) {
    const matched = rule.words.filter((w) => has(text, w));
    if (!matched.length) continue;
    const who = slots.trade ?? "an engineer";
    const when = [slots.day, slots.time].filter(Boolean).join(" ");
    switch (rule.intent) {
      case "emergency":
        return { intent: "emergency", matched, slots, reply: `That sounds urgent. If you can, turn off the supply at the mains. I'm flagging this as an emergency and sending ${slots.trade ? `a ${who}` : who} as soon as possible.` };
      case "cancel":
        return { intent: "cancel", matched, slots, reply: "No problem. I've marked your booking for cancellation and you'll get a confirmation message." };
      case "reschedule":
        return { intent: "reschedule", matched, slots, reply: when ? `Sure, I'll move your booking to ${when}. You'll get a confirmation shortly.` : "Sure. Which day and time would suit you better?" };
      case "quote":
        return { intent: "quote", matched, slots, reply: `A standard ${slots.trade ?? "call-out"} visit starts at 65 pounds for the first hour. The engineer confirms the full price before starting.` };
      case "book": {
        if (!slots.trade) return { intent: "book", matched, slots, reply: "Happy to book that. Is it plumbing, electrical or a lock problem?" };
        if (!when) return { intent: "book", matched, slots, reply: `I can book a ${who}${slots.issue ? ` for the ${slots.issue}` : ""}. What day works for you?` };
        return { intent: "book", matched, slots, reply: `Booked: a ${who}${slots.issue ? ` for the ${slots.issue}` : ""}, ${when}. You'll get a confirmation message.` };
      }
      case "greeting":
        return { intent: "greeting", matched, slots, reply: "Hello, this is Harbourline Home Services. How can I help today?" };
    }
  }
  return { intent: "unknown", matched: [], slots, reply: "Sorry, I can help with booking, rescheduling, cancelling or prices. What do you need?" };
}
