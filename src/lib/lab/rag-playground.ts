/**
 * RAG playground logic: chunking a fictional knowledge base, lexical ranking
 * (BM25 or TF-IDF cosine — NOT embeddings), context assembly with numbered
 * citations, and a purely extractive answer (no text is generated).
 */
import { BM25, TfIdf, chunkText, stem, tokenize, type Doc } from "@/lib/retrieval";

export type KbDoc = { id: string; title: string; text: string };

/** Fictional product: the Trackwell T4 fleet tracker. */
export const KB: KbDoc[] = [
  {
    id: "install",
    title: "Installing the T4",
    text: "The Trackwell T4 mounts under the dashboard and connects to the vehicle's OBD-II port. Route the antenna cable away from metal panels so the GPS receiver has a clear view of the sky. After installation the status LED blinks amber while the device searches for satellites. A first fix usually takes under two minutes outdoors. Do not install the T4 in the engine bay because operating temperature is limited to 70 degrees Celsius.",
  },
  {
    id: "led",
    title: "Status LED codes",
    text: "Solid green means the T4 has a GPS fix and a cellular connection. Blinking amber means the device is searching for satellites. Blinking red means there is no cellular connection; data is buffered locally and uploaded when coverage returns. Solid red means the internal battery is below ten percent. Alternating red and green indicates a firmware update is in progress; do not disconnect power until the LED returns to solid green.",
  },
  {
    id: "battery",
    title: "Power and backup battery",
    text: "The T4 draws power from the vehicle's 12 volt or 24 volt supply. An internal backup battery keeps the device reporting for up to 48 hours if the main supply is cut, which is useful for detecting tampering. In sleep mode the T4 draws less than 3 milliamps so it will not drain a parked vehicle's battery. The backup battery should be replaced every three years.",
  },
  {
    id: "reporting",
    title: "Reporting intervals",
    text: "By default the T4 reports position every 30 seconds while the ignition is on and every 6 hours while parked. Intervals can be changed from the fleet console under Device settings. Shorter intervals give smoother trip replays but use more mobile data. Harsh braking, harsh acceleration and impact events are always reported immediately regardless of the interval.",
  },
  {
    id: "geofence",
    title: "Geofences and alerts",
    text: "Geofences are polygons drawn in the fleet console. The T4 evaluates geofences on the device, so entry and exit alerts fire even when the cellular connection is poor. Each device stores up to 200 geofences. Alerts can be sent by email or to a webhook endpoint. To reduce noise, set a dwell time so an alert only fires after the vehicle has stayed inside the zone for a number of minutes.",
  },
  {
    id: "fuel",
    title: "Fuel level sensor",
    text: "An optional capacitive fuel sensor connects to the T4 auxiliary input. The sensor must be calibrated after installation by filling the tank in measured steps and recording the reading at each step. Sudden drops in fuel level while the ignition is off are flagged as possible theft. Refuelling events are detected when the level rises by more than five percent within ten minutes.",
  },
  {
    id: "firmware",
    title: "Firmware updates",
    text: "Firmware updates are delivered over the air when the vehicle is parked and the T4 has a strong cellular signal. An update takes about four minutes. If power is lost during an update the device rolls back to the previous firmware automatically. You can check the installed firmware version in the fleet console on the device details page.",
  },
  {
    id: "troubleshoot",
    title: "Troubleshooting",
    text: "If a vehicle shows no position for more than an hour, first check the status LED. A blinking red LED points to cellular coverage, not a faulty device. If the LED is off, check the fuse on the power harness. Position jumps in dense city centres are caused by satellite signal reflections and are filtered by the console's trip smoothing. If problems persist, perform a remote reboot from the console before booking a technician visit.",
  },
];

export const EXAMPLE_QUESTIONS = [
  "What does a blinking red LED mean?",
  "How long does the backup battery last?",
  "How often does the device report position when parked?",
  "How is fuel theft detected?",
  "What happens if power is lost during a firmware update?",
  "Why does the position jump in city centres?",
];

export type Chunk = Doc & { docId: string; title: string; index: number };

export function buildChunks(docs: KbDoc[], size: number, overlap: number): Chunk[] {
  const ov = Math.max(0, Math.min(overlap, size - 1));
  const out: Chunk[] = [];
  for (const d of docs) {
    chunkText(d.text, size, ov).forEach((text, index) => out.push({ id: `${d.id}#${index + 1}`, docId: d.id, title: d.title, index, text }));
  }
  return out;
}

export type Method = "bm25" | "tfidf";
export type Ranked = { chunk: Chunk; score: number; matched: string[] };

export function rank(chunks: Chunk[], query: string, method: Method, k: number): Ranked[] {
  const engine = method === "bm25" ? new BM25(chunks) : new TfIdf(chunks);
  return engine.search(query, k).map((r) => ({ chunk: r.doc, score: r.score, matched: r.matched }));
}

/** Split text into word / non-word segments, flagging words whose stem is in `terms`. */
export function highlight(text: string, terms: string[]): { text: string; hit: boolean }[] {
  const set = new Set(terms);
  const parts = text.split(/([A-Za-z0-9+#]+(?:[.'-][A-Za-z0-9]+)*)/);
  return parts.filter((p) => p.length > 0).map((p) => {
    const toks = /[A-Za-z0-9]/.test(p) ? tokenize(p) : [];
    const hit = toks.length > 0 && toks.some((t) => set.has(t) || set.has(stem(t)));
    return { text: p, hit };
  });
}

export function splitSentences(text: string): string[] {
  return (text.match(/[^.!?]+(?:[.!?]+|$)/g) ?? []).map((s) => s.trim()).filter(Boolean);
}

export type AnswerSentence = { text: string; cite: number; overlap: number };

/**
 * Extractive answer: score every full sentence in the retrieved chunks by how
 * many distinct query terms it contains (ties → earlier citation), keep the
 * best `max`, de-duplicate overlapping text, and keep citation numbers.
 * Sentence fragments created by word-window chunking (no capital start) are skipped.
 */
export function extractiveAnswer(query: string, ranked: Ranked[], max = 2): AnswerSentence[] {
  const q = new Set(tokenize(query));
  if (!q.size) return [];
  const cands: AnswerSentence[] = [];
  const seen = new Set<string>();
  ranked.forEach((r, i) => {
    for (const s of splitSentences(r.chunk.text)) {
      if (!/^[A-Z]/.test(s) || !/[.!?]$/.test(s)) continue;
      const key = s.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const overlap = new Set(tokenize(s).filter((t) => q.has(t))).size;
      if (overlap > 0) cands.push({ text: s, cite: i + 1, overlap });
    }
  });
  return cands.sort((a, b) => b.overlap - a.overlap || a.cite - b.cite).slice(0, max);
}
