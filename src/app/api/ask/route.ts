import { createHash } from "node:crypto";
import { answerWithGroq, localAnswer } from "@/lib/assistant-server";
import { isPrivateQuestion, type AskMessage } from "@/lib/ask";

export const maxDuration = 30;

const MAX_BODY = 48_000;
const WINDOW = 60_000;
const visitors = new Map<string, { count: number; expires: number }>();
let globalWindow = { count: 0, expires: 0 };

/** Bound provider usage per instance, with a shared cap even if IP headers vary. */
function allowRequest(request: Request) {
  const now = Date.now();
  if (globalWindow.expires <= now) {
    globalWindow = { count: 0, expires: now + WINDOW };
    for (const [id, entry] of visitors) if (entry.expires <= now) visitors.delete(id);
  }
  if (globalWindow.count >= 35) return false;
  const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
  const id = createHash("sha256").update(address).digest("hex");
  const prior = visitors.get(id);
  const entry = prior && prior.expires > now ? prior : { count: 0, expires: now + WINDOW };
  if (entry.count >= 10) return false;
  entry.count++;
  globalWindow.count++;
  visitors.set(id, entry);
  return true;
}

function parseMessages(body: unknown): AskMessage[] | null {
  if (!body || typeof body !== "object" || !("messages" in body) || !Array.isArray(body.messages)) return null;
  const messages = body.messages;
  if (messages.length < 1 || messages.length > 11 || messages.length % 2 !== 1) return null;
  const parsed: AskMessage[] = [];
  for (const [i, message] of messages.entries()) {
    const expected = i % 2 === 0 ? "user" : "assistant";
    if (!message || typeof message !== "object" || message.role !== expected
      || typeof message.content !== "string" || !message.content.trim()
      || message.content.length > (expected === "user" ? 1200 : 6000)) return null;
    parsed.push({ role: expected, content: message.content.trim() });
  }
  return parsed;
}

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

function isAllowedOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  if (request.headers.get("sec-fetch-site") === "cross-site") return false;
  try {
    const source = new URL(origin);
    const host = request.headers.get("host") ?? new URL(request.url).host;
    const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    return ["http:", "https:"].includes(source.protocol)
      && (source.host === host || source.host === forwardedHost);
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!isAllowedOrigin(request)) return json({ error: "Request origin is not allowed." }, 403);
  if (Number(request.headers.get("content-length")) > MAX_BODY) return json({ error: "Conversation is too long." }, 413);
  let messages: AskMessage[] | null = null;
  try {
    const body = await request.text();
    if (body.length > MAX_BODY) return json({ error: "Conversation is too long." }, 413);
    messages = parseMessages(JSON.parse(body));
  } catch {
    return json({ error: "Please send a valid question." }, 400);
  }
  if (!messages) return json({ error: "Please send a valid question." }, 400);
  const question = messages.at(-1)!.content;
  if (isPrivateQuestion(question)) return json(localAnswer(messages));
  if (!allowRequest(request)) return json(localAnswer(messages, "AI request limit reached. Showing a portfolio knowledge-base answer."));
  return json(await answerWithGroq(messages, request.signal));
}
