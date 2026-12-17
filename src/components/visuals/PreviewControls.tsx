"use client";

export function PreviewControls({
  label, playback,
}: {
  label: string;
  playback: {
    playing: boolean;
    paused: boolean;
    looping: boolean;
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
  const { playing, paused, looping, reduced, manual, frame, count, duration, run, play, stop } = playback;
  const stepped = count > 1;
  const manualLabel = stepped
    ? manual && frame < count ? "Next step" : "Step through"
    : manual ? "Clear highlight" : "Highlight result";
  const action = reduced ? manualLabel : paused ? "Resume" : "Pause";
  return (
    <div className="preview-toolbar">
      <div>
        <span className="preview-label">{label}</span>
        <p className="preview-status" aria-live={looping ? "off" : "polite"}>
          {looping ? "Playing automatically"
            : manual && stepped ? `Step ${frame} of ${count}`
            : manual ? "Result highlighted"
            : reduced ? "Reduced motion"
            : paused ? "Paused · showing result" : "Result ready"}
        </p>
      </div>
      <div className="preview-actions">
        <button type="button" className="preview-action" aria-label={`${action}: ${label}`} onClick={reduced || paused ? play : stop}>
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
