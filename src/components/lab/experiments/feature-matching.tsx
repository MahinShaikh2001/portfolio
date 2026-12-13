"use client";

import { useState } from "react";
import { Segmented, Slider } from "@/components/ui/controls";
import { enrolled, featureSimilarity, probes } from "@/lib/ml/feature-match";

export default function FeatureMatching() {
  const [probe, setProbe] = useState<keyof typeof probes>("similar");
  const [threshold, setThreshold] = useState(0.85);
  const compared = probes[probe];
  const score = featureSimilarity(enrolled, compared);
  const matched = score >= threshold;

  return (
    <div className="grid gap-7">
      <p className="max-w-[62ch] text-ink-2">Switch between two generated numeric vectors and adjust the threshold. The browser computes cosine similarity and checks whether the score meets the decision threshold.</p>
      <div className="grid gap-6 md:grid-cols-2">
        <Segmented label="Synthetic probe" options={[{ value: "similar", label: "Similar vector" }, { value: "different", label: "Different vector" }]} value={probe} onChange={setProbe} />
        <Slider label="Match threshold" value={threshold} min={0} max={1} step={0.01} onChange={setThreshold} format={(value) => value.toFixed(2)} />
      </div>
      <svg viewBox="0 0 420 135" className="w-full max-w-[44rem] rounded-lg border border-rule bg-bg-2" role="img" aria-label="Reference vector and probe vector drawn as pairs of bars">
        {enrolled.map((value, index) => (
          <g key={index} transform={`translate(${30 + index * 64} 110)`}>
            <rect x="0" y={-92 * value} width="17" height={92 * value} rx="2" fill="var(--ink-2)" />
            <rect x="21" y={-92 * compared[index]} width="17" height={92 * compared[index]} rx="2" fill="var(--signal)" />
            <text x="19" y="17" textAnchor="middle" fontSize="12" fill="var(--ink-2)">{index + 1}</text>
          </g>
        ))}
      </svg>
      <p className="text-sm text-ink-2">Light bars represent the reference. Accent bars represent the probe.</p>
      <p role="status" className="rounded-md border border-rule p-4">
        <strong className={matched ? "text-ok" : "text-warn"}>{matched ? "Match" : "Below threshold"}</strong>
        {" · "}Cosine similarity {score.toFixed(3)} · threshold {threshold.toFixed(2)}
      </p>
      <p className="text-sm text-ink-2">The vectors are generated numbers. The demo uses no photos, camera, or biometric data.</p>
    </div>
  );
}
