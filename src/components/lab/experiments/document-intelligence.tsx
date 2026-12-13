"use client";

import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent } from "react";
import { Button, Panel, Stat, cx } from "@/components/ui/controls";
import { useReducedMotion } from "@/lib/prefs";
import { tokenize } from "@/lib/retrieval";
import { SAMPLES, buildIndex, curriculumCoverage, detectFormat, processDocument, splitSentences, type Processed } from "@/lib/lab/doc-pipeline";

type RawFile = { name: string; mime: string; size: string; raw: string; uploaded: boolean };

const STAGES = ["Detect format", "Extract", "Metadata", "Enrichment", "Index"] as const;
const MAX_BYTES = 200_000;
const STEP_MS = 380;

function fmtBytes(n: number) {
  return n < 1024 ? `${n} B` : `${(n / 1024).toFixed(1)} KB`;
}

export default function DocumentIntelligence() {
  const reduced = useReducedMotion();
  const fileId = useId();
  const searchId = useId();
  const [files, setFiles] = useState<RawFile[]>(() => SAMPLES.map((s) => ({ name: s.name, mime: s.mime, size: s.size, raw: s.content, uploaded: false })));
  const [indexed, setIndexed] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState("Pick a file to run the pipeline.");
  const [query, setQuery] = useState("equivalent fractions");
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const processed = useMemo(() => {
    const map = new Map<string, Processed>();
    files.forEach((f, i) => {
      const corpus = files.filter((_, j) => j !== i).map((x) => x.raw);
      map.set(f.name, processDocument(f.name, f.mime, f.raw, corpus));
    });
    return map;
  }, [files]);

  const index = useMemo(() => buildIndex(indexed.map((n) => processed.get(n)).filter((p): p is Processed => !!p)), [indexed, processed]);
  const results = useMemo(() => (query.trim() && indexed.length ? index.search(query, 5) : []), [index, query, indexed.length]);

  const current = selected ? processed.get(selected) : undefined;
  const currentFile = files.find((f) => f.name === selected);
  const coverage = current ? curriculumCoverage(current.text) : [];

  function run(name: string) {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setSelected(name);
    const addToIndex = () => setIndexed((ix) => (ix.includes(name) ? ix : [...ix, name]));
    if (reduced) {
      setStep(STAGES.length);
      addToIndex();
      setStatus(`${name} processed and indexed.`);
      return;
    }
    setStep(1);
    setStatus(`Processing ${name}…`);
    for (let i = 2; i <= STAGES.length; i++) timers.current.push(window.setTimeout(() => setStep(i), STEP_MS * (i - 1)));
    timers.current.push(
      window.setTimeout(() => {
        addToIndex();
        setStatus(`${name} processed and indexed.`);
      }, STEP_MS * (STAGES.length - 1)),
    );
  }

  function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const det = detectFormat(file.name, file.type);
    if (det.format !== "text" && det.format !== "markdown") {
      setStatus(`${file.name}: only .txt and .md files are read for real here. Binary formats are represented by the synthetic samples.`);
      return;
    }
    if (file.size > MAX_BYTES) {
      setStatus(`${file.name} is ${fmtBytes(file.size)}; the limit is ${fmtBytes(MAX_BYTES)}.`);
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => setStatus(`Could not read ${file.name}.`);
    reader.onload = () => {
      const raw = typeof reader.result === "string" ? reader.result : "";
      if (!raw.trim()) {
        setStatus(`${file.name} is empty.`);
        return;
      }
      setFiles((fs) => [...fs.filter((f) => f.name !== file.name), { name: file.name, mime: file.type || "text/plain", size: fmtBytes(file.size), raw, uploaded: true }]);
      setIndexed((ix) => ix.filter((n) => n !== file.name));
      run(file.name);
    };
    reader.readAsText(file);
  }

  const vis = (i: number) => step > i;
  const terms = new Set(tokenize(query));

  return (
    <div className="flex flex-col gap-6">
      <p className="text-ink-2">Pick a sample or open your own .txt or .md file, follow it through the pipeline, then search everything you have indexed.</p>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
        <section aria-label="Files" className="flex min-w-0 flex-col gap-3">
          <h3 className="text-sm text-ink-2">Files</h3>
          <ul className="flex flex-col gap-1">
            {files.map((f) => {
              const det = detectFormat(f.name, f.mime);
              return (
                <li key={f.name}>
                  <button
                    type="button"
                    onClick={() => run(f.name)}
                    aria-pressed={selected === f.name}
                    className={cx(
                      "flex w-full items-center justify-between gap-2 rounded-md border px-3 py-2 text-left text-sm",
                      selected === f.name ? "border-signal" : "border-rule hover:border-rule-strong",
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-ink">{f.name}</span>
                      <span className="text-xs text-ink-3">
                        {det.label} · {f.size} · {f.uploaded ? "your file, read locally" : det.synthetic ? "synthetic content" : "sample"}
                      </span>
                    </span>
                    {indexed.includes(f.name) && <span className="shrink-0 text-xs text-ok">indexed</span>}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={fileId} className="text-sm text-ink-2">
              Open a .txt or .md file
            </label>
            <input
              id={fileId}
              type="file"
              accept=".txt,.md,.markdown,text/plain,text/markdown"
              onChange={onFile}
              className="w-full min-w-0 text-sm text-ink-2 file:mr-3 file:rounded-full file:border file:border-rule-strong file:bg-transparent file:px-3 file:py-1.5 file:text-ink"
            />
            <span className="text-xs text-ink-3">Read in your browser with FileReader. Nothing is uploaded.</span>
          </div>
          <Button
            onClick={() => {
              timers.current.forEach((timer) => window.clearTimeout(timer));
              timers.current = [];
              setIndexed(files.map((f) => f.name));
              if (selected) setStep(STAGES.length);
              setStatus(`Indexed all ${files.length} files.`);
            }}
          >
            Index all files
          </Button>
        </section>

        <div className="flex min-w-0 flex-col gap-4">
          <p aria-live="polite" className="text-sm text-ink-2">
            {status}
          </p>
          <ol className="grid grid-cols-1 gap-px overflow-hidden rounded-md border border-rule bg-rule sm:grid-cols-5" aria-label="Pipeline stages">
            {STAGES.map((s, i) => (
              <li key={s} className={cx("flex items-center gap-2 bg-bg px-3 py-2 text-sm", step === i + 1 && step < STAGES.length && "bg-signal-dim")}>
                <span aria-hidden className={cx("size-2 shrink-0 rounded-full", vis(i) ? (step === i + 1 && step < STAGES.length ? "bg-signal" : "bg-ok") : "bg-rule-strong")} />
                <span className={vis(i) ? "text-ink" : "text-ink-3"}>{s}</span>
                <span className="sr-only">{vis(i) ? "done" : "pending"}</span>
              </li>
            ))}
          </ol>

          {current && currentFile ? (
            <div className="grid gap-4 xl:grid-cols-2">
              <Panel label="Extraction" className={cx("min-w-0", !vis(1) && "opacity-40")}>
                <h3 className="text-sm text-ink-2">1–2 · Format and extraction</h3>
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                  <dt className="text-ink-3">Format</dt>
                  <dd className="text-ink">{current.extractor.label}</dd>
                  <dt className="text-ink-3">Extractor</dt>
                  <dd className="text-ink">{vis(1) ? current.extractor.extractor : "…"}</dd>
                  <dt className="text-ink-3">Source</dt>
                  <dd className={current.extractor.synthetic ? "text-warn" : "text-ok"}>
                    {current.extractor.synthetic ? "Synthetic sample text (no binary parsing here)" : "Real text, processed in your browser"}
                  </dd>
                </dl>
                {vis(1) && (
                  <pre tabIndex={0} className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-md border border-rule bg-bg p-2 font-mono text-[0.78rem] leading-relaxed text-ink-2">
                    {current.text.slice(0, 1500)}
                    {current.text.length > 1500 ? "…" : ""}
                  </pre>
                )}
              </Panel>

              <Panel label="Metadata" className={cx("min-w-0", !vis(2) && "opacity-40")}>
                <h3 className="text-sm text-ink-2">3 · Metadata (computed)</h3>
                {vis(2) ? (
                  <>
                    <div className="mt-2 grid grid-cols-3 gap-3">
                      <Stat label="Words" value={current.words} />
                      <Stat label="Read" value={`${current.minutes} min`} />
                      <Stat label="Language" value={<span className="text-base">{current.language.language}</span>} hint={current.language.confidence ? `${(current.language.confidence * 100).toFixed(0)}% stop words` : undefined} />
                    </div>
                    <h5 className="mt-3 text-xs text-ink-3">Top keywords (TF-IDF across the corpus)</h5>
                    <ul className="mt-1 flex flex-wrap gap-1.5">
                      {current.keywords.map((k) => (
                        <li key={k.term} className="rounded-full border border-rule px-2 py-0.5 font-mono text-xs text-ink-2">
                          {k.term} <span className="text-ink-3">{k.weight.toFixed(2)}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="mt-2 text-sm text-ink-3">Waiting.</p>
                )}
              </Panel>

              <Panel label="Enrichment" className={cx("min-w-0 xl:col-span-2", !vis(3) && "opacity-40")}>
                <h3 className="text-sm text-ink-2">4 · Enrichment (computed, extractive)</h3>
                {vis(3) ? (
                  <div className="mt-2 grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                    <div>
                      <h5 className="text-xs text-ink-3">Summary: top-weighted sentences, in original order</h5>
                      <p className="mt-1 text-sm leading-relaxed text-ink">{current.summary.join(" ") || "Too short to summarise."}</p>
                    </div>
                    <div>
                      <h5 className="text-xs text-ink-3">Labels (keyword taxonomy, ≥2 hits)</h5>
                      {current.labels.length ? (
                        <ul className="mt-1 flex flex-col gap-1 text-sm">
                          {current.labels.map((l) => (
                            <li key={l.label}>
                              <span className="text-ink">{l.label}</span> <span className="text-xs text-ink-3">({l.hits.join(", ")})</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1 text-sm text-ink-3">No label reached two keyword hits.</p>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-ink-3">Waiting.</p>
                )}
              </Panel>
              {vis(3) && (
                <Panel label="Curriculum coverage" className="min-w-0 xl:col-span-2">
                  <h3 className="text-sm font-semibold">Curriculum coverage preview</h3>
                  <p className="mt-1 text-sm text-ink-2">A fictional maths taxonomy checks the extracted text. Two matching cues mark a strand as covered.</p>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {coverage.map(({ name, hits }) => (
                      <li key={name} className="rounded-md border border-rule px-3 py-2 text-sm">
                        <span className="block text-ink">{name}</span>
                        <span className={hits.length >= 2 ? "text-ok" : "text-ink-3"}>
                          {hits.length >= 2 ? `Covered · ${hits.join(", ")}` : "Needs review · fewer than two cues"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </Panel>
              )}
            </div>
          ) : (
            <p className="text-sm text-ink-3">No file selected.</p>
          )}
        </div>
      </div>

      <section aria-label="Search indexed documents" className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={searchId} className="text-sm text-ink-2">
            Search indexed documents (BM25, {indexed.length} indexed)
          </label>
          <input
            id={searchId}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-h-10 w-full min-w-0 rounded-md border border-rule-strong bg-bg px-3 text-ink"
            autoComplete="off"
          />
        </div>
        <ol aria-live="polite" className="flex flex-col gap-2">
          {indexed.length === 0 && <li className="text-sm text-ink-3">Nothing indexed yet. Process a file or press “Index all files”.</li>}
          {indexed.length > 0 && query.trim() && results.length === 0 && <li className="text-sm text-ink-3">No indexed document contains those terms.</li>}
          {results.map((r) => {
            const sentence = splitSentences(r.doc.text).find((s) => tokenize(s).some((t) => terms.has(t))) ?? r.doc.text.slice(0, 160);
            return (
              <li key={r.doc.id} className="rounded-md border border-rule px-3 py-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                  <button type="button" onClick={() => run(r.doc.name)} className="text-left text-ink underline decoration-rule-strong underline-offset-4 hover:text-signal">
                    {r.doc.name}
                  </button>
                  <span className="font-mono text-xs text-ink-2">
                    {r.score.toFixed(3)} · {r.matched.join(", ")}
                  </span>
                </div>
                <p className="mt-1 text-sm text-ink-2">{sentence}</p>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
