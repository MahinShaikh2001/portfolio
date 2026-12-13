"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Button, Panel, Segmented, Slider, Stat } from "@/components/ui/controls";
import { useTheme } from "@/lib/prefs";
import { coverageGrid, estimatePosition, GOOD_DBM, rssi, suggestPlacement, wallsCrossed, type RadioParams, type Vec, type Wall } from "@/lib/ml/signal";
import { PH, PLAN_A, PW } from "@/lib/ml/plans";
import { scanWalls } from "@/lib/ml/wall-scan";
import type { Box } from "@/lib/ml/detection";

const FW = 20; // metres
const FH = 12;
const CELL = 0.25;

const point = (x: number, y: number): Vec => ({ x: x / PW * FW, y: y / PH * FH });
function centreLine({ x, y, w, h }: Box): Wall {
  return w >= h
    ? { a: point(x, y + h / 2), b: point(x + w, y + h / 2) }
    : { a: point(x + w / 2, y), b: point(x + w / 2, y + h) };
}
const referenceWalls = PLAN_A.walls.map(centreLine);
const probes = { entry: { x: 2, y: 8.5 }, desk: { x: 11, y: 3 }, far: { x: 18, y: 9.5 } } as const;

/** Bands of the colour scale, strongest first. */
const BANDS = [
  { min: -50, label: "≥ −50 dBm", tone: "signal", alpha: 0.85 },
  { min: -60, label: "−50 to −60", tone: "signal", alpha: 0.58 },
  { min: -67, label: "−60 to −67", tone: "signal", alpha: 0.34 },
  { min: -75, label: "−67 to −75", tone: "warn", alpha: 0.38 },
  { min: -85, label: "−75 to −85", tone: "fail", alpha: 0.3 },
  { min: -Infinity, label: "< −85 dBm", tone: "none", alpha: 0 },
] as const;

function parseColor(c: string): [number, number, number] {
  const s = c.trim();
  if (s.startsWith("#")) {
    const h = s.length === 4 ? s.slice(1).replace(/./g, (x) => x + x) : s.slice(1, 7);
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  const m = s.match(/[\d.]+/g);
  return m ? [Number(m[0]), Number(m[1]), Number(m[2])] : [128, 128, 128];
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function readScanSettings() {
  const params = new URLSearchParams(typeof window === "undefined" ? "" : window.location.search);
  const bound = (key: string, fallback: number, min: number, max: number) => {
    const raw = params.get(key);
    const value = raw === null ? fallback : Number(raw);
    return Number.isFinite(value) ? clamp(value, min, max) : fallback;
  };
  return { ink: bound("ink", 105, 10, 200), run: bound("run", 10, 3, 45) };
}

export default function IndoorPositioningExperiment() {
  const theme = useTheme();
  const [routers, setRouters] = useState<Vec[]>([
    { x: 4, y: 3.5 },
    { x: 16.5, y: 9.5 },
    { x: 10.5, y: 5.5 },
  ]);
  const [count, setCount] = useState<"1" | "2" | "3">("1");
  const [radio, setRadio] = useState<RadioParams>({ p0: -32, n: 2.6, wallLoss: 6 });
  const [source, setSource] = useState<"reference" | "detected">(() => typeof window !== "undefined" && window.location.hash === "#detected-walls" ? "detected" : "reference");
  const [scanSettings] = useState(readScanSettings);
  const [probeId, setProbeId] = useState<keyof typeof probes>("far");
  const [locating, setLocating] = useState(false);
  const [stats, setStats] = useState({ good: 0, dead: 0, mean: 0, distribution: [0, 0, 0] });
  const [note, setNote] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const dragging = useRef<number | null>(null);

  const n = Number(count);
  const active = useMemo(() => routers.slice(0, n), [n, routers]);
  const activeKey = active.map((r) => `${r.x.toFixed(2)},${r.y.toFixed(2)}`).join("|");
  const walls = useMemo(() => source === "reference"
    ? referenceWalls
    : scanWalls(scanSettings.ink, scanSettings.run).map(centreLine), [source, scanSettings]);
  const probe = probes[probeId];
  const best = active.map((router) => ({ router, power: rssi(router, probe, walls, radio) })).sort((a, b) => b.power - a.power)[0];
  const crossed = wallsCrossed(best.router, probe, walls);
  const estimate = useMemo(() => {
    if (!locating || active.length < 3) return null;
    const offsets = [1, -1.5, 0.75];
    return estimatePosition(FW, FH, active.map((router, i) => ({
      router, power: rssi(router, probe, walls, radio) + offsets[i],
    })), walls, radio);
  }, [active, locating, probe, radio, walls]);

  // Recompute at most once per animation frame; the latest state wins.
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) return;
      const pts = activeKey.split("|").map((s) => {
        const [x, y] = s.split(",").map(Number);
        return { x, y };
      });
      const grid = coverageGrid(FW, FH, CELL, pts, walls, radio);
      const css = getComputedStyle(document.documentElement);
      const rgb = {
        signal: parseColor(css.getPropertyValue("--signal") || "#3fe3f2"),
        warn: parseColor(css.getPropertyValue("--warn") || "#f2b84b"),
        fail: parseColor(css.getPropertyValue("--fail") || "#ff6b6b"),
      };
      canvas.width = grid.cols;
      canvas.height = grid.rows;
      const img = ctx.createImageData(grid.cols, grid.rows);
      let sum = 0;
      let dead = 0;
      let good = 0;
      grid.values.forEach((v, i) => {
        sum += v;
        if (v < -75) dead++;
        if (v >= GOOD_DBM) good++;
        const band = BANDS.find((b) => v >= b.min) ?? BANDS[BANDS.length - 1];
        if (band.tone === "none") return;
        const [r, g, b] = rgb[band.tone];
        img.data[i * 4] = r;
        img.data[i * 4 + 1] = g;
        img.data[i * 4 + 2] = b;
        img.data[i * 4 + 3] = Math.round(band.alpha * 255);
      });
      ctx.putImageData(img, 0, 0);
      const size = grid.values.length;
      setStats({ good: good / size, dead: dead / size, mean: sum / size, distribution: [good, size - good - dead, dead].map((amount) => amount / size) });
    });
    return () => cancelAnimationFrame(id);
  }, [activeKey, radio, theme, walls]);

  const move = (i: number, p: Vec) =>
    setRouters((rs) => rs.map((r, j) => (j === i ? { x: clamp(p.x, 0.3, FW - 0.3), y: clamp(p.y, 0.3, FH - 0.3) } : r)));

  const toFloor = (e: PointerEvent): Vec | null => {
    const rect = areaRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: ((e.clientX - rect.left) / rect.width) * FW, y: ((e.clientY - rect.top) / rect.height) * FH };
  };

  const onKey = (i: number) => (e: KeyboardEvent) => {
    const d = e.shiftKey ? 1 : 0.25;
    const r = routers[i];
    const map: Record<string, Vec> = {
      ArrowLeft: { x: r.x - d, y: r.y },
      ArrowRight: { x: r.x + d, y: r.y },
      ArrowUp: { x: r.x, y: r.y - d },
      ArrowDown: { x: r.x, y: r.y + d },
    };
    if (map[e.key]) {
      e.preventDefault();
      move(i, map[e.key]);
      setNote("");
    }
  };

  const suggest = () => {
    const res = suggestPlacement(FW, FH, active, 0, walls, radio, 0.5, 0.5);
    move(0, res.pos);
    setNote(
      `Grid search (0.5 m steps) placed Router 1 at ${res.pos.x.toFixed(1)} m, ${res.pos.y.toFixed(1)} m${n > 1 ? ", keeping the other routers fixed" : ""}: about ${Math.round(res.coverage * 100)}% of the floor at or above −67 dBm.`,
    );
  };

  const setParam = (k: keyof RadioParams) => (v: number) => {
    setNote("");
    setRadio((r) => ({ ...r, [k]: v }));
  };

  return (
    <div className="flex flex-col gap-5">
      <p className="text-ink-2">
        Drag a router, or focus it and use the arrow keys (Shift for 1 m steps), and watch the predicted coverage change as walls get in the way.
      </p>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div id="detected-walls" className="min-w-0">
          <div ref={areaRef} className="relative w-full overflow-hidden rounded-sm border border-rule bg-bg" style={{ aspectRatio: `${FW} / ${FH}` }}>
            <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />
            <svg viewBox={`0 0 ${FW} ${FH}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
              {walls.map((w, i) => (
                <line key={i} x1={w.a.x} y1={w.a.y} x2={w.b.x} y2={w.b.y} stroke="var(--ink)" strokeWidth={0.14} strokeLinecap="square" />
              ))}
              <path key={probeId} className="lab-trace-path" pathLength="1" d={`M ${best.router.x} ${best.router.y} L ${probe.x} ${probe.y}`} fill="none" stroke="var(--ink)" strokeWidth={0.09} />
              <circle cx={probe.x} cy={probe.y} r={0.26} fill="var(--bg)" stroke="var(--ink)" strokeWidth={0.13} />
              {estimate && (
                <g className="scan-box">
                  <line x1={probe.x} y1={probe.y} x2={estimate.x} y2={estimate.y} stroke="var(--warn)" strokeWidth={0.12} strokeDasharray=".2 .2" />
                  <circle cx={estimate.x} cy={estimate.y} r={0.4} fill="none" stroke="var(--warn)" strokeWidth={0.16} />
                </g>
              )}
            </svg>
            {active.map((r, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Router ${i + 1} at ${r.x.toFixed(1)} metres across, ${r.y.toFixed(1)} metres down. Arrow keys move it.`}
                onKeyDown={onKey(i)}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  dragging.current = i;
                }}
                onPointerMove={(e) => {
                  if (dragging.current !== i) return;
                  const p = toFloor(e);
                  if (p) {
                    move(i, p);
                    setNote("");
                  }
                }}
                onPointerUp={() => (dragging.current = null)}
                onPointerCancel={() => (dragging.current = null)}
                className="absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none items-center justify-center rounded-full border-2 border-signal bg-bg font-mono text-sm text-signal active:cursor-grabbing"
                style={{ left: `${(r.x / FW) * 100}%`, top: `${(r.y / FH) * 100}%` }}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-3" aria-label="RSSI colour scale">
            {BANDS.map((b) => (
              <li key={b.label} className="flex items-center gap-1.5">
                <span
                  className="inline-block h-3 w-5 rounded-[2px] border border-rule"
                  style={{ background: b.tone === "none" ? "transparent" : `color-mix(in srgb, var(--${b.tone}) ${Math.round(b.alpha * 100)}%, transparent)` }}
                />
                <span className="font-mono">{b.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-4">
          <Segmented label="Walls" value={source} onChange={(value) => { setSource(value); setNote(""); }} options={[{ value: "reference", label: "Reference walls" }, { value: "detected", label: "Detected walls" }]} />
          <p className="text-sm text-ink-2">{walls.length} wall segments in the coverage calculation.{source === "detected" && ` Scan settings: ink ${scanSettings.ink}, minimum run ${scanSettings.run}.`}</p>
          <Segmented
            label="Routers"
            value={count}
            onChange={(value) => { setCount(value); setNote(""); }}
            options={[
              { value: "1", label: "1" },
              { value: "2", label: "2" },
              { value: "3", label: "3" },
            ]}
          />
          <Slider label="Power at 1 m" value={radio.p0} min={-45} max={-20} onChange={setParam("p0")} format={(v) => `${v} dBm`} />
          <Slider label="Path-loss exponent" value={radio.n} min={2} max={4} step={0.1} onChange={setParam("n")} format={(v) => v.toFixed(1)} />
          <Slider label="Loss per wall" value={radio.wallLoss} min={0} max={15} onChange={setParam("wallLoss")} format={(v) => `${v} dB`} />
          <Button variant="primary" onClick={suggest}>
            Suggest placement for Router 1
          </Button>
          <p className="text-sm text-ink-3">
            Model: RSSI = P₁ₘ − 10·n·log₁₀(d) − walls × loss. No reflections, materials, doors, furniture or interference — useful for intuition, not a site survey.
          </p>
        </div>
      </div>

      <Panel className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Area ≥ −67 dBm" value={`${Math.round(stats.good * 100)}%`} hint="typical target for voice/video" />
        <Stat label="Area below −75 dBm" value={`${Math.round(stats.dead * 100)}%`} />
        <Stat label="Mean RSSI" value={`${stats.mean.toFixed(1)} dBm`} />
      </Panel>
      <div className="grid gap-4 md:grid-cols-2">
        <Panel label="Signal probe">
          <Segmented label="Probe location" value={probeId} onChange={setProbeId} options={[{ value: "entry", label: "Entry" }, { value: "desk", label: "Desk" }, { value: "far", label: "Far room" }]} />
          <p role="status" className="mt-3 text-sm">Strongest signal: {best.power.toFixed(1)} dBm · {crossed} wall crossings.</p>
          <Button className="mt-3" onClick={() => { setCount("3"); setLocating(true); setNote(""); }}>Estimate probe position</Button>
          {estimate && (
            <p role="status" className="mt-3 text-sm text-ink-2">
              Position estimate: {estimate.x.toFixed(2)} m across, {estimate.y.toFixed(2)} m down.
              {" "}Synthetic error: {Math.hypot(estimate.x - probe.x, estimate.y - probe.y).toFixed(2)} m.
              {" "}The amber ring marks the estimate from three simulated signal readings.
            </p>
          )}
        </Panel>
        <Panel label="Coverage distribution">
          <h3 className="text-sm font-semibold">Coverage distribution</h3>
          <dl className="mt-3 space-y-2">
            {["Good", "Marginal", "Weak"].map((label, index) => (
              <div key={label} className="grid grid-cols-[4.5rem_minmax(0,1fr)_3rem] items-center gap-2 text-sm">
                <dt>{label}</dt>
                <dd className="h-2 rounded-full bg-bg-3" aria-hidden="true"><div className="live-meter h-full rounded-full" style={{ width: `${stats.distribution[index] * 100}%`, background: ["var(--signal)", "var(--warn)", "var(--fail)"][index] }} /></dd>
                <dd className="text-right font-mono">{Math.round(stats.distribution[index] * 100)}%</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>
      <p aria-live="polite" className="text-sm text-ink-2">
        {note || `${n} router${n > 1 ? "s" : ""}: ${Math.round(stats.good * 100)}% of the floor at or above −67 dBm.`}
      </p>
    </div>
  );
}
