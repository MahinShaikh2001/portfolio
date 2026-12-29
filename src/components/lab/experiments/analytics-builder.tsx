"use client";

import { useId, useMemo, useState } from "react";
import { Button, Segmented, Slider, cx } from "@/components/ui/controls";
import { DATASETS, type Dataset } from "@/lib/ml/analytics-data";
import { argError, buildReport, detectType, OPS, runFormula, type Column, type FormulaSpec, type OpDef, type OpResult } from "@/lib/ml/formula-engine";

type DatasetId = "trips" | "gps" | "maintenance";

const DEFAULTS: Record<DatasetId, Omit<FormulaSpec, "id">[]> = {
  trips: [
    { op: "duration_sum", inputs: { x: "duration" }, params: {} },
    { op: "correlation", inputs: { x: "distance_km", y: "fuel_l" }, params: {} },
    { op: "zscore_outliers", inputs: { x: "duration" }, params: { threshold: 2 } },
    { op: "mean", inputs: { x: "harsh_braking" }, params: {} },
  ],
  gps: [
    { op: "haversine_total", inputs: { x: "position" }, params: {} },
    { op: "moving_average", inputs: { x: "speed_kmh" }, params: { window: 3 } },
    { op: "zscore_outliers", inputs: { x: "coolant_c" }, params: { threshold: 2.5 } },
  ],
  maintenance: [
    { op: "regression", inputs: { x: "odometer_km", y: "cost_gbp" }, params: {} },
    { op: "median", inputs: { x: "downtime" }, params: {} },
    { op: "count", inputs: { x: "under_warranty" }, params: {} },
  ],
};

const withIds = (f: Omit<FormulaSpec, "id">[]): FormulaSpec[] => f.map((x, i) => ({ ...x, id: `f${i + 1}` }));

function toColumns(d: Dataset): (Column & { evidence: string })[] {
  return d.columns.map((name, i) => {
    const values = d.rows.map((r) => r[i]);
    const t = detectType(values);
    return { name, type: t.type, values, evidence: t.evidence };
  });
}

function opUnavailable(op: OpDef, cols: Column[]): string | null {
  for (const a of op.args) if (!cols.some((c) => !argError(a, c.type))) return `no ${a.accepts.join("/")} column`;
  return null;
}

function draftFor(op: OpDef, cols: Column[]): Omit<FormulaSpec, "id"> {
  const inputs: Record<string, string> = {};
  op.args.forEach((a, i) => {
    const ok = cols.filter((c) => !argError(a, c.type));
    inputs[a.name] = (ok[i] ?? ok[0])?.name ?? "";
  });
  const params: Record<string, number> = {};
  op.params?.forEach((p) => (params[p.name] = p.default));
  return { op: op.id, inputs, params };
}

const describe = (f: Omit<FormulaSpec, "id">) => {
  const p = Object.entries(f.params).map(([k, v]) => `${k}=${v}`);
  return `${f.op}(${[...Object.values(f.inputs), ...p].join(", ")})`;
};

const TYPE_TONE: Record<string, string> = {
  numeric: "text-ink",
  duration: "text-ok",
  geo: "text-warn",
  boolean: "text-ink-2",
  string: "text-ink-3",
};

export default function AnalyticsBuilderExperiment() {
  const [dsId, setDsId] = useState<DatasetId>("trips");
  const dataset = DATASETS.find((d) => d.id === dsId)!;
  const columns = useMemo(() => toColumns(dataset), [dataset]);
  const [formulas, setFormulas] = useState<FormulaSpec[]>(() => withIds(DEFAULTS.trips));
  const [draft, setDraft] = useState<Omit<FormulaSpec, "id">>(() => draftFor(OPS[0], toColumns(DATASETS[0])));
  const [ran, setRan] = useState<{ results: { spec: FormulaSpec; out: OpResult | null; error: string | null }[]; report: string } | null>(null);
  const opId = useId();

  const switchDataset = (id: DatasetId) => {
    const d = DATASETS.find((x) => x.id === id)!;
    const cols = toColumns(d);
    setDsId(id);
    setFormulas(withIds(DEFAULTS[id]));
    const firstOk = OPS.find((o) => !opUnavailable(o, cols)) ?? OPS[0];
    setDraft(draftFor(firstOk, cols));
    setRan(null);
  };

  const op = OPS.find((o) => o.id === draft.op)!;
  const draftErrors = op.args.map((a) => {
    const c = columns.find((col) => col.name === draft.inputs[a.name]);
    return c ? argError(a, c.type) : "choose a column";
  });
  const draftValid = draftErrors.every((e) => e === null);

  const add = () => {
    if (!draftValid) return;
    const next = Math.max(0, ...formulas.map((f) => Number(f.id.slice(1)))) + 1;
    setFormulas([...formulas, { ...draft, id: `f${next}` }]);
  };

  const run = () => {
    const results = formulas.map((spec) => {
      try {
        return { spec, out: runFormula(spec, columns), error: null };
      } catch (e) {
        return { spec, out: null, error: e instanceof Error ? e.message : String(e) };
      }
    });
    setRan({ results, report: JSON.stringify(buildReport(dataset.id, columns, formulas), null, 2) });
  };

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <p className="text-ink-2">
        Pick a dataset, check how each column was typed, then compose formulas and run the report. Operations only accept columns of a compatible type.
      </p>

      <Segmented
        label="Dataset"
        value={dsId}
        onChange={switchDataset}
        options={DATASETS.map((d) => ({ value: d.id as DatasetId, label: d.label }))}
      />
      <p className="-mt-3 text-sm text-ink-3">{dataset.description} Synthetic; every value arrives as a string.</p>

      <section aria-label="Detected column types" className="flex flex-col gap-2">
        <h3 className="text-sm text-ink-2">1 · Detected types</h3>
        <div className="min-w-0 overflow-x-auto rounded-md border border-rule" tabIndex={0}>
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-rule text-left text-ink-3">
                <th className="px-3 py-1.5 font-normal">Column</th>
                <th className="px-3 py-1.5 font-normal">Type</th>
                <th className="px-3 py-1.5 font-normal">Evidence</th>
                <th className="px-3 py-1.5 font-normal">Sample</th>
              </tr>
            </thead>
            <tbody>
              {columns.map((c) => (
                <tr key={c.name} className="border-b border-rule last:border-0">
                  <td className="px-3 py-1.5 font-mono text-[0.8rem] text-ink">{c.name}</td>
                  <td className={cx("px-3 py-1.5 font-mono text-[0.8rem]", TYPE_TONE[c.type])}>{c.type}</td>
                  <td className="px-3 py-1.5 text-ink-2">{c.evidence}</td>
                  <td className="px-3 py-1.5 font-mono text-[0.8rem] whitespace-nowrap text-ink-3">{c.values[0]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-label="Compose formulas" className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-3">
          <h3 className="text-sm text-ink-2">2 · Compose a formula</h3>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={opId} className="text-sm text-ink-2">
              Operation
            </label>
            <select
              id={opId}
              value={draft.op}
              onChange={(e) => setDraft(draftFor(OPS.find((o) => o.id === e.target.value)!, columns))}
              className="min-h-10 rounded-md border border-rule-strong bg-bg px-3 text-ink"
            >
              {OPS.map((o) => {
                const why = opUnavailable(o, columns);
                return (
                  <option key={o.id} value={o.id} disabled={!!why}>
                    {o.label}
                    {why ? ` — unavailable: ${why}` : ""}
                  </option>
                );
              })}
            </select>
            <p className="text-sm text-ink-3">{op.description}</p>
          </div>
          {op.args.map((a, i) => (
            <ArgSelect
              key={`${op.id}-${a.name}`}
              label={a.label}
              accepts={a.accepts.join(" or ")}
              value={draft.inputs[a.name] ?? ""}
              columns={columns.map((c) => ({ name: c.name, type: c.type, why: argError(a, c.type) }))}
              error={draftErrors[i]}
              onChange={(v) => setDraft({ ...draft, inputs: { ...draft.inputs, [a.name]: v } })}
            />
          ))}
          {op.params?.map((p) => (
            <Slider
              key={p.name}
              label={p.label}
              value={draft.params[p.name] ?? p.default}
              min={p.min}
              max={p.max}
              step={p.step}
              onChange={(v) => setDraft({ ...draft, params: { ...draft.params, [p.name]: v } })}
            />
          ))}
          <div>
            <Button onClick={add} disabled={!draftValid}>
              Add {describe(draft)}
            </Button>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          <h3 className="text-sm text-ink-2">3 · Report formulas</h3>
          {formulas.length === 0 && <p className="text-sm text-ink-3">No formulas yet. Add one on the left.</p>}
          <ol className="flex flex-col gap-1.5">
            {formulas.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-3 rounded-md border border-rule px-3 py-1.5">
                <code className="font-mono text-[0.8rem] break-all text-ink">
                  <span className="text-ink-3">{f.id} = </span>
                  {describe(f)}
                </code>
                <button
                  type="button"
                  onClick={() => setFormulas(formulas.filter((x) => x.id !== f.id))}
                  className="shrink-0 rounded-full px-2 py-1 text-sm text-ink-3 hover:text-fail"
                  aria-label={`Remove ${f.id}`}
                >
                  Remove
                </button>
              </li>
            ))}
          </ol>
          <div>
            <Button variant="primary" onClick={run} disabled={formulas.length === 0}>
              Run report
            </Button>
          </div>
        </div>
      </section>

      <section aria-label="Results" className="flex min-w-0 flex-col gap-3">
        <h3 className="text-sm text-ink-2">4 · Results</h3>
        <p aria-live="polite" className="text-sm text-ink-3">
          {ran ? `Computed ${ran.results.length} formula${ran.results.length === 1 ? "" : "s"} over ${dataset.rows.length} rows of ${dataset.label}.` : "Run the report to compute results."}
        </p>
        {ran && (
          <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <div className="min-w-0 overflow-x-auto rounded-md border border-rule" tabIndex={0}>
              <table className="w-full min-w-[420px] text-sm">
                <thead>
                  <tr className="border-b border-rule text-left text-ink-3">
                    <th className="px-3 py-1.5 font-normal">Formula</th>
                    <th className="px-3 py-1.5 font-normal">Result</th>
                    <th className="px-3 py-1.5 font-normal">
                      <span className="sr-only">Chart</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {ran.results.map(({ spec, out, error }) => (
                    <tr key={spec.id} className="border-b border-rule align-top last:border-0">
                      <td className="px-3 py-2 font-mono text-[0.78rem] break-all text-ink-2">
                        {spec.id} = {describe(spec)}
                      </td>
                      <td className={cx("px-3 py-2 font-mono text-[0.85rem] tabular-nums", error ? "text-fail" : "text-ink")}>{error ?? out?.display}</td>
                      <td className="px-3 py-2">{out?.series && <SeriesChart series={out.series} flagged={out.flagged} />}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <section aria-label="Report definition" className="flex min-w-0 flex-col rounded-md border border-rule bg-bg">
              <h3 className="border-b border-rule px-3 py-2 text-sm text-ink-2">Report definition (JSON DSL)</h3>
              <pre tabIndex={0} className="max-h-80 overflow-auto px-3 py-2 font-mono text-[0.76rem] leading-relaxed text-ink-2">{ran.report}</pre>
            </section>
          </div>
        )}
      </section>
    </div>
  );
}

function ArgSelect({
  label,
  accepts,
  value,
  columns,
  error,
  onChange,
}: {
  label: string;
  accepts: string;
  value: string;
  columns: { name: string; type: string; why: string | null }[];
  error: string | null;
  onChange: (v: string) => void;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm text-ink-2">
        {label} <span className="text-ink-3">({accepts})</span>
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : undefined}
        className="min-h-10 rounded-md border border-rule-strong bg-bg px-3 font-mono text-[0.85rem] text-ink"
      >
        {columns.map((c) => (
          <option key={c.name} value={c.name} disabled={!!c.why}>
            {c.name} : {c.type}
            {c.why ? ` — ${c.why}` : ""}
          </option>
        ))}
      </select>
      {error && (
        <p id={`${id}-err`} className="text-sm text-fail">
          {error}
        </p>
      )}
    </div>
  );
}

function SeriesChart({ series, flagged = [] }: { series: (number | null)[]; flagged?: number[] }) {
  const w = 140;
  const h = 40;
  const vals = series.filter((v): v is number => v !== null);
  if (vals.length < 2) return null;
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  const x = (i: number) => 2 + (i / (series.length - 1)) * (w - 4);
  const y = (v: number) => (hi === lo ? h / 2 : 3 + (1 - (v - lo) / (hi - lo)) * (h - 6));
  let d = "";
  series.forEach((v, i) => {
    if (v === null) return;
    d += `${d && series[i - 1] !== null ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)} `;
  });
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-10 w-36" role="img" aria-label={`Series of ${series.length} values from ${lo.toFixed(2)} to ${hi.toFixed(2)}${flagged.length ? `, ${flagged.length} flagged` : ""}`}>
      <path d={d} fill="none" stroke="var(--ink-2)" strokeWidth={1.3} />
      {flagged.map((i) => (series[i] === null ? null : <circle key={i} cx={x(i)} cy={y(series[i] as number)} r={3} fill="none" stroke="var(--warn)" strokeWidth={1.5} />))}
    </svg>
  );
}
