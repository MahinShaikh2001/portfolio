import { AgentVisual } from "./AgentVisual";
import { DocsVisual } from "./DocsVisual";
import { PlanVisual } from "./PlanVisual";
import { ReportVisual } from "./ReportVisual";
import { TelematicsVisual } from "./TelematicsVisual";
import { TrackingVisual } from "./TrackingVisual";

/** The same picture a project has on the home page opens its case study. */
export function ProjectVisual({ slug }: { slug: string }) {
  if (slug === "home-service-agents") return <AgentVisual />;
  if (slug === "learning-document-pipeline") return <DocsVisual />;
  if (slug === "analytics-report-engine") return <ReportVisual />;
  if (slug === "telematics-rag") return <div className="grid items-start gap-8 lg:grid-cols-2"><TrackingVisual /><TelematicsVisual /></div>;
  if (slug === "floorplan-cv") return <div className="max-w-5xl"><PlanVisual /></div>;
  return null;
}
