"use client";

export function PreviewControls({
  label, playback,
}: {
  label: string;
  playback: {
    playing: boolean;
    reduced: boolean;
    manual: boolean;
    frame: number;
    count: number;
    duration: number;
    run: number;
    play: () => void;
    stop: () => void;
  };
}) {
  const { playing, reduced, manual, frame, count, duration, run, play, stop } = playback;
  const stepped = count > 1;
  const manualLabel = stepped
    ? manual && frame < count ? "Next step" : "Step through"
    : manual ? "Clear highlight" : "Highlight result";
  const action = reduced ? manualLabel : "Replay";
  return (
    <div className="preview-toolbar">
      <div>
        <span className="preview-label">{label}</span>
        <p className="preview-status" aria-live={playing ? "off" : "polite"}>
          {playing ? (stepped ? `Playing · ${frame} of ${count} steps` : "Playing preview")
            : manual && stepped ? `Step ${frame} of ${count}`
            : manual ? "Result highlighted"
            : reduced ? "Reduced motion"
            : "Result ready"}
        </p>
      </div>
      <div className="preview-actions">
        {playing && (
          <button type="button" className="preview-action" aria-label={`Show result: ${label}`} onClick={stop}>Show result</button>
        )}
        <button type="button" className="preview-action" aria-label={`${action}: ${label}`} onClick={play}>
          <span aria-hidden>{reduced ? "→" : "↻"}</span>
          {action}
        </button>
      </div>
      <div className="preview-progress" aria-hidden="true">
        {playing ? <span key={run} className="preview-progress-moving" style={{ animationDuration: `${duration}ms` }} />
          : <span style={{ transform: `scaleX(${manual ? frame / count : 1})` }} />}
      </div>
    </div>
  );
}
