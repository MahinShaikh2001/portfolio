"use client";

import { useRef } from "react";
import { PreviewControls } from "./PreviewControls";
import { useBeats } from "./useBeats";

export function WorkflowPreview({ steps, output }: { steps: readonly string[]; output: string }) {
  const ref = useRef<HTMLElement>(null);
  const playback = useBeats(ref, steps.length + 1, 1450);
  return (
    <figure ref={ref} className="workflow-preview" data-playing={playback.playing}>
      <PreviewControls label="Workflow animation" playback={playback} />
      <div className="workflow-steps">
        {steps.map((step, index) => <div key={step} className="workflow-step" data-active={playback.frame === index + 1} data-complete={playback.frame > index + 1}><span className="workflow-node" aria-hidden>{index + 1}</span><p>{step}</p></div>)}
        <div className="workflow-step workflow-result" data-active={playback.frame === steps.length + 1}><span className="workflow-node" aria-hidden>↳</span><div><strong>Output</strong><p>{output}</p></div></div>
      </div>
    </figure>
  );
}
