"use client";

import { useEffect, useId, useState } from "react";
import type { EngineeringStep } from "@/content/engineering";
import { useReducedMotion } from "@/lib/prefs";

const STEP_MS = 2200;

export function EngineeringFlow({ stages }: { stages: readonly EngineeringStep[] }) {
  const id = useId();
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const animating = playing && !reduced;
  const stage = stages[index];

  useEffect(() => {
    if (!animating) return;
    const timer = window.setTimeout(() => {
      if (index + 1 < stages.length) setIndex(index + 1);
      else setPlaying(false);
    }, STEP_MS);
    return () => window.clearTimeout(timer);
  }, [animating, index, stages.length]);

  return (
    <div className="engineering-player">
      <div className="engineering-player-header">
        <p>Step {index + 1} of {stages.length}</p>
        <button
          type="button"
          disabled={reduced}
          onClick={() => {
            if (animating) setPlaying(false);
            else { setIndex(0); setPlaying(true); }
          }}
          className="link"
        >
          {animating ? "Pause walkthrough" : "Play walkthrough"}
        </button>
      </div>
      <ol aria-label="Simplified request flow" className="engineering-flow">
        {stages.map((step, i) => (
          <li key={step.label}>
            <button
              type="button"
              aria-controls={id}
              aria-pressed={i === index}
              onClick={() => { setPlaying(false); setIndex(i); }}
            >
              <span aria-hidden>{String(i + 1).padStart(2, "0")}</span>{step.label}
            </button>
          </li>
        ))}
      </ol>
      <div id={id} aria-live={animating ? "off" : "polite"} className="engineering-stage">
        <p key={stage.label}>{stage.detail}</p>
      </div>
      {reduced && <p className="mt-2 text-sm text-ink-3">Reduced motion is on. Choose any step to read it.</p>}
    </div>
  );
}
