"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { setMotion, useReducedMotion } from "@/lib/prefs";
import { PlanDrawing } from "./PlanDrawing";

const NeuralCore = dynamic(() => import("./NeuralCore").then(m => m.NeuralCore), {
  loading: () => <p className="scene-loading" role="status">Loading diagram…</p>,
});

const views = {
  plan: { label: "Wall scan", description: "Sample floor plan with wall outlines lifted above the input drawing. The moving section shows how image coordinates map to the drawing." },
  network: { label: "Neural network", description: "A rotating graph shows how nodes connect to their neighbours." },
  inference: { label: "Inference flow", description: "Signals travel from input nodes through three hidden layers to the outputs." },
};

export function HeroArtwork() {
  const reduced = useReducedMotion();
  const [view, setView] = useState<keyof typeof views>("plan");
  const plan = view === "plan";

  return (
    <figure className="drawing" aria-label="Interactive engineering drawings">
      <div className="drawing-stage" role="img" aria-label={views[view].description}>
        {plan ? <PlanDrawing /> : <NeuralCore mode={view} />}
      </div>
      <figcaption>
        <div className="drawing-controls" role="group" aria-label="Choose a visualisation">
          {(Object.keys(views) as (keyof typeof views)[]).map(key => (
            <button type="button" key={key} aria-pressed={view === key} onClick={() => setView(key)}>{views[key].label}</button>
          ))}
          <button type="button" className="drawing-play" aria-label={reduced ? "Play animation" : "Pause animation"}
            title={reduced ? "Play animation" : "Pause animation"} onClick={() => setMotion(reduced ? "full" : "reduced")}>
            <span aria-hidden>{reduced ? "▶" : "Ⅱ"}</span>
          </button>
        </div>
        <Link className="drawing-link" href={plan ? "/projects/floorplan-cv#wall-scan" : "/lab"}>
          {plan ? "Try the wall scan" : "Explore demos"} <span aria-hidden>↗</span>
        </Link>
      </figcaption>
    </figure>
  );
}
