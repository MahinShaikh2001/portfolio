/**
 * Lexical retrieval used by the RAG playground and the Ask Mahin assistant.
 * This is BM25 and TF-IDF cosine similarity — keyword statistics, NOT neural
 * embeddings. The UI labels it accordingly.
 */

const STOP = new Set(
  "a an and are as at be but by can do does for from has have he her his how i in is it its me my of on or our she so that the their them they this to was we what when where which who why will with you your about into also than then there these those been being did had just more most not only over such very".split(
    " ",
  ),
);

/** Light stemmer: enough to match "agents"→"agent", "tested"→"test" without over-merging. */
export function stem(w: string): string {
  if (w.length <= 4) return w;
  for (const suf of ["ations", "ation", "ings", "ing", "ies", "ied", "ers", "er", "ed", "es", "s"]) {
    if (w.endsWith(suf) && w.length - suf.length >= 3) {
      const base = w.slice(0, -suf.length);
      return suf === "ies" || suf === "ied" ? base + "y" : base;
    }
  }
  return w;
}

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#./\s-]/g, " ")
    .split(/[\s/-]+/)
    .map((t) => t.replace(/^[.]+|[.]+$/g, ""))
    .filter((t) => t.length > 1 && !STOP.has(t))
    .map(stem);
}

export type Doc = { id: string; text: string };
export type Scored<T extends Doc> = { doc: T; score: number; matched: string[] };

export class BM25<T extends Doc> {
  private tf: Map<string, number>[] = [];
  private len: number[] = [];
  private df = new Map<string, number>();
  private avgdl = 0;
  constructor(
    public readonly docs: T[],
    private k1 = 1.4,
    private b = 0.75,
  ) {
    for (const d of docs) {
      const toks = tokenize(d.text);
      const m = new Map<string, number>();
      for (const t of toks) m.set(t, (m.get(t) ?? 0) + 1);
      this.tf.push(m);
      this.len.push(toks.length);
      for (const t of m.keys()) this.df.set(t, (this.df.get(t) ?? 0) + 1);
    }
    this.avgdl = this.len.reduce((a, b) => a + b, 0) / Math.max(1, docs.length);
  }
  idf(term: string): number {
    const n = this.docs.length;
    const df = this.df.get(term) ?? 0;
    return Math.log(1 + (n - df + 0.5) / (df + 0.5));
  }
  search(query: string, k = 5): Scored<T>[] {
    const q = Array.from(new Set(tokenize(query)));
    const out: Scored<T>[] = [];
    this.docs.forEach((doc, i) => {
      let score = 0;
      const matched: string[] = [];
      for (const term of q) {
        const f = this.tf[i].get(term);
        if (!f) continue;
        matched.push(term);
        const denom = f + this.k1 * (1 - this.b + (this.b * this.len[i]) / (this.avgdl || 1));
        score += this.idf(term) * ((f * (this.k1 + 1)) / denom);
      }
      if (score > 0) out.push({ doc, score, matched });
    });
    return out.sort((a, b) => b.score - a.score).slice(0, k);
  }
}

/** TF-IDF vectors + cosine similarity. */
export class TfIdf<T extends Doc> {
  private vecs: Map<string, number>[] = [];
  private norms: number[] = [];
  private idf = new Map<string, number>();
  constructor(public readonly docs: T[]) {
    const tfs = docs.map((d) => {
      const m = new Map<string, number>();
      for (const t of tokenize(d.text)) m.set(t, (m.get(t) ?? 0) + 1);
      return m;
    });
    const df = new Map<string, number>();
    tfs.forEach((m) => m.forEach((_, t) => df.set(t, (df.get(t) ?? 0) + 1)));
    df.forEach((v, t) => this.idf.set(t, Math.log((1 + docs.length) / (1 + v)) + 1));
    this.vecs = tfs.map((m) => {
      const v = new Map<string, number>();
      m.forEach((f, t) => v.set(t, (1 + Math.log(f)) * (this.idf.get(t) ?? 0)));
      return v;
    });
    this.norms = this.vecs.map((v) => Math.sqrt(Array.from(v.values()).reduce((a, x) => a + x * x, 0)));
  }
  search(query: string, k = 5): Scored<T>[] {
    const qm = new Map<string, number>();
    for (const t of tokenize(query)) qm.set(t, (qm.get(t) ?? 0) + 1);
    const qv = new Map<string, number>();
    qm.forEach((f, t) => {
      const idf = this.idf.get(t);
      if (idf) qv.set(t, (1 + Math.log(f)) * idf);
    });
    const qn = Math.sqrt(Array.from(qv.values()).reduce((a, x) => a + x * x, 0));
    if (!qn) return [];
    const out: Scored<T>[] = [];
    this.vecs.forEach((v, i) => {
      let dot = 0;
      const matched: string[] = [];
      qv.forEach((w, t) => {
        const x = v.get(t);
        if (x) {
          dot += w * x;
          matched.push(t);
        }
      });
      if (dot > 0) out.push({ doc: this.docs[i], score: dot / (qn * (this.norms[i] || 1)), matched });
    });
    return out.sort((a, b) => b.score - a.score).slice(0, k);
  }
}

/** Split text into overlapping word-window chunks. */
export function chunkText(text: string, size = 60, overlap = 15): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length <= size) return [words.join(" ")];
  const step = Math.max(1, size - overlap);
  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += step) {
    chunks.push(words.slice(i, i + size).join(" "));
    if (i + size >= words.length) break;
  }
  return chunks;
}
