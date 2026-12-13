import { describe, it, expect } from "vitest";
import { SAMPLES, detectFormat, processDocument, buildIndex, curriculumCoverage, guessLanguage, readingMinutes, stripMarkdown } from "@/lib/lab/doc-pipeline";

describe("document pipeline", () => {
  it("detects formats and marks binary ones synthetic", () => {
    expect(detectFormat("a.PDF").format).toBe("pdf");
    expect(detectFormat("notes.md").synthetic).toBe(false);
    expect(detectFormat("call.mp3").synthetic).toBe(true);
    expect(detectFormat("x.bin", "text/plain").format).toBe("text");
    expect(detectFormat("x.bin").format).toBe("unknown");
  });

  it("computes metadata, labels and a summary", () => {
    const corpus = SAMPLES.map((s) => s.content);
    const p = processDocument(SAMPLES[3].name, SAMPLES[3].mime, SAMPLES[3].content, corpus.filter((_, i) => i !== 3));
    expect(p.words).toBeGreaterThan(30);
    expect(p.language.language).toBe("English");
    expect(p.labels.map((l) => l.label)).toContain("Finance");
    expect(p.summary.length).toBe(2);
    expect(p.keywords.length).toBe(6);
  });

  it("strips markdown and counts reading time", () => {
    expect(stripMarkdown("# Title\n- **bold** [link](http://x)")).toBe("Title\nbold link");
    expect(readingMinutes(0)).toBe(0);
    expect(readingMinutes(231)).toBe(2);
    expect(guessLanguage("el perro y la casa de los amigos").language).toBe("Spanish");
  });

  it("searches the index with BM25", () => {
    const corpus = SAMPLES.map((s) => s.content);
    const idx = buildIndex(SAMPLES.map((s) => processDocument(s.name, s.mime, s.content, corpus)));
    expect(idx.search("forklift certification", 1)[0].doc.name).toBe("warehouse-safety-briefing.mp4");
  });

  it("reports which fictional curriculum strands have supporting cues", () => {
    const sample = SAMPLES.find((file) => file.name === "maths-fractions-lesson.txt")!;
    const coverage = curriculumCoverage(sample.content);
    expect(coverage[0].hits).toEqual(["fractions", "numerator", "denominator"]);
    expect(coverage[2].hits).toEqual([]);
  });
});
