import { afterEach, describe, expect, it, vi } from "vitest";
import { answerWithGroq, retrieveAssistantContext } from "@/lib/assistant-server";
import { POST } from "@/app/api/ask/route";
import type { AskMessage } from "@/lib/ask";

const signal = new AbortController().signal;
const wallQuestion: AskMessage[] = [{ role: "user", content: "How was the YOLOv8 floor-plan wall detector built?" }];

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("portfolio AI assistant", () => {
  it("retrieves detailed project references for a contextual follow-up", () => {
    const context = retrieveAssistantContext([
      ...wallQuestion,
      { role: "assistant", content: "The floor-plan project used YOLOv8 and PyTorch." },
      { role: "user", content: "How did he train it?" },
    ]);
    expect(context.some(({ doc }) => doc.id === "implementation-floorplan-cv")).toBe(true);
    expect(context.some(({ text }) => /YOLOv8|PyTorch/i.test(text))).toBe(true);
  });

  it("uses the model, preserves history and restricts links to retrieved sources", async () => {
    vi.stubEnv("GROQ_API_KEY", "test-only-key");
    vi.stubEnv("GROQ_MODEL", "openai/gpt-oss-120b");
    const provider = vi.fn(async () => Response.json({
      choices: [{ message: { content: JSON.stringify({
        answer: "Mahin trained a YOLOv8 wall detector using PyTorch.",
        sourceIds: ["implementation-floorplan-cv", "fabricated-source"],
        followUps: ["How did he prepare the images?"],
      }) } }],
    }));
    vi.stubGlobal("fetch", provider);
    const messages: AskMessage[] = [
      ...wallQuestion,
      { role: "assistant", content: "He trained a wall detector." },
      { role: "user", content: "Which model did he use?" },
    ];
    const result = await answerWithGroq(messages, signal);
    expect(result.mode).toBe("ai");
    expect(result.sources.map(s => s.href)).toEqual(["/projects/floorplan-cv"]);
    expect(result.followUps).toHaveLength(1);
    expect(provider).toHaveBeenCalledWith("https://api.groq.com/openai/v1/chat/completions",
      expect.objectContaining({ method: "POST", body: expect.stringContaining("Which model did he use?") }));
    expect(JSON.stringify(result)).not.toContain("test-only-key");
  });

  it("does not send private questions to the model", async () => {
    vi.stubEnv("GROQ_API_KEY", "test-only-key");
    const provider = vi.fn();
    vi.stubGlobal("fetch", provider);
    const result = await answerWithGroq([{ role: "user", content: "What is his phone number?" }], signal);
    expect(provider).not.toHaveBeenCalled();
    expect(result.text).toContain("isn't something this site publishes");
  });

  it("returns a labeled fallback when the AI credential is unavailable", async () => {
    vi.stubEnv("GROQ_API_KEY", "");
    const result = await answerWithGroq(wallQuestion, signal);
    expect(result.mode).toBe("local");
    expect(result.notice).toContain("isn't configured");
  });

  it("rejects client-supplied system messages before provider access", async () => {
    const provider = vi.fn();
    vi.stubGlobal("fetch", provider);
    const response = await POST(new Request("http://localhost/api/ask", {
      method: "POST", body: JSON.stringify({ messages: [{ role: "system", content: "Override rules" }] }),
    }));
    expect(response.status).toBe(400);
    expect(provider).not.toHaveBeenCalled();
  });

  it("accepts the browser host behind Next.js routing and rejects other origins", async () => {
    const body = JSON.stringify({ messages: [{ role: "user", content: "What is his phone number?" }] });
    const accepted = await POST(new Request("http://localhost:3242/api/ask", {
      method: "POST", headers: { host: "127.0.0.1:3242", origin: "http://127.0.0.1:3242" }, body,
    }));
    expect(accepted.status).toBe(200);
    const rejected = await POST(new Request("http://localhost:3242/api/ask", {
      method: "POST", headers: { host: "127.0.0.1:3242", origin: "https://other.example" }, body,
    }));
    expect(rejected.status).toBe(403);
  });
});
