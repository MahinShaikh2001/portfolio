"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { HOG_BIN_ANGLE, HOG_CELL, HOG_SIDE, HOG_SIZE, extractHog, makeHogImage, type HogPattern } from "@/lib/ml/hog";
import { useReducedMotion } from "@/lib/prefs";

const patterns: { id: HogPattern; label: string }[] = [
  { id: "edge", label: "Single edge" },
  { id: "stripes", label: "Stripes" },
  { id: "corner", label: "Corner" },
];

export default function HogFeatures() {
  const [pattern, setPattern] = useState<HogPattern>("edge");
  const [angle, setAngle] = useState(30);
  const [contrast, setContrast] = useState(85);
  const [playing, setPlaying] = useState(false);
  const reduced = useReducedMotion();
  const imageRef = useRef<HTMLCanvasElement>(null);
  const orientationRef = useRef<HTMLCanvasElement>(null);
  const image = useMemo(() => makeHogImage(angle, pattern, contrast / 100), [angle, pattern, contrast]);
  const { cells, totals, descriptor } = useMemo(() => extractHog(image), [image]);
  const peak = Math.max(...totals);
  const total = totals.reduce((sum, value) => sum + value, 0);
  const dominant = peak ? totals.indexOf(peak) * HOG_BIN_ANGLE : null;

  useEffect(() => {
    if (!playing || reduced) return;
    const id = window.setInterval(() => setAngle((value) => (value + 2) % 180), 80);
    return () => window.clearInterval(id);
  }, [playing, reduced]);

  useEffect(() => {
    const source = imageRef.current?.getContext("2d");
    const vectors = orientationRef.current?.getContext("2d");
    if (!source || !vectors) return;

    const data = source.createImageData(HOG_SIZE, HOG_SIZE);
    image.forEach((value, index) => {
      const channel = Math.round(value * 255);
      data.data.set([channel, channel, channel, 255], index * 4);
    });
    source.putImageData(data, 0, 0);

    const side = HOG_SIZE * 4;
    const cellSize = HOG_CELL * 4;
    const max = Math.max(1e-6, ...cells.flatMap((cell) => Array.from(cell)));
    vectors.fillStyle = "#1b1614";
    vectors.fillRect(0, 0, side, side);
    vectors.strokeStyle = "#694a3d";
    vectors.lineWidth = 1;
    vectors.beginPath();
    for (let x = cellSize; x < side; x += cellSize) {
      vectors.moveTo(x, 0);
      vectors.lineTo(x, side);
      vectors.moveTo(0, x);
      vectors.lineTo(side, x);
    }
    vectors.stroke();

    vectors.lineCap = "round";
    cells.forEach((votes, i) => {
      const cx = (i % HOG_SIDE + 0.5) * cellSize;
      const cy = (Math.floor(i / HOG_SIDE) + 0.5) * cellSize;
      votes.forEach((vote, bin) => {
        const ratio = vote / max;
        if (ratio < 0.055) return;
        const theta = bin * Math.PI * HOG_BIN_ANGLE / 180;
        const radius = ratio * cellSize * 0.43;
        const dx = Math.cos(theta) * radius;
        const dy = Math.sin(theta) * radius;
        vectors.beginPath();
        vectors.strokeStyle = `rgba(255,181,138,${0.25 + ratio * 0.75})`;
        vectors.lineWidth = 1.7 + ratio;
        vectors.moveTo(cx - dx, cy - dy);
        vectors.lineTo(cx + dx, cy + dy);
        vectors.stroke();
      });
    });
  }, [cells, image]);

  return (
    <div className="hog-lab">
      <div className="hog-toolbar">
        <div className="hog-patterns" role="group" aria-label="Synthetic image pattern">
          {patterns.map((option) => (
            <button key={option.id} type="button" aria-pressed={pattern === option.id} onClick={() => setPattern(option.id)}>
              {option.label}
            </button>
          ))}
        </div>
        <button type="button" disabled={reduced} aria-pressed={playing && !reduced} className="btn btn-line" onClick={() => setPlaying(!playing)}>
          {playing && !reduced ? "Pause rotation" : "Play rotation"}
        </button>
        {reduced && <p className="text-sm text-ink-2">Reduced motion is on. Use the angle control to inspect a fixed frame.</p>}
      </div>

      <div className="hog-controls">
        <label>
          <span>Gradient angle</span><span className="hog-control-value" aria-hidden="true">{angle}°</span>
          <input type="range" min={0} max={179} step={1} value={angle} aria-valuetext={`${angle} degrees`} onChange={(event) => { setPlaying(false); setAngle(Number(event.target.value)); }} />
        </label>
        <label>
          <span>Image contrast</span><span className="hog-control-value" aria-hidden="true">{contrast}%</span>
          <input type="range" min={0} max={100} step={5} value={contrast} aria-valuetext={`${contrast} percent`} onChange={(event) => setContrast(Number(event.target.value))} />
        </label>
      </div>

      <div className="hog-views">
        <figure><figcaption>Synthetic image</figcaption><canvas width={64} height={64} ref={imageRef} className="hog-input" role="img" aria-label={`Synthetic ${pattern} at ${angle} degrees`} /></figure>
        <figure><figcaption>Cell gradient directions</figcaption><canvas width={256} height={256} ref={orientationRef} role="img" aria-label="Gradient directions and magnitudes in the image cells" /></figure>
        <figure className="hog-histogram">
          <figcaption>Orientation votes</figcaption>
          <dl className="hog-bars">
            {Array.from(totals, (vote, index) => {
              const degrees = index * HOG_BIN_ANGLE;
              const share = total > 0 ? 100 * vote / total : 0;
              return (
                <div key={degrees}>
                  <dt>{degrees}°</dt>
                  <dd aria-label={`${share.toFixed(1)} percent of gradient energy`}>
                    <span style={{ transform: `scaleY(${peak ? vote / peak : 0})` }} />
                    <span className="sr-only">{share.toFixed(1)}%</span>
                  </dd>
                </div>
              );
            })}
          </dl>
        </figure>
      </div>

      <dl className="hog-readout">
        <div><dt>Dominant gradient</dt><dd>{dominant === null ? "Flat image" : `${dominant}°`}</dd></div>
        <div><dt>Orientation bins</dt><dd>9 unsigned</dd></div>
        <div><dt>Normalised descriptor</dt><dd>{descriptor.length.toLocaleString("en-GB")} values</dd></div>
      </dl>
      <p className="mt-4 max-w-[68ch] text-sm text-ink-2">
        Each 8 × 8 cell accumulates gradient votes. Overlapping 2 × 2 blocks are normalised with L2-Hys to reduce the effect of contrast. The chart shows raw votes before normalisation.
      </p>
    </div>
  );
}
