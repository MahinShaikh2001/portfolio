"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { ArchEdge, ArchNode } from "@/content/projects";
import { cx } from "@/components/ui/controls";

const COL = 220;
const ROW = 120;
const NODE_W = 150;
const NODE_H = 54;
const PAD = 24;
const LABEL_CHAR = 6.2; // px per character of the 10px mono edge labels

const kindLabel: Record<ArchNode["kind"], string> = {
  actor: "Actor / source",
  edge: "External platform",
  service: "Service",
  model: "Model",
  store: "Data store",
  queue: "Queue",
  output: "Output",
};

function center(n: ArchNode) {
  return { x: PAD + n.x * COL + NODE_W / 2, y: PAD + n.y * ROW + NODE_H / 2 };
}

/** Edge path plus its visual midpoint (which lies in the gap between the two nodes). */
function edgeGeometry(a: ArchNode, b: ArchNode) {
  const p = center(a);
  const q = center(b);
  // Leave from the nearest side so lines don't cross node bodies.
  if (Math.abs(q.x - p.x) >= Math.abs(q.y - p.y)) {
    const sx = p.x + (q.x > p.x ? NODE_W / 2 : -NODE_W / 2);
    const ex = q.x + (q.x > p.x ? -NODE_W / 2 : NODE_W / 2);
    const mx = (sx + ex) / 2;
    return { d: `M${sx} ${p.y} C ${mx} ${p.y}, ${mx} ${q.y}, ${ex} ${q.y}`, mid: { x: mx, y: (p.y + q.y) / 2 } };
  }
  const sy = p.y + (q.y > p.y ? NODE_H / 2 : -NODE_H / 2);
  const ey = q.y + (q.y > p.y ? -NODE_H / 2 : NODE_H / 2);
  const my = (sy + ey) / 2;
  return { d: `M${p.x} ${sy} C ${p.x} ${my}, ${q.x} ${my}, ${q.x} ${ey}`, mid: { x: (p.x + q.x) / 2, y: my } };
}

/**
 * Architecture diagram with two presentations of the same data:
 *  - wide screens (lg+): an animated node-and-edge diagram, scaled to fit its column;
 *  - narrow screens and the compact home panel: the same components as a top-to-bottom sequence of
 *    stages (one per diagram column), which stays legible at any width.
 * Selecting a component (both views) shows its responsibility, connections and reliability mechanism.
 */
export function ArchitectureDiagram({
  nodes,
  edges,
  caption,
  compact = false,
}: {
  nodes: ArchNode[];
  edges: ArchEdge[];
  caption: string;
  compact?: boolean;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(1);
  const id = useId();
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const cols = Math.max(...nodes.map((n) => n.x)) + 1;
  const rows = Math.max(...nodes.map((n) => n.y)) + 1;
  const W = PAD * 2 + (cols - 1) * COL + NODE_W;
  const H = PAD * 2 + (rows - 1) * ROW + NODE_H;
  const sel = selected ? byId.get(selected) : null;
  const stages = useMemo(
    () => Array.from({ length: cols }, (_, x) => nodes.filter((n) => n.x === x).sort((a, b) => a.y - b.y)).filter((s) => s.length),
    [nodes, cols],
  );

  // The wide diagram scales down to its column so nothing is ever clipped.
  useEffect(() => {
    const el = frame.current;
    if (!el || compact) return;
    const ro = new ResizeObserver(([e]) => setFit(Math.min(1.35, (e.contentRect.width - 2) / W)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [compact, W]);

  const connected = new Set(
    selected ? edges.filter((e) => e.from === selected || e.to === selected).flatMap((e) => [e.from, e.to]) : [],
  );
  const incoming = sel ? edges.filter((e) => e.to === sel.id) : [];
  const outgoing = sel ? edges.filter((e) => e.from === sel.id) : [];
  const toggle = (nid: string) => setSelected((s) => (s === nid ? null : nid));

  const stageList = (
    <ol className={cx("flex flex-col", compact ? "gap-2" : "gap-3")} aria-label="Components in flow order">
      {stages.map((stage, i) => (
        <li key={i} className="relative grid grid-cols-[1.25rem_1fr] gap-3">
          {/* Flow rail: a dot per stage joined by a line, reading top to bottom. */}
          <span aria-hidden className="relative flex justify-center">
            <span className="mt-4 h-2 w-2 rounded-full bg-signal" />
            {i < stages.length - 1 && <span className="absolute top-7 -bottom-3 w-px bg-rule-strong" />}
          </span>
          <div className="flex flex-wrap gap-2">
            {stage.map((n) => {
              const active = selected === n.id;
              const dim = selected && !connected.has(n.id) && !active;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => toggle(n.id)}
                  aria-pressed={active}
                  aria-describedby={compact ? undefined : `${id}-detail`}
                  className={cx(
                    "flex min-h-11 flex-col items-start justify-center rounded-md border px-3 py-1.5 text-left transition-[opacity,border-color,background-color] duration-300",
                    active ? "border-signal bg-signal-dim" : "border-rule-strong bg-bg hover:border-signal",
                    dim && "opacity-40",
                    n.kind === "model" && !active && "border-dashed",
                  )}
                >
                  <span className="text-[0.9rem] leading-tight text-ink">{n.label}</span>
                  <span className="text-xs text-ink-3">{kindLabel[n.kind]}</span>
                </button>
              );
            })}
          </div>
        </li>
      ))}
    </ol>
  );

  const detail = (
    <div id={`${id}-detail`} aria-live="polite" className={cx("rounded-lg border border-rule p-5", !sel && "border-dashed")}>
      {sel ? (
        <div className="space-y-3">
          <p className="text-sm text-ink-3">{kindLabel[sel.kind]}</p>
          <h3 className="text-xl tracking-tight">{sel.label}</h3>
          <p className="text-ink-2">{sel.role}</p>
          {(incoming.length > 0 || outgoing.length > 0) && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
              {incoming.length > 0 && (
                <>
                  <dt className="text-ink-3">From</dt>
                  <dd>{incoming.map((e) => `${byId.get(e.from)?.label}${e.label ? ` (${e.label})` : ""}`).join(", ")}</dd>
                </>
              )}
              {outgoing.length > 0 && (
                <>
                  <dt className="text-ink-3">To</dt>
                  <dd>{outgoing.map((e) => `${byId.get(e.to)?.label}${e.label ? ` (${e.label})` : ""}`).join(", ")}</dd>
                </>
              )}
            </dl>
          )}
          {sel.inputs && (
            <p className="text-sm">
              <span className="text-ink-3">In: </span>
              {sel.inputs}
            </p>
          )}
          {sel.outputs && (
            <p className="text-sm">
              <span className="text-ink-3">Out: </span>
              {sel.outputs}
            </p>
          )}
          {sel.tech && <p className="font-mono text-xs text-ink-2">{sel.tech.join(" · ")}</p>}
          {sel.reliability && (
            <p className="border-l-2 border-signal pl-3 text-sm text-ink">
              <span className="text-ink-3">Reliability: </span>
              {sel.reliability}
            </p>
          )}
        </div>
      ) : (
        <p className="text-ink-3">Select a component to see what it does, what it connects to and how it is protected.</p>
      )}
    </div>
  );

  if (compact) {
    return (
      <figure className="rounded-lg border border-rule bg-bg-2/30 p-5">
        {stageList}
        {sel && <div className="mt-4">{detail}</div>}
        <figcaption className="mt-4 text-sm text-ink-3">{caption}</figcaption>
      </figure>
    );
  }

  return (
    <figure className="grid gap-6">
      <div className="lg:hidden">{stageList}</div>

      <div ref={frame} className="hidden overflow-hidden rounded-lg border border-rule bg-bg-2 lg:block" style={{ height: H * fit + 2 }}>
        <div className="relative origin-top-left" style={{ width: W, height: H, transform: `scale(${fit})` }}>
          <svg width={W} height={H} className="absolute inset-0" aria-hidden>
            <defs>
              <marker id={`${id}-arrow`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
                <path d="M0 0 L8 4 L0 8z" fill="var(--rule-strong)" />
              </marker>
            </defs>
            {edges.map((e, i) => {
              const a = byId.get(e.from);
              const b = byId.get(e.to);
              if (!a || !b) return null;
              const { d } = edgeGeometry(a, b);
              const hot = !selected || e.from === selected || e.to === selected;
              return (
                <g key={i} className="transition-opacity duration-300" opacity={hot ? 1 : 0.18}>
                  <path d={d} fill="none" stroke="var(--rule-strong)" strokeWidth="1.6" markerEnd={`url(#${id}-arrow)`} />
                  <path d={d} fill="none" stroke="var(--signal)" strokeWidth="2.4" className="arch-flow" style={{ animationDelay: `${(i % 5) * -0.45}s` }} />
                </g>
              );
            })}
            {/* Labels last, on a background pill, so lines never run through them. */}
            {edges.map((e, i) => {
              const a = byId.get(e.from);
              const b = byId.get(e.to);
              if (!a || !b || !e.label) return null;
              const { mid } = edgeGeometry(a, b);
              const w = e.label.length * LABEL_CHAR + 12;
              const hot = !selected || e.from === selected || e.to === selected;
              return (
                <g key={`l${i}`} opacity={hot ? 1 : 0.18} className="transition-opacity duration-300">
                  <rect x={mid.x - w / 2} y={mid.y - 9} width={w} height={18} rx={9} fill="var(--bg)" stroke="var(--rule)" />
                  <text x={mid.x} y={mid.y + 3.5} textAnchor="middle" className="fill-[var(--ink-2)] text-[11.5px]">
                    {e.label}
                  </text>
                </g>
              );
            })}
          </svg>
          {nodes.map((n) => {
            const active = selected === n.id;
            const dim = selected && !connected.has(n.id) && !active;
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => toggle(n.id)}
                aria-pressed={active}
                aria-describedby={`${id}-detail`}
                className={cx(
                  "absolute flex flex-col items-start justify-center rounded-md border px-3 text-left transition-[opacity,border-color,background-color] duration-300",
                  active ? "border-signal bg-signal-dim" : "border-rule-strong bg-bg hover:border-signal",
                  dim && "opacity-35",
                  n.kind === "model" && !active && "border-dashed",
                  n.kind === "store" && "rounded-[14px]",
                )}
                style={{ left: PAD + n.x * COL, top: PAD + n.y * ROW, width: NODE_W, height: NODE_H }}
              >
                <span className="text-[0.86rem] font-semibold leading-tight text-ink">{n.label}</span>
                <span className="mt-0.5 text-[0.7rem] text-ink-3">{kindLabel[n.kind]}</span>
              </button>
            );
          })}
        </div>
      </div>

      <figcaption className="grid gap-4 lg:grid-cols-[1.4fr_1fr] lg:items-start">
        {detail}
        <p className="text-sm text-ink-3 lg:pt-5">{caption}</p>
      </figcaption>

      {/* Text equivalent for the wide diagram (the stage list below lg already is text). */}
      <ul className="sr-only max-lg:hidden">
        {nodes.map((n) => (
          <li key={n.id}>
            {n.label} ({kindLabel[n.kind]}): {n.role}
            {n.reliability ? ` Reliability: ${n.reliability}` : ""}
          </li>
        ))}
      </ul>
    </figure>
  );
}
