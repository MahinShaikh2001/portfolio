"use client";

import { useRef } from "react";
import { PreviewControls } from "./PreviewControls";
import { useBeats } from "./useBeats";

const route = "M 46 270 C 122 260 138 190 220 204 S 344 222 391 151 S 507 57 560 116 S 663 146 718 54";
const streets = [
  "M 0 80 C 230 119 480 21 760 123",
  "M 61 0 C 108 79 58 211 145 324",
  "M 205 0 C 184 132 262 195 220 324",
  "M 390 0 C 463 69 339 251 497 324",
  "M 626 0 C 510 108 605 254 585 324",
  "M 0 176 C 209 128 430 243 760 182",
  "M 0 297 C 190 248 560 300 760 231",
];

export function TrackingVisual() {
  const ref = useRef<HTMLElement>(null);
  const playback = useBeats(ref, 1, 2700);
  return (
    <figure ref={ref} className="motion-preview tracking-preview" data-playing={playback.playing} data-highlighted={playback.manual}>
      <PreviewControls label="Vehicle route and telemetry" playback={playback} />
      <svg key={playback.run} viewBox="0 0 760 324" role="img" aria-label="Synthetic vehicle route with three telemetry checkpoints and a temperature alert">
        {streets.map((street) => <path key={street} d={street} fill="none" stroke="var(--rule-strong)" strokeWidth="3" />)}
        <path d={route} fill="none" stroke="var(--rule-strong)" strokeWidth="11" strokeLinecap="round" />
        <path className="plot-line" d={route} pathLength="1" fill="none" stroke="var(--signal)" strokeWidth="4" strokeLinecap="round" />
        {[[46, 270], [220, 204], [391, 151]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="7" fill="var(--bg)" stroke="var(--signal)" strokeWidth="3" />)}
        <circle cx="718" cy="54" r="19" fill="var(--warn)" opacity="0.18" />
        <circle className="plot-mark" cx="718" cy="54" r="7" fill="var(--warn)" />
        <text x="686" y="36" textAnchor="end" fill="var(--ink-2)" fontSize="18">P0217 · temperature alert</text>
        {playback.playing && (
          <g className="track-marker">
            <circle r="12" fill="var(--bg)" stroke="var(--ink)" strokeWidth="3" />
            <circle r="6" fill="var(--signal)" />
            <animateMotion
              ref={(element) => {
                if (element instanceof SVGAnimationElement) element.beginElement();
              }}
              begin="indefinite"
              path={route}
              dur="2.5s"
              fill="freeze"
            />
          </g>
        )}
      </svg>
      <figcaption className="preview-caption">Simulated route and temperature alert from the Telematics RAG case study.</figcaption>
    </figure>
  );
}
