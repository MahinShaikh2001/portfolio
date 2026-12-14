import Link from "next/link";

const specialties = [
  {
    title: "AI and Generative AI",
    description: "Ground answers in retrieved documents and telemetry. Route assistant actions through typed tools and permission checks.",
    techniques: "RAG · embeddings · LLM orchestration",
    project: { label: "Fleet diagnostics", href: "/projects/telematics-rag" },
    demo: { label: "Try retrieval", href: "/lab/rag-playground" },
  },
  {
    title: "Machine learning",
    description: "Group engine readings into operating patterns and find candidate vehicle stops from clusters of GPS points.",
    techniques: "KMeans · DBSCAN · scikit-learn",
    project: { label: "Engine health monitoring", href: "/projects/engine-health" },
    demo: { label: "Run KMeans", href: "/lab/kmeans" },
  },
  {
    title: "Deep learning and computer vision",
    description: "Train a YOLOv8x model to detect walls in annotated floor plans. Evaluate its predictions with precision, recall and mAP.",
    techniques: "PyTorch · YOLOv8x · OpenCV · CUDA",
    project: { label: "Floor-plan case study", href: "/projects/floorplan-cv" },
    demo: { label: "Try the browser wall scan", href: "/projects/floorplan-cv#wall-scan" },
  },
  {
    title: "Python and FastAPI",
    description: "Build typed API boundaries for intake, tool execution and report workflows. Keep state transitions explicit as requests move through the system.",
    techniques: "Python · FastAPI · Pydantic · webhooks",
    project: { label: "Home-services agents", href: "/projects/home-service-agents" },
    demo: { label: "Try a workflow", href: "/lab/repair-workflow" },
  },
  {
    title: "Data management and analytics",
    description: "Read partitioned telemetry, deduplicate device records, and turn typed inputs into reports with reproducible calculations.",
    techniques: "Cassandra · MySQL · MongoDB · pandas",
    project: { label: "Device inventory export", href: "/projects/device-inventory-export" },
    demo: { label: "Reconcile sample devices", href: "/lab/engineering-workbench#try-device-inventory-export" },
  },
  {
    title: "Engineering automation",
    description: "Automate repository inventories, fleet reconciliation, and worklog reports with outputs operators can review.",
    techniques: "Git LFS · CSV automation · HTTP APIs",
    project: { label: "Repository migration", href: "/projects/repository-migration" },
    demo: { label: "Compare sample inventories", href: "/lab/engineering-workbench#try-repository-migration" },
  },
];

export function SkillShowcase() {
  return (
    <section id="skill-showcase" aria-labelledby="skill-showcase-title" className="shell py-14 md:py-20">
      <h2 id="skill-showcase-title" className="h1">Skills in practice</h2>
      <ul className="mt-7 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {specialties.map(({ title, description, techniques, project, demo }) => (
          <li key={title} className="flex min-w-0 flex-col rounded-xl border border-rule bg-bg-2 p-5 transition-colors hover:border-rule-strong md:p-6">
            <h3 className="h3">{title}</h3>
            <p className="mb-3 mt-3 text-ink-2">{description}</p>
            <p className="mb-5 text-sm font-medium text-ink-3">{techniques}</p>
            <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 border-t border-rule pt-3 text-sm">
              <Link className="link py-1" href={project.href}>{project.label}</Link>
              <a className="link py-1" href={demo.href}>{demo.label} <span aria-hidden>↗</span></a>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
