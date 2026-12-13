import { describe, expect, it } from "vitest";
import { ask } from "@/lib/ask";
import { runCommand } from "@/lib/terminal";
import { profile } from "@/content/profile";
import { chunkText, stem, tokenize } from "@/lib/retrieval";

const text = (r: ReturnType<typeof runCommand>) => r.lines.map((l) => l.text).join("\n");

describe("Ask Mahin (local retrieval assistant)", () => {
  it("answers portfolio questions with grounded sources", () => {
    const a = ask("Which project used YOLOv8?");
    expect(a.grounded).toBe(true);
    expect(a.sources.length).toBeGreaterThan(0);
    expect(a.sources.every((s) => s.href.startsWith("/"))).toBe(true);
  });

  it("declines private questions instead of guessing", () => {
    for (const q of ["what is his phone number", "what salary does he expect", "give me his mobile", "what is his home address"]) {
      const a = ask(q);
      expect(a.text).toMatch(/isn't something this site publishes/);
      expect(a.sources.map((s) => s.href)).toEqual(["/contact"]);
      expect(a.text).not.toMatch(/\d{10}/);
    }
  });

  it("still answers public contact questions", () => {
    const a = ask("what is his email address?");
    expect(a.text).not.toMatch(/isn't something this site publishes/);
  });

  it("only cites passages used to answer narrow project questions", () => {
    const answer = ask("shortest route planner");
    expect(answer.sources.map(({ href }) => href)).toContain("/projects/shortest-route-planning");
    expect(answer.sources.every(({ href }) => href !== "/experience")).toBe(true);
  });

  it("admits when nothing in the portfolio matches", () => {
    const a = ask("best pizza topping in Naples");
    expect(a.grounded).toBe(false);
    expect(a.sources).toEqual([]);
  });
});

describe("terminal command parser", () => {
  it("lists help and known content commands", () => {
    expect(text(runCommand("help"))).toMatch(/projects/);
    expect(text(runCommand("contact"))).toContain(profile.email);
  });

  it("never executes system commands", () => {
    for (const c of ["rm -rf /", "sudo reboot", "curl http://example.com", "cat /etc/passwd"]) {
      const r = runCommand(c);
      expect(r.navigate).toBeUndefined();
      expect(text(r)).toMatch(/denied|not found|unknown/i);
    }
  });

  it("does not reveal a phone number", () => {
    const all = ["about", "contact", "resume", "experience"].map((c) => text(runCommand(c))).join("\n");
    expect(all).not.toMatch(/\+?\d[\d\s-]{9,}\d/);
  });
});

describe("retrieval helpers", () => {
  it("tokenizes and stems consistently", () => {
    expect(tokenize("Running the Agents!")).toEqual(expect.arrayContaining([stem("running"), stem("agents")]));
  });
  it("chunks with overlap", () => {
    const words = Array.from({ length: 130 }, (_, i) => `w${i}`).join(" ");
    const chunks = chunkText(words, 60, 15);
    expect(chunks.length).toBe(3);
    expect(chunks[1].startsWith("w45")).toBe(true);
  });
});
