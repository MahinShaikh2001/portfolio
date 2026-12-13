"use client";

import { Fragment, useRef, type ReactNode } from "react";
import { PreviewControls } from "./PreviewControls";
import { useBeats } from "./useBeats";

export function AnimatedPlot({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const playback = useBeats(ref, 1, 2700);
  return (
    <figure ref={ref} className="motion-preview plot-preview" data-playing={playback.playing} data-highlighted={playback.manual}>
      <PreviewControls label={label} playback={playback} />
      <Fragment key={playback.run}>{children}</Fragment>
    </figure>
  );
}
