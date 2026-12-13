/**
 * A miniature formula engine: column type detection, typed operations and a
 * JSON report definition (DSL). Thirteen representative operations.
 */

export type FieldType = "numeric" | "duration" | "geo" | "boolean" | "string";
export type TypeDetection = { type: FieldType; matched: number; total: number; evidence: string };

const BOOL_TRUE = new Set(["yes", "true", "y", "on"]);
const BOOL_FALSE = new Set(["no", "false", "n", "off"]);
const RE_DURATION = /^(\d{1,4}):([0-5]\d):([0-5]\d)$/;
const RE_GEO = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/;
const RE_NUM = /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i;

export function parseDuration(s: string): number | null {
  const m = RE_DURATION.exec(s.trim());
  if (!m) return null;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

export function formatDuration(sec: number): string {
  const neg = sec < 0;
  let s = Math.round(Math.abs(sec));
  const h = Math.floor(s / 3600);
  s -= h * 3600;
  const m = Math.floor(s / 60);
  s -= m * 60;
  return `${neg ? "-" : ""}${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function parseGeo(s: string): { lat: number; lon: number } | null {
  const m = RE_GEO.exec(s);
  if (!m) return null;
  const lat = Number(m[1]);
  const lon = Number(m[2]);
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { lat, lon };
}

export function parseBool(s: string): boolean | null {
  const v = s.trim().toLowerCase();
  if (BOOL_TRUE.has(v)) return true;
  if (BOOL_FALSE.has(v)) return false;
  return null;
}

export function parseNumber(s: string): number | null {
  const v = s.trim();
  return RE_NUM.test(v) ? Number(v) : null;
}

const CHECKS: { type: Exclude<FieldType, "string">; test: (s: string) => boolean; rule: string }[] = [
  { type: "boolean", test: (s) => parseBool(s) !== null, rule: "yes/no, true/false or on/off" },
  { type: "duration", test: (s) => parseDuration(s) !== null, rule: "HH:MM:SS" },
  { type: "geo", test: (s) => parseGeo(s) !== null, rule: "“lat, lon” within ±90 / ±180" },
  { type: "numeric", test: (s) => parseNumber(s) !== null, rule: "a plain number" },
];

/**
 * A column gets the first type (in order boolean → duration → geo → numeric)
 * that at least 90% of its non-empty values match; otherwise it is a string.
 */
export function detectType(values: string[], minShare = 0.9): TypeDetection {
  const vals = values.filter((v) => v.trim() !== "");
  const total = vals.length;
  if (!total) return { type: "string", matched: 0, total: 0, evidence: "no non-empty values" };
  for (const c of CHECKS) {
    const matched = vals.filter(c.test).length;
    if (matched / total >= minShare) {
      return { type: c.type, matched, total, evidence: `${matched}/${total} values look like ${c.rule}` };
    }
  }
  const best = CHECKS.map((c) => ({ c, n: vals.filter(c.test).length })).sort((a, b) => b.n - a.n)[0];
  return {
    type: "string",
    matched: total,
    total,
    evidence: best.n ? `free text (best partial match: ${best.n}/${total} ${best.c.type})` : "free text, no structured pattern",
  };
}

/** Numeric view of a typed column: durations → seconds, booleans → 1/0, geo/string → null. */
export function toNumbers(values: string[], type: FieldType): (number | null)[] {
  return values.map((v) => {
    if (type === "numeric") return parseNumber(v);
    if (type === "duration") return parseDuration(v);
    if (type === "boolean") {
      const b = parseBool(v);
      return b === null ? null : b ? 1 : 0;
    }
    return null;
  });
}

const clean = (v: (number | null)[]) => v.filter((x): x is number => x !== null && Number.isFinite(x));

export const stats = {
  sum: (v: number[]) => v.reduce((s, x) => s + x, 0),
  mean: (v: number[]) => (v.length ? v.reduce((s, x) => s + x, 0) / v.length : NaN),
  median(v: number[]) {
    if (!v.length) return NaN;
    const a = [...v].sort((x, y) => x - y);
    const m = a.length >> 1;
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  },
  /** Sample standard deviation (n − 1). */
  std(v: number[]) {
    if (v.length < 2) return NaN;
    const m = stats.mean(v);
    return Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / (v.length - 1));
  },
};

export function pearson(x: number[], y: number[]): number {
  const n = Math.min(x.length, y.length);
  if (n < 2) return NaN;
  const mx = stats.mean(x.slice(0, n));
  const my = stats.mean(y.slice(0, n));
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (x[i] - mx) * (y[i] - my);
    sxx += (x[i] - mx) ** 2;
    syy += (y[i] - my) ** 2;
  }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : NaN;
}

/** Ordinary least squares y = slope·x + intercept. */
export function linearRegression(x: number[], y: number[]): { slope: number; intercept: number; r2: number } {
  const n = Math.min(x.length, y.length);
  const mx = stats.mean(x.slice(0, n));
  const my = stats.mean(y.slice(0, n));
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < n; i++) {
    sxy += (x[i] - mx) * (y[i] - my);
    sxx += (x[i] - mx) ** 2;
  }
  const slope = sxx ? sxy / sxx : NaN;
  const r = pearson(x, y);
  return { slope, intercept: my - slope * mx, r2: r * r };
}

export function haversineKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const R = 6371;
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function movingAverage(v: (number | null)[], window: number): (number | null)[] {
  return v.map((_, i) => {
    if (i < window - 1) return null;
    const w = clean(v.slice(i - window + 1, i + 1));
    return w.length ? stats.mean(w) : null;
  });
}

/* ───────────── Operation library ───────────── */

export type OpParam = { name: string; label: string; min: number; max: number; step: number; default: number };
export type OpArg = { name: string; label: string; accepts: FieldType[] };
export type Column = { name: string; type: FieldType; values: string[] };
export type OpResult = {
  /** Headline result, already formatted for display. */
  display: string;
  /** Machine-readable values. */
  values: Record<string, number | string | null>;
  /** Present for series-valued operations. */
  series?: (number | null)[];
  flagged?: number[];
};
export type OpDef = {
  id: string;
  label: string;
  description: string;
  args: OpArg[];
  params?: OpParam[];
  run: (cols: Column[], params: Record<string, number>) => OpResult;
};

const NUMLIKE: FieldType[] = ["numeric", "duration"];
const fmt = (v: number, type: FieldType, digits = 3) =>
  !Number.isFinite(v) ? "n/a" : type === "duration" ? formatDuration(v) : Number(v.toFixed(digits)).toLocaleString("en-GB", { maximumFractionDigits: digits });
const nums = (c: Column) => clean(toNumbers(c.values, c.type));
/** Pairs rows where both columns parse. */
function paired(a: Column, b: Column): [number[], number[]] {
  const xa = toNumbers(a.values, a.type);
  const xb = toNumbers(b.values, b.type);
  const x: number[] = [];
  const y: number[] = [];
  for (let i = 0; i < Math.min(xa.length, xb.length); i++) {
    const p = xa[i];
    const q = xb[i];
    if (p !== null && q !== null) {
      x.push(p);
      y.push(q);
    }
  }
  return [x, y];
}
const scalar = (name: string, v: number, type: FieldType): OpResult => ({ display: fmt(v, type), values: { [name]: Number.isFinite(v) ? v : null } });

export const OPS: OpDef[] = [
  { id: "sum", label: "Sum", description: "Total of a numeric column.", args: [{ name: "x", label: "Column", accepts: ["numeric"] }], run: ([c]) => scalar("sum", stats.sum(nums(c)), c.type) },
  { id: "mean", label: "Mean", description: "Arithmetic mean. On a boolean column this is the share of true values.", args: [{ name: "x", label: "Column", accepts: ["numeric", "duration", "boolean"] }], run: ([c]) => {
      const m = stats.mean(nums(c));
      return c.type === "boolean" ? { display: `${fmt(m * 100, "numeric", 1)}% true`, values: { mean: m } } : scalar("mean", m, c.type);
    } },
  { id: "median", label: "Median", description: "Middle value; robust to outliers.", args: [{ name: "x", label: "Column", accepts: NUMLIKE }], run: ([c]) => scalar("median", stats.median(nums(c)), c.type) },
  { id: "std", label: "Standard deviation", description: "Sample standard deviation (n − 1).", args: [{ name: "x", label: "Column", accepts: NUMLIKE }], run: ([c]) => scalar("std", stats.std(nums(c)), c.type) },
  { id: "min_max", label: "Min / max", description: "Smallest and largest value.", args: [{ name: "x", label: "Column", accepts: NUMLIKE }], run: ([c]) => {
      const v = nums(c);
      const lo = v.length ? Math.min(...v) : NaN;
      const hi = v.length ? Math.max(...v) : NaN;
      return { display: `${fmt(lo, c.type)} → ${fmt(hi, c.type)}`, values: { min: lo, max: hi } };
    } },
  { id: "count", label: "Count", description: "Non-empty values; for booleans also the number of true values.", args: [{ name: "x", label: "Column", accepts: ["numeric", "duration", "geo", "boolean", "string"] }], run: ([c]): OpResult => {
      const n = c.values.filter((v) => v.trim() !== "").length;
      if (c.type === "boolean") {
        const t = c.values.filter((v) => parseBool(v) === true).length;
        return { display: `${n} (${t} true)`, values: { count: n, true: t } };
      }
      return { display: String(n), values: { count: n } };
    } },
  { id: "correlation", label: "Correlation (Pearson r)", description: "Linear association between two columns, −1 to 1.", args: [{ name: "x", label: "X", accepts: NUMLIKE }, { name: "y", label: "Y", accepts: NUMLIKE }], run: ([a, b]) => {
      const [x, y] = paired(a, b);
      return scalar("r", pearson(x, y), "numeric");
    } },
  { id: "regression", label: "Linear regression slope", description: "Least-squares fit y = slope·x + intercept.", args: [{ name: "x", label: "X", accepts: NUMLIKE }, { name: "y", label: "Y", accepts: NUMLIKE }], run: ([a, b]) => {
      const [x, y] = paired(a, b);
      const r = linearRegression(x, y);
      return { display: `slope ${fmt(r.slope, "numeric", 4)}, R² ${fmt(r.r2, "numeric", 3)}`, values: { slope: r.slope, intercept: r.intercept, r2: r.r2 } };
    } },
  { id: "haversine_total", label: "Haversine total distance", description: "Great-circle distance along consecutive coordinates, km.", args: [{ name: "x", label: "Coordinates", accepts: ["geo"] }], run: ([c]) => {
      const pts = c.values.map(parseGeo).filter((p): p is { lat: number; lon: number } => p !== null);
      let km = 0;
      const legs: number[] = [];
      for (let i = 1; i < pts.length; i++) {
        const d = haversineKm(pts[i - 1], pts[i]);
        legs.push(d);
        km += d;
      }
      return { display: `${fmt(km, "numeric", 2)} km`, values: { km }, series: legs };
    } },
  { id: "duration_sum", label: "Duration sum", description: "Total of an HH:MM:SS column.", args: [{ name: "x", label: "Column", accepts: ["duration"] }], run: ([c]) => {
      const s = stats.sum(nums(c));
      return { display: formatDuration(s), values: { seconds: s } };
    } },
  { id: "moving_average", label: "Moving average", description: "Trailing mean over a window of rows.", args: [{ name: "x", label: "Column", accepts: NUMLIKE }], params: [{ name: "window", label: "Window", min: 2, max: 10, step: 1, default: 3 }], run: ([c], p) => {
      const s = movingAverage(toNumbers(c.values, c.type), p.window ?? 3);
      const last = [...s].reverse().find((v) => v !== null) ?? NaN;
      return { display: `${s.filter((v) => v !== null).length} points, last ${fmt(last, c.type)}`, values: { last }, series: s };
    } },
  { id: "zscore_outliers", label: "Z-score outliers", description: "Rows whose |z| exceeds a threshold.", args: [{ name: "x", label: "Column", accepts: NUMLIKE }], params: [{ name: "threshold", label: "|z| ≥", min: 1, max: 4, step: 0.5, default: 2 }], run: ([c], p) => {
      const raw = toNumbers(c.values, c.type);
      const v = clean(raw);
      const m = stats.mean(v);
      const sd = stats.std(v);
      const thr = p.threshold ?? 2;
      const z = raw.map((x) => (x === null || !sd ? null : (x - m) / sd));
      const flagged = z.flatMap((zi, i) => (zi !== null && Math.abs(zi) >= thr ? [i] : []));
      return { display: `${flagged.length} outlier${flagged.length === 1 ? "" : "s"} (rows ${flagged.map((i) => i + 1).join(", ") || "none"})`, values: { outliers: flagged.length }, series: raw, flagged };
    } },
  { id: "minmax_normalise", label: "Min–max normalisation", description: "Rescale to [0, 1].", args: [{ name: "x", label: "Column", accepts: NUMLIKE }], run: ([c]) => {
      const raw = toNumbers(c.values, c.type);
      const v = clean(raw);
      const lo = Math.min(...v);
      const hi = Math.max(...v);
      const s = raw.map((x) => (x === null || hi === lo ? null : (x - lo) / (hi - lo)));
      return { display: `${s.filter((x) => x !== null).length} values in [0, 1]`, values: { min: lo, max: hi }, series: s };
    } },
];

/** null if allowed, otherwise a short reason. */
export function argError(arg: OpArg, type: FieldType): string | null {
  return arg.accepts.includes(type) ? null : `needs ${arg.accepts.join(" or ")}, column is ${type}`;
}

export type FormulaSpec = { id: string; op: string; inputs: Record<string, string>; params: Record<string, number> };

export function runFormula(spec: FormulaSpec, columns: Column[]): OpResult {
  const op = OPS.find((o) => o.id === spec.op);
  if (!op) throw new Error(`Unknown operation ${spec.op}`);
  const cols = op.args.map((a) => {
    const c = columns.find((col) => col.name === spec.inputs[a.name]);
    if (!c) throw new Error(`Missing column for ${a.name}`);
    const err = argError(a, c.type);
    if (err) throw new Error(`${op.id}.${a.name}: ${err}`);
    return c;
  });
  return op.run(cols, spec.params);
}

export function buildReport(dataset: string, columns: Column[], formulas: FormulaSpec[]) {
  return {
    version: 1,
    dataset,
    fields: columns.map((c) => ({ name: c.name, type: c.type })),
    formulas: formulas.map((f) => ({ id: f.id, op: f.op, inputs: f.inputs, ...(Object.keys(f.params).length ? { params: f.params } : {}) })),
  };
}
