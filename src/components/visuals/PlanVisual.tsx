"use client";

import { useRef } from "react";
import { DETECTIONS, PH, PLAN_A, PW } from "@/lib/ml/plans";
import { useBeats } from "./useBeats";
import { PreviewControls } from "./PreviewControls";

const shown = DETECTIONS.filter((d) => ["D1", "D2", "D3", "D4", "D5", "D6", "D7", "D8", "D9", "D12", "D14", "D16"].includes(d.id));

/** A floor plan with wall detections drawn over it in the order of their confidence. */
export function PlanVisual() {
  const ref = useRef<HTMLElement>(null);
  const playback = useBeats(ref, shown.length, 180);
  return (
    <figure ref={ref} className="motion-preview" data-playing={playback.playing}>
      <PreviewControls label="Floor-plan wall detections" playback={playback} />
      <svg viewBox={`-3 -5 ${PW + 6} ${PH + 9}`} className="w-full" role="img" aria-label="Example floor plan with boxes drawn around detected walls and a confidence score on each">
        {PLAN_A.furniture.map(([x, y, w, h], i) => (
          <rect key={i} x={x} y={y} width={w} height={h} fill="none" stroke="var(--rule-strong)" strokeWidth="0.3" />
        ))}
        {PLAN_A.walls.map((w) => (
          <rect key={w.id} x={w.x} y={w.y} width={w.w} height={w.h} fill="#fff" />
        ))}
        {PLAN_A.rooms.map((r) => (
          <text key={r.name} x={r.x} y={r.y} fontSize="2.1" textAnchor="middle" fill="var(--ink-2)">
            {r.name}
          </text>
        ))}
        {shown.map((d, i) => {
          const horizontal = d.w > d.h;
          const lx = horizontal ? d.x + (d.y > 60 ? 8 : 10) : d.x + d.w + 1;
          const ly = horizontal ? (d.y < 2 ? d.y - 1.2 : d.y - 1) : d.y + d.h * 0.5;
          return (
            <g key={d.id} className="beat" data-off={playback.at(i + 1)}>
              <rect x={d.x - 0.7} y={d.y - 0.7} width={d.w + 1.4} height={d.h + 1.4} fill="rgb(138 243 255 / 0.22)" stroke="var(--signal)" strokeWidth="0.35" />
              <text x={Math.min(lx, 94)} y={ly} fontSize="1.9" fontWeight="650" fill="var(--signal)">
                {d.score.toFixed(2)}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-3 text-[0.9rem] text-ink-3">Synthetic plan with example detections, not live output from the trained model.</figcaption>
    </figure>
  );
}
