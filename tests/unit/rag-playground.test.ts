import { describe, it, expect } from "vitest";
import { KB, buildChunks, rank, extractiveAnswer, highlight } from "@/lib/lab/rag-playground";

describe("rag playground", () => {
  it("re-chunks with size and overlap", () => {
    const small = buildChunks(KB, 20, 5);
    const big = buildChunks(KB, 200, 0);
    expect(big).toHaveLength(KB.length);
    expect(small.length).toBeGreaterThan(big.length);
    expect(small[0].id).toBe("install#1");
  });

  it("ranks the LED doc first for an LED question with both methods", () => {
    const chunks = buildChunks(KB, 60, 15);
    for (const m of ["bm25", "tfidf"] as const) {
      const r = rank(chunks, "What does a blinking red LED mean?", m, 3);
      expect(r[0].chunk.docId).toBe("led");
      expect(r[0].matched).toContain("red");
    }
  });

  it("builds an extractive answer with citations from retrieved text only", () => {
    const chunks = buildChunks(KB, 200, 0);
    const r = rank(chunks, "How long does the backup battery last?", "bm25", 3);
    const ans = extractiveAnswer("How long does the backup battery last?", r);
    expect(ans.length).toBeGreaterThan(0);
    expect(ans[0].cite).toBeGreaterThanOrEqual(1);
    expect(r[ans[0].cite - 1].chunk.text).toContain(ans[0].text);
  });

  it("highlights matched stems", () => {
    const segs = highlight("Blinking red means no signal.", ["blink", "red"]);
    expect(segs.filter((s) => s.hit).map((s) => s.text)).toEqual(["Blinking", "red"]);
    expect(segs.map((s) => s.text).join("")).toBe("Blinking red means no signal.");
  });
});
