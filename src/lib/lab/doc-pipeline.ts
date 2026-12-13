/**
 * Document intelligence pipeline — pure logic.
 *
 * Plain text (.txt / .md) is processed for real. The binary samples (PDF,
 * DOCX, PPTX, XLSX, audio, video, image) carry synthetic "extracted" text:
 * the extractor named for them describes what a production pipeline would
 * use; nothing here parses binary formats.
 */
import { BM25, tokenize, type Doc } from "@/lib/retrieval";

export type Format = "pdf" | "docx" | "pptx" | "xlsx" | "audio" | "video" | "image" | "text" | "markdown" | "unknown";

export type Extractor = { format: Format; label: string; extractor: string; synthetic: boolean };

const EXTRACTORS: Record<Format, Omit<Extractor, "format" | "synthetic">> = {
  pdf: { label: "PDF", extractor: "Text layer (falls back to OCR on scanned pages)" },
  docx: { label: "Word document", extractor: "OOXML paragraph + table walker" },
  pptx: { label: "Slide deck", extractor: "Slide text + speaker notes" },
  xlsx: { label: "Spreadsheet", extractor: "Sheet → row serialisation (header: value)" },
  audio: { label: "Audio", extractor: "Speech-to-text transcript with timestamps" },
  video: { label: "Video", extractor: "Audio-track transcript + keyframe captions" },
  image: { label: "Image", extractor: "OCR on the image" },
  text: { label: "Plain text", extractor: "UTF-8 decode (real, in your browser)" },
  markdown: { label: "Markdown", extractor: "UTF-8 decode, markup stripped (real, in your browser)" },
  unknown: { label: "Unknown", extractor: "No extractor — rejected" },
};

const EXT: Record<string, Format> = {
  pdf: "pdf",
  docx: "docx",
  pptx: "pptx",
  xlsx: "xlsx",
  mp3: "audio",
  wav: "audio",
  m4a: "audio",
  mp4: "video",
  mov: "video",
  png: "image",
  jpg: "image",
  jpeg: "image",
  txt: "text",
  md: "markdown",
  markdown: "markdown",
};

/** Detect format from file extension (and MIME type as a tie-breaker). */
export function detectFormat(name: string, mime = ""): Extractor {
  const ext = name.toLowerCase().split(".").pop() ?? "";
  let format: Format = EXT[ext] ?? "unknown";
  if (format === "unknown") {
    if (mime.startsWith("text/markdown")) format = "markdown";
    else if (mime.startsWith("text/")) format = "text";
    else if (mime.startsWith("audio/")) format = "audio";
    else if (mime.startsWith("video/")) format = "video";
    else if (mime.startsWith("image/")) format = "image";
  }
  return { format, ...EXTRACTORS[format], synthetic: format !== "text" && format !== "markdown" && format !== "unknown" };
}

/** Strip common Markdown syntax so it doesn't pollute keywords. */
export function stripMarkdown(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .replace(/[*_~]{1,3}([^*_~]+)[*_~]{1,3}/g, "$1");
}

export type SampleFile = { name: string; mime: string; size: string; content: string };

export const SAMPLES: SampleFile[] = [
  {
    name: "Q3-supplier-contract.pdf",
    mime: "application/pdf",
    size: "412 KB",
    content:
      "Supply agreement between Ostrava Components and Fenwick Marine. The supplier will deliver hull fittings every month for a term of twenty four months. Payment is due within thirty days of invoice. Late payment accrues interest at two percent per month. Either party may terminate the agreement with ninety days written notice. The supplier is liable for defects reported within twelve months of delivery. Disputes are resolved by arbitration in the agreed jurisdiction.",
  },
  {
    name: "onboarding-handbook.docx",
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    size: "88 KB",
    content:
      "Welcome to Pellucid Analytics. During your first week you will meet your manager, set up your laptop and complete security training. Annual leave is twenty five days plus public holidays. Expense claims are submitted through the finance portal with receipts attached. Your probation period lasts three months and ends with a review meeting. The employee handbook explains benefits, pension contributions and the remote working policy.",
  },
  {
    name: "product-roadmap.pptx",
    mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    size: "2.4 MB",
    content:
      "Roadmap for the Lumen dispatch app. Quarter one focuses on offline mode for drivers and faster route planning. Quarter two adds customer notifications and live delivery tracking. Quarter three introduces an analytics dashboard for fleet managers. Speaker notes: offline mode is the top request from drivers in rural areas. Route planning latency must drop below two seconds before launch.",
  },
  {
    name: "invoices-2024.xlsx",
    mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    size: "156 KB",
    content:
      "Invoice: INV-2201, Customer: Harlow Bakery, Amount: 1240, Status: paid. Invoice: INV-2202, Customer: Quayside Gym, Amount: 860, Status: overdue. Invoice: INV-2203, Customer: Harlow Bakery, Amount: 2310, Status: open. Revenue for the quarter totals 4410 with one overdue payment. Overdue invoices should receive a payment reminder after seven days.",
  },
  {
    name: "support-call-0412.mp3",
    mime: "audio/mpeg",
    size: "3.1 MB",
    content:
      "Customer: Hi, my boiler stopped working this morning and there is no hot water. Agent: Sorry to hear that. Is the pressure gauge showing below one bar? Customer: Yes, it is nearly zero. Agent: That usually means a leak or the system needs repressurising. I can book an engineer for tomorrow morning. Customer: Tomorrow works, thank you. Agent: Booked for nine o clock, you will get a confirmation message.",
  },
  {
    name: "warehouse-safety-briefing.mp4",
    mime: "video/mp4",
    size: "48 MB",
    content:
      "Safety briefing for the Marlow distribution warehouse. Forklift drivers must complete certification before operating equipment. High visibility vests are required on the loading dock at all times. Keep fire exits and aisles clear of pallets. Report every near miss to the shift supervisor so incidents can be investigated. Keyframe caption: worker in hard hat inspecting pallet racking.",
  },
  {
    name: "receipt-scan.jpg",
    mime: "image/jpeg",
    size: "640 KB",
    content:
      "Copper Kettle Cafe. Receipt number 88213. Two flat white coffee 7.80. One sourdough sandwich 6.50. Total 14.30 paid by card. Thank you for visiting. VAT included in the total.",
  },
  {
    name: "maths-fractions-lesson.txt",
    mime: "text/plain",
    size: "1 KB",
    content:
      "This fictional lesson introduces equivalent fractions. Pupils name the numerator and denominator, then use a number line to compare fractions. In a second activity they measure length with a ruler and record each measurement in centimetres. The exit question asks pupils to explain why two fractions can represent the same quantity.",
  },
];

const strands = [
  { name: "Number and fractions", cues: ["fractions", "numerator", "denominator"] },
  { name: "Measurement", cues: ["length", "ruler", "centimetres"] },
  { name: "Geometry", cues: ["angle", "triangle", "polygon"] },
  { name: "Data and probability", cues: ["probability", "frequency", "outcome"] },
] as const;

export function curriculumCoverage(text: string) {
  const words = new Set(tokenize(text));
  return strands.map(({ name, cues }) => ({
    name,
    hits: cues.filter((cue) => tokenize(cue).some((word) => words.has(word))),
  }));
}

export const TAXONOMY: Record<string, string[]> = {
  Finance: ["invoice", "payment", "revenue", "amount", "paid", "overdue", "expense", "total", "vat", "receipt", "interest"],
  Legal: ["agreement", "contract", "liable", "arbitration", "terminate", "jurisdiction", "notice", "term"],
  "People & HR": ["employee", "leave", "probation", "manager", "pension", "training", "handbook", "benefit"],
  Product: ["roadmap", "launch", "feature", "dashboard", "app", "release", "request"],
  "Customer support": ["customer", "booked", "engineer", "confirmation", "complaint", "agent", "book"],
  "Health & safety": ["safety", "forklift", "fire", "incident", "hazard", "vest", "near", "certification"],
  Logistics: ["delivery", "route", "fleet", "driver", "warehouse", "pallet", "dispatch", "tracking"],
};

const STOP_BY_LANG: Record<string, string[]> = {
  English: ["the", "and", "of", "to", "is", "in", "for", "with", "that", "will", "be", "are", "your", "you", "on", "this"],
  Spanish: ["el", "la", "de", "que", "y", "en", "los", "las", "por", "con", "para", "una", "es", "del"],
  French: ["le", "la", "les", "de", "et", "des", "est", "une", "pour", "dans", "que", "qui", "du", "sur"],
  German: ["der", "die", "das", "und", "ist", "nicht", "mit", "ein", "eine", "zu", "den", "von", "auf", "für"],
};

/** Stop-word frequency language guess. Returns language and the share of words that were its stop words. */
export function guessLanguage(text: string): { language: string; confidence: number } {
  const words = text.toLowerCase().match(/[a-zà-ÿ]+/g) ?? [];
  if (words.length < 5) return { language: "Undetermined", confidence: 0 };
  let best = "Undetermined";
  let bestHits = 0;
  for (const [lang, stops] of Object.entries(STOP_BY_LANG)) {
    const set = new Set(stops);
    const hits = words.filter((w) => set.has(w)).length;
    if (hits > bestHits) {
      best = lang;
      bestHits = hits;
    }
  }
  return bestHits === 0 ? { language: "Undetermined", confidence: 0 } : { language: best, confidence: bestHits / words.length };
}

export function wordCount(text: string): number {
  return (text.match(/\S+/g) ?? []).length;
}

/** Minutes at 230 words per minute, rounded up, minimum 1 for non-empty text. */
export function readingMinutes(words: number): number {
  return words === 0 ? 0 : Math.max(1, Math.ceil(words / 230));
}

/** Top TF-IDF terms for `text` relative to a corpus of other texts. */
export function topKeywords(text: string, corpus: string[], k = 6): { term: string; weight: number }[] {
  const tf = new Map<string, number>();
  for (const t of tokenize(text)) if (!/^\d+$/.test(t)) tf.set(t, (tf.get(t) ?? 0) + 1);
  const docs = corpus.map((c) => new Set(tokenize(c)));
  const n = docs.length + 1;
  const out: { term: string; weight: number }[] = [];
  tf.forEach((f, term) => {
    const df = 1 + docs.filter((d) => d.has(term)).length;
    out.push({ term, weight: (1 + Math.log(f)) * Math.log(1 + n / df) });
  });
  return out.sort((a, b) => b.weight - a.weight || a.term.localeCompare(b.term)).slice(0, k);
}

export function splitSentences(text: string): string[] {
  return (text.match(/[^.!?]+(?:[.!?]+|$)/g) ?? []).map((s) => s.trim()).filter((s) => wordCount(s) >= 3);
}

/** Extractive summary: sentences scored by summed keyword weight / length, top `n` kept in original order. */
export function summarize(text: string, keywords: { term: string; weight: number }[], n = 2): string[] {
  const w = new Map(keywords.map((k) => [k.term, k.weight]));
  const sents = splitSentences(text);
  const scored = sents.map((s, i) => {
    const toks = tokenize(s);
    const score = toks.reduce((a, t) => a + (w.get(t) ?? 0), 0) / Math.sqrt(Math.max(1, toks.length));
    return { s, i, score };
  });
  return scored
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, n)
    .sort((a, b) => a.i - b.i)
    .map((x) => x.s);
}

/** Labels from the keyword taxonomy: a label applies when ≥2 of its terms occur. */
export function classify(text: string): { label: string; hits: string[] }[] {
  const toks = new Set(tokenize(text));
  const out: { label: string; hits: string[] }[] = [];
  for (const [label, terms] of Object.entries(TAXONOMY)) {
    const hits = Array.from(new Set(terms.map((t) => tokenize(t)[0] ?? t))).filter((t) => toks.has(t));
    if (hits.length >= 2) out.push({ label, hits });
  }
  return out.sort((a, b) => b.hits.length - a.hits.length);
}

export type Processed = {
  name: string;
  extractor: Extractor;
  text: string;
  words: number;
  minutes: number;
  language: { language: string; confidence: number };
  keywords: { term: string; weight: number }[];
  summary: string[];
  labels: { label: string; hits: string[] }[];
};

/** Run extract → metadata → enrichment for one file, with `corpus` used for IDF. */
export function processDocument(name: string, mime: string, raw: string, corpus: string[]): Processed {
  const extractor = detectFormat(name, mime);
  const text = (extractor.format === "markdown" ? stripMarkdown(raw) : raw).replace(/\s+/g, " ").trim();
  const words = wordCount(text);
  const keywords = topKeywords(text, corpus);
  return {
    name,
    extractor,
    text,
    words,
    minutes: readingMinutes(words),
    language: guessLanguage(text),
    keywords,
    summary: summarize(text, keywords),
    labels: classify(text),
  };
}

export type IndexedDoc = Doc & { name: string };

export function buildIndex(docs: Processed[]): BM25<IndexedDoc> {
  return new BM25(docs.map((d) => ({ id: d.name, name: d.name, text: d.text })));
}
