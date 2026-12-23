"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Button, LogPanel, Panel, Segmented, Slider, Stat } from "@/components/ui/controls";
import { PreviewControls } from "@/components/visuals/PreviewControls";
import { useBeats } from "@/components/visuals/useBeats";
import { averagePrecision, iou, matchAt, prCurve } from "@/lib/ml/detection";
import { DETECTIONS, PH, PLAN_A, PLAN_B, PW, type Plan } from "@/lib/ml/plans";
import { mulberry32 } from "@/lib/ml/prng";
import { scanWalls } from "@/lib/ml/wall-scan";

/* ───────────── Shared plan drawing ───────────── */

type Palette = { bg: string; wall: string; text: string; furniture: string };
const THEME: Palette = { bg: "transparent", wall: "var(--ink-2)", text: "var(--ink-3)", furniture: "var(--rule-strong)" };
/** Augmentation previews treat the plan as an image, so they use a fixed "blueprint" palette. */
const BLUEPRINT: Palette = { bg: "#163a63", wall: "#e9f2fb", text: "#9cc0e6", furniture: "#5f8fc4" };

function PlanArt({ plan, pal }: { plan: Plan; pal: Palette }) {
  return (
    <g>
      <rect x={0} y={0} width={PW} height={PH} fill={pal.bg} />
      {plan.furniture.map(([x, y, w, h], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} fill="none" stroke={pal.furniture} strokeWidth={0.4} />
      ))}
      {plan.walls.map((w) => (
        <rect key={w.id} x={w.x} y={w.y} width={w.w} height={w.h} fill={pal.wall} />
      ))}
      {plan.rooms.map((r) => (
        <text key={r.name} x={r.x} y={r.y} textAnchor="middle" fontSize={2.6} fill={pal.text}>
          {r.name}
        </text>
      ))}
    </g>
  );
}

function LabelBoxes({ plan, opacity = 1 }: { plan: Plan; opacity?: number }) {
  return (
    <g opacity={opacity}>
      {plan.walls.map((w) => (
        <rect key={w.id} x={w.x - 0.4} y={w.y - 0.4} width={w.w + 0.8} height={w.h + 0.8} fill="none" stroke="#f2b84b" strokeWidth={0.35} />
      ))}
    </g>
  );
}

/* ───────────── Component ───────────── */

type View = "scan" | "detect" | "augment";
type Show = "both" | "detections" | "truth";
type Aug = "mosaic" | "mixup" | "hsv";

export default function FloorplanVisionExperiment() {
  const [view, setView] = useState<View>("scan");
  return (
    <div className="flex flex-col gap-5">
      <p className="text-ink-2">
        Scan a synthetic floor plan for walls, inspect object-detection metrics, or compare training augmentations.
      </p>
      <Segmented
        label="View"
        value={view}
        onChange={setView}
        options={[
          { value: "scan", label: "Browser wall scan" },
          { value: "detect", label: "Detections & metrics" },
          { value: "augment", label: "Augmentation preview" },
        ]}
      />
      {view === "scan" ? <ScanView /> : view === "detect" ? <DetectView /> : <AugmentView />}
    </div>
  );
}

function ScanView() {
  const [cutoff, setCutoff] = useState(105);
  const [minimum, setMinimum] = useState(10);
  const ref = useRef<HTMLElement>(null);
  const playback = useBeats(ref, 12, 155);
  const walls = useMemo(() => scanWalls(cutoff, minimum), [cutoff, minimum]);
  const sweepY = PH * playback.frame / playback.count;
  const revealed = walls.filter(({ y, h }) => y + h / 2 <= sweepY);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <figure ref={ref} className="live-chart">
        <PreviewControls label="Wall scan" playback={playback} />
        <svg viewBox={`-2 -2 ${PW + 4} ${PH + 4}`} role="img" aria-label={`Synthetic floor plan with ${revealed.length} detected wall segments.`}>
          <PlanArt plan={PLAN_A} pal={THEME} />
          {revealed.map(({ x, y, w, h }, index) => (
            <rect className="scan-box" key={`${x},${y},${index}`} x={x} y={y} width={w} height={h} fill="var(--signal)" fillOpacity={0.45} stroke="var(--signal)" strokeWidth={0.25} />
          ))}
          {playback.playing && (
            <g style={{ transform: `translateY(${sweepY}px)` }} className="wall-sweep">
              <rect x={0} y={-2.8} width={PW} height={3.2} fill="var(--signal)" opacity={0.13} />
              <line x1={0} y1={0} x2={PW} y2={0} stroke="var(--signal)" strokeWidth={0.35} />
            </g>
          )}
        </svg>
        <figcaption className="mt-3 text-sm text-ink-2">{revealed.length} of {walls.length} candidate wall segments shown. The browser scans a synthetic raster for dark horizontal and vertical runs.</figcaption>
      </figure>
      <div className="flex flex-col gap-5">
        <Slider label="Ink threshold" value={cutoff} min={10} max={200} step={5} onChange={setCutoff} />
        <Slider label="Minimum run length" value={minimum} min={3} max={45} onChange={setMinimum} format={(value) => `${value} plan units`} />
        <Stat label="Wall candidates" value={walls.length} />
        <p className="text-sm text-ink-2">This is a classical browser scan. The separate metrics view replays example object detections.</p>
        <Link href={`/lab/indoor-positioning?ink=${cutoff}&run=${minimum}#detected-walls`} className="link">Use detected walls for signal coverage</Link>
      </div>
    </div>
  );
}

function DetectView() {
  const [thr, setThr] = useState(0.5);
  const [show, setShow] = useState<Show>("both");
  const gts = PLAN_A.walls;
  const m = useMemo(() => matchAt(DETECTIONS, gts, thr), [gts, thr]);
  const curve = useMemo(() => prCurve(DETECTIONS, gts), [gts]);
  const ap = useMemo(() => averagePrecision(curve), [curve]);
  const missed = new Set(m.missed);

  const summary = `At confidence ≥ ${thr.toFixed(2)}: ${m.tp} true positives, ${m.fp} false positives, ${m.fn} missed walls. Precision ${(m.precision * 100).toFixed(0)}%, recall ${(m.recall * 100).toFixed(0)}%. AP@50 over all thresholds ${ap.toFixed(3)}.`;

  const log = [...DETECTIONS]
    .sort((a, b) => b.score - a.score)
    .map((d) => {
      const a = m.assignment.get(d.id);
      const best = Math.max(...gts.map((g) => iou(d, g)));
      if (!a) return { text: `${d.id.padEnd(4)} conf ${d.score.toFixed(2)}  below threshold`, tone: "dim" as const };
      return a.gt
        ? { text: `${d.id.padEnd(4)} conf ${d.score.toFixed(2)}  IoU ${a.iou.toFixed(2)} with ${a.gt}  TP`, tone: "ok" as const }
        : { text: `${d.id.padEnd(4)} conf ${d.score.toFixed(2)}  best IoU ${best.toFixed(2)}  FP${best >= 0.3 ? " (duplicate / poorly localised)" : ""}`, tone: "fail" as const };
    });

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <figure className="min-w-0">
          <svg viewBox={`-2 -2 ${PW + 4} ${PH + 4}`} className="h-auto w-full" role="img" aria-label={`Synthetic floor plan with precomputed wall detections. ${summary}`}>
            <PlanArt plan={PLAN_A} pal={THEME} />
            {show !== "detections" &&
              gts.map((g) => (
                <rect
                  key={g.id}
                  x={g.x - 0.5}
                  y={g.y - 0.5}
                  width={g.w + 1}
                  height={g.h + 1}
                  fill={missed.has(g.id) && show === "both" ? "var(--warn)" : "none"}
                  fillOpacity={0.25}
                  stroke={missed.has(g.id) && show === "both" ? "var(--warn)" : "var(--ink-3)"}
                  strokeWidth={0.3}
                  strokeDasharray="0.8 0.6"
                />
              ))}
            {show !== "truth" &&
              DETECTIONS.map((d) => {
                const a = m.assignment.get(d.id);
                const on = !!a;
                const color = !on ? "var(--ink-3)" : a.gt ? "var(--ok)" : "var(--fail)";
                return (
                  <g key={d.id} opacity={on ? 1 : 0.28}>
                    <rect x={d.x} y={d.y} width={d.w} height={d.h} fill="none" stroke={color} strokeWidth={on ? 0.45 : 0.25} />
                    {on && (
                      <text x={d.x + 0.3} y={d.y + d.h + 2.4 > PH ? d.y - 0.6 : d.y + d.h + 2.4} fontSize={1.9} fill={color} className="font-mono">
                        {d.score.toFixed(2)}
                      </text>
                    )}
                  </g>
                );
              })}
          </svg>
          <figcaption className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-3">
            <span className="text-ink-2">Precomputed example detections, not live model inference.</span>
            <span className="text-ok">Green: TP (IoU ≥ 0.5)</span>
            <span className="text-fail">Red: FP</span>
            <span className="text-warn">Amber: missed wall</span>
            <span>Dashed: ground truth</span>
            <span>Faded: below threshold</span>
          </figcaption>
        </figure>
        <div className="flex flex-col gap-4">
          <Slider label="Confidence threshold" value={thr} min={0.05} max={0.95} step={0.01} onChange={setThr} format={(v) => v.toFixed(2)} />
          <Segmented
            label="Show"
            value={show}
            onChange={setShow}
            options={[
              { value: "both", label: "Both" },
              { value: "detections", label: "Detections" },
              { value: "truth", label: "Ground truth" },
            ]}
          />
          <PRChart curve={curve} p={m.precision} r={m.recall} />
        </div>
      </div>
      <Panel className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="True positives" value={m.tp} />
        <Stat label="False positives" value={m.fp} />
        <Stat label="Missed (FN)" value={m.fn} hint={`of ${gts.length} walls`} />
        <Stat label="Precision" value={`${(m.precision * 100).toFixed(0)}%`} />
        <Stat label="Recall" value={`${(m.recall * 100).toFixed(0)}%`} />
        <Stat label="AP@50" value={ap.toFixed(3)} hint="area under PR curve, all thresholds" />
      </Panel>
      <p aria-live="polite" className="sr-only">
        {summary}
      </p>
      <LogPanel title="Detections, highest confidence first" lines={log} live={false} className="max-h-64" />
    </div>
  );
}

function PRChart({ curve, p, r }: { curve: { precision: number; recall: number }[]; p: number; r: number }) {
  const w = 240;
  const h = 190;
  const m = { l: 34, r: 8, t: 8, b: 30 };
  const x = (v: number) => m.l + v * (w - m.l - m.r);
  const y = (v: number) => m.t + (1 - v) * (h - m.t - m.b);
  // Interpolated envelope (what AP integrates).
  const env = curve.map((pt, i) => ({ ...pt, precision: Math.max(...curve.slice(i).map((q) => q.precision)) }));
  let d = `M${x(0)},${y(env[0]?.precision ?? 0)}`;
  for (const pt of env) d += ` H${x(pt.recall)} V${y(pt.precision)}`;
  return (
    <figure>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full max-w-[320px]" role="img" aria-label={`Precision–recall curve. Current point precision ${(p * 100).toFixed(0)}%, recall ${(r * 100).toFixed(0)}%.`}>
        <rect x={m.l} y={m.t} width={w - m.l - m.r} height={h - m.t - m.b} fill="none" className="stroke-rule" />
        {[0, 0.5, 1].map((v) => (
          <g key={v}>
            <text x={x(v)} y={h - 16} textAnchor="middle" className="fill-ink-3 font-mono text-[9px]">
              {v}
            </text>
            <text x={m.l - 4} y={y(v) + 3} textAnchor="end" className="fill-ink-3 font-mono text-[9px]">
              {v}
            </text>
          </g>
        ))}
        <text x={(m.l + w - m.r) / 2} y={h - 3} textAnchor="middle" className="fill-ink-2 text-[10px]">
          Recall
        </text>
        <text transform={`translate(9 ${(m.t + h - m.b) / 2}) rotate(-90)`} textAnchor="middle" className="fill-ink-2 text-[10px]">
          Precision
        </text>
        <path d={`${d} V${y(0)} H${x(0)} Z`} fill="var(--signal-dim)" />
        <path d={d} fill="none" stroke="var(--ink-2)" strokeWidth={1.2} />
        <polyline points={curve.map((pt) => `${x(pt.recall)},${y(pt.precision)}`).join(" ")} fill="none" stroke="var(--ink-3)" strokeDasharray="2 2" />
        <circle cx={x(r)} cy={y(p)} r={4.5} fill="var(--signal)" />
      </svg>
      <figcaption className="text-xs text-ink-3">Shaded: interpolated envelope whose area is AP. Dot: current threshold.</figcaption>
    </figure>
  );
}

/* ───────────── Augmentations ───────────── */

function AugmentView() {
  const [aug, setAug] = useState<Aug>("mosaic");
  const [labels, setLabels] = useState(true);
  const [seed, setSeed] = useState(1);
  const [lambda, setLambda] = useState(0.5);
  const [hue, setHue] = useState(30);
  const [sat, setSat] = useState(1.4);
  const [val, setVal] = useState(0.9);

  const mosaic = useMemo(() => {
    const r = mulberry32(seed * 977);
    const cx = PW * (0.3 + r() * 0.4);
    const cy = PH * (0.3 + r() * 0.4);
    const scale = 0.55 + r() * 0.25;
    const order = [PLAN_A, PLAN_B, PLAN_A, PLAN_B].map((p, i) => ({ p, flip: i >= 2 ? (r() < 0.5 ? "h" : "v") : r() < 0.3 ? "h" : null }));
    return { cx, cy, scale, order };
  }, [seed]);

  const filter = `hue-rotate(${hue}deg) saturate(${sat}) brightness(${val})`;
  const desc =
    aug === "mosaic"
      ? `Mosaic: four plans tiled around a random centre (${mosaic.cx.toFixed(0)}, ${mosaic.cy.toFixed(0)}), each cropped at ${(mosaic.scale * 100).toFixed(0)}% scale; labels are transformed with their tile.`
      : aug === "mixup"
        ? `MixUp: pixel blend ${lambda.toFixed(2)} × plan A + ${(1 - lambda).toFixed(2)} × plan B; labels from both plans are kept.`
        : `HSV jitter: hue ${hue}°, saturation ×${sat.toFixed(2)}, brightness ×${val.toFixed(2)}. Geometry and labels are unchanged.`;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <figure className="min-w-0">
        <svg viewBox={`0 0 ${PW} ${PH}`} className="h-auto w-full rounded-sm" role="img" aria-label={desc} style={aug === "hsv" ? { filter } : undefined}>
          {aug === "mosaic" && <Mosaic m={mosaic} labels={labels} />}
          {aug === "mixup" && (
            <g>
              <rect width={PW} height={PH} fill={BLUEPRINT.bg} />
              <g opacity={lambda}>
                <PlanArt plan={PLAN_A} pal={{ ...BLUEPRINT, bg: "transparent" }} />
              </g>
              <g opacity={1 - lambda}>
                <PlanArt plan={PLAN_B} pal={{ ...BLUEPRINT, bg: "transparent" }} />
              </g>
              {labels && (
                <>
                  <LabelBoxes plan={PLAN_A} opacity={Math.max(0.25, lambda)} />
                  <LabelBoxes plan={PLAN_B} opacity={Math.max(0.25, 1 - lambda)} />
                </>
              )}
            </g>
          )}
          {aug === "hsv" && (
            <g>
              <PlanArt plan={PLAN_A} pal={BLUEPRINT} />
              {labels && <LabelBoxes plan={PLAN_A} />}
            </g>
          )}
        </svg>
        <figcaption className="mt-2 text-sm text-ink-3" aria-live="polite">
          {desc} Amber boxes are the training labels.
        </figcaption>
      </figure>
      <div className="flex flex-col gap-4">
        <Segmented
          label="Augmentation"
          value={aug}
          onChange={setAug}
          options={[
            { value: "mosaic", label: "Mosaic" },
            { value: "mixup", label: "MixUp" },
            { value: "hsv", label: "HSV" },
          ]}
        />
        <label className="flex items-center gap-2 text-sm text-ink-2">
          <input type="checkbox" checked={labels} onChange={(e) => setLabels(e.target.checked)} className="h-4 w-4 accent-[var(--signal)]" />
          Show label boxes
        </label>
        {aug === "mosaic" && <Button onClick={() => setSeed((s) => s + 1)}>Resample mosaic</Button>}
        {aug === "mixup" && <Slider label="Blend λ (plan A weight)" value={lambda} min={0} max={1} step={0.05} onChange={setLambda} format={(v) => v.toFixed(2)} />}
        {aug === "hsv" && (
          <>
            <Slider label="Hue shift" value={hue} min={-180} max={180} step={5} onChange={setHue} format={(v) => `${v}°`} />
            <Slider label="Saturation" value={sat} min={0} max={2} step={0.05} onChange={setSat} format={(v) => `×${v.toFixed(2)}`} />
            <Slider label="Brightness (value)" value={val} min={0.4} max={1.6} step={0.05} onChange={setVal} format={(v) => `×${v.toFixed(2)}`} />
            <Button
              onClick={() => {
                setHue(0);
                setSat(1);
                setVal(1);
              }}
            >
              Reset colour
            </Button>
          </>
        )}
        <p className="text-sm text-ink-3">
          Augmentations multiply a small labelled set: the detector sees walls at new positions, scales and colours, while the labels stay correct.
        </p>
      </div>
    </div>
  );
}

type MosaicSpec = { cx: number; cy: number; scale: number; order: { p: Plan; flip: string | null }[] };

function Mosaic({ m, labels }: { m: MosaicSpec; labels: boolean }) {
  // Quadrants around the centre; each shows the corner of its source plan nearest the centre.
  const quads = [
    { x: 0, y: 0, w: m.cx, h: m.cy, ax: "end", ay: "end" },
    { x: m.cx, y: 0, w: PW - m.cx, h: m.cy, ax: "start", ay: "end" },
    { x: 0, y: m.cy, w: m.cx, h: PH - m.cy, ax: "end", ay: "start" },
    { x: m.cx, y: m.cy, w: PW - m.cx, h: PH - m.cy, ax: "start", ay: "start" },
  ] as const;
  return (
    <g>
      {quads.map((q, i) => {
        const vw = Math.min(PW, q.w / m.scale);
        const vh = Math.min(PH, q.h / m.scale);
        const vx = q.ax === "end" ? PW - vw : 0;
        const vy = q.ay === "end" ? PH - vh : 0;
        const { p, flip } = m.order[i];
        const t = flip === "h" ? `translate(${PW} 0) scale(-1 1)` : flip === "v" ? `translate(0 ${PH}) scale(1 -1)` : undefined;
        return (
          <svg key={i} x={q.x} y={q.y} width={q.w} height={q.h} viewBox={`${vx} ${vy} ${vw} ${vh}`} preserveAspectRatio="xMidYMid slice">
            <g transform={t}>
              <PlanArt plan={p} pal={BLUEPRINT} />
              {labels && <LabelBoxes plan={p} />}
            </g>
          </svg>
        );
      })}
      <line x1={m.cx} x2={m.cx} y1={0} y2={PH} stroke="#0b1d33" strokeWidth={0.5} />
      <line x1={0} x2={PW} y1={m.cy} y2={m.cy} stroke="#0b1d33" strokeWidth={0.5} />
    </g>
  );
}
