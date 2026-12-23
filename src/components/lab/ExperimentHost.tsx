"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

function Loading() {
  return (
    <div className="flex min-h-[420px] items-center justify-center rounded-lg border border-rule text-ink-3" role="status">
      Loading experiment…
    </div>
  );
}

// Each experiment is its own chunk, loaded only on its own page.
const registry: Record<string, ComponentType> = {
  "repair-workflow": dynamic(() => import("./experiments/repair-workflow"), { ssr: false, loading: Loading }),
  "agentic-simulator": dynamic(() => import("./experiments/agentic-simulator"), { ssr: false, loading: Loading }),
  "rag-playground": dynamic(() => import("./experiments/rag-playground"), { ssr: false, loading: Loading }),
  "llm-orchestration": dynamic(() => import("./experiments/llm-orchestration"), { ssr: false, loading: Loading }),
  "document-intelligence": dynamic(() => import("./experiments/document-intelligence"), { ssr: false, loading: Loading }),
  "voice-pipeline": dynamic(() => import("./experiments/voice-pipeline"), { ssr: false, loading: Loading }),
  "reliability-inspector": dynamic(() => import("./experiments/reliability-inspector"), { ssr: false, loading: Loading }),
  kmeans: dynamic(() => import("./experiments/kmeans"), { ssr: false, loading: Loading }),
  "vehicle-twin": dynamic(() => import("./experiments/vehicle-twin"), { ssr: false, loading: Loading }),
  "floorplan-vision": dynamic(() => import("./experiments/floorplan-vision"), { ssr: false, loading: Loading }),
  "feature-matching": dynamic(() => import("./experiments/feature-matching"), { ssr: false, loading: Loading }),
  "hog-features": dynamic(() => import("./experiments/hog-features"), { ssr: false, loading: Loading }),
  "indoor-positioning": dynamic(() => import("./experiments/indoor-positioning"), { ssr: false, loading: Loading }),
  "fuel-anomaly": dynamic(() => import("./experiments/fuel-anomaly"), { ssr: false, loading: Loading }),
  "fuel-calibration": dynamic(() => import("./experiments/fuel-calibration"), { ssr: false, loading: Loading }),
  "shortest-route": dynamic(() => import("./experiments/shortest-route"), { ssr: false, loading: Loading }),
  "analytics-builder": dynamic(() => import("./experiments/analytics-builder"), { ssr: false, loading: Loading }),
};

const Workbench = dynamic(() => import("./experiments/engineering-workbench"), { ssr: false, loading: Loading });

export function ExperimentHost({ slug, projectSlug }: { slug: string; projectSlug?: string }) {
  if (slug === "engineering-workbench") return <Workbench projectSlug={projectSlug} />;
  const C = registry[slug];
  if (!C) return <p className="text-fail">This experiment is not available.</p>;
  return <C />;
}
