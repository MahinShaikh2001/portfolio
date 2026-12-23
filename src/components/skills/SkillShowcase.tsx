import Link from "next/link";
import { skills } from "@/content/skills";

const specialties = [
  {
    title: "Generative & Agentic AI",
    description: "Build context-aware assistants with retrieval, structured actions and permission checks.",
    techniques: "Agentic AI · RAG · Tool calling · Context engineering · LLM orchestration · Structured outputs",
    project: { label: "Fleet diagnostics", href: "/projects/telematics-rag" },
    demo: { label: "Try retrieval", href: "/lab/rag-playground" },
  },
  {
    title: "Machine learning",
    description: "Spot patterns in engine readings and find likely stopping places on a vehicle’s route.",
    techniques: "KMeans · DBSCAN · scikit-learn · Anomaly detection · Feature engineering",
    project: { label: "Engine health monitoring", href: "/projects/engine-health" },
    demo: { label: "Run KMeans", href: "/lab/kmeans" },
  },
  {
    title: "Deep learning and computer vision",
    description: "Train a model to find walls on floor plans and show people what it found on the drawing.",
    techniques: "PyTorch · YOLOv8x · OpenCV · HOG · CUDA",
    project: { label: "Floor-plan case study", href: "/projects/floorplan-cv" },
    demo: { label: "Try the browser wall scan", href: "/projects/floorplan-cv#wall-scan" },
  },
  {
    title: "Python and FastAPI",
    description: "Build the services behind booking a repair, handling a request, or generating a report.",
    techniques: "Python · FastAPI · Pydantic · Async processing · Celery · Redis · Webhooks",
    project: { label: "Home-services agents", href: "/projects/home-service-agents" },
    demo: { label: "Try a workflow", href: "/lab/repair-workflow" },
  },
  {
    title: "Data management and analytics",
    description: "Combine vehicle records, remove duplicates, and turn raw readings into reports teams can use.",
    techniques: "Time-series analytics · Cassandra · MySQL · MongoDB · pandas",
    project: { label: "Device inventory export", href: "/projects/device-inventory-export" },
    demo: { label: "Reconcile sample devices", href: "/lab/engineering-workbench#try-device-inventory-export" },
  },
  {
    title: "Engineering automation",
    description: "Automate repository inventories, fleet reconciliation, and worklog reports with outputs operators can review.",
    techniques: "Git LFS · CSV automation · HTTP APIs · Data reconciliation",
    project: { label: "Repository migration", href: "/projects/repository-migration" },
    demo: { label: "Compare sample inventories", href: "/lab/engineering-workbench#try-repository-migration" },
  },
];

export function SkillShowcase({ showIndex = false }: { showIndex?: boolean }) {
  return (
    <section id="skill-showcase" aria-labelledby="skill-showcase-title" className="shell py-14 md:py-20">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div><p className="section-eyebrow">Technical capabilities</p><h2 id="skill-showcase-title" className="h1">Skills in practice</h2></div>
        {showIndex && <Link href="/skills" className="editorial-link">Browse {skills.length}+ technical skills <span aria-hidden>↗</span></Link>}
      </div>
      <ul className="skills-editorial-grid mt-9 grid md:grid-cols-2 xl:grid-cols-3">
        {specialties.map(({ title, description, techniques, project, demo }) => (
          <li key={title} className="skill-showcase-card flex min-w-0 flex-col p-5 md:p-7">
            <h3 className="h3">{title}</h3>
            <p className="mb-3 mt-3 text-ink-2">{description}</p>
            <ul className="mb-5 flex flex-wrap gap-1.5" aria-label="Techniques">
              {techniques.split(" · ").map((technique) => <li className="tech-chip" key={technique}>{technique}</li>)}
            </ul>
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
