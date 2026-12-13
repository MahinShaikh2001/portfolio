import Link from "next/link";
import { AgentVisual } from "@/components/visuals/AgentVisual";
import { PlanVisual } from "@/components/visuals/PlanVisual";
import { TrackingVisual } from "@/components/visuals/TrackingVisual";
import { flagships } from "@/content/projects";
import { engineeringNotes } from "@/content/engineering";

const [featured, ...more] = flagships;

export function Work() {
  return (
    <section id="work" aria-labelledby="work-title" className="work-exhibit" data-theme="light" data-ground="ice">
      <div className="shell">
        <div className="work-heading">
          <h2 id="work-title" className="h1">Selected work</h2>
          <Link href="/projects" className="link">All projects <span aria-hidden>↗</span></Link>
        </div>

        <article id={`work-${featured.slug}`} className="work-feature">
          <div className="work-feature-copy">
            <p className="work-kicker">{featured.company} / Agentic AI</p>
            <h3 className="work-feature-title"><Link href={`/projects/${featured.slug}`}>{featured.name}</Link></h3>
            <p className="work-feature-description">Two messaging assistants handle job posting, provider matching, quotes, booking and invoices. State machines govern when each action can run.</p>
            <dl className="work-metrics">
              {featured.metrics.map((metric) => (
                <div key={metric.label}>
                  <dt>{metric.label}</dt>
                  <dd>{metric.value}</dd>
                </div>
              ))}
            </dl>
            <Link href={`/projects/${featured.slug}`} className="work-read">Read the full case study <span aria-hidden>↗</span></Link>
            <p className="mt-4"><Link href="/lab/repair-workflow" className="link">Try the repair workflow <span aria-hidden>↗</span></Link></p>
          </div>
          <div className="work-preview" data-theme="dark" data-ground="obsidian">
            <AgentVisual />
          </div>
        </article>

        <nav aria-label="More case studies" className="work-cases">
          <ul>
            {more.map((project) => (
              <li key={project.slug} id={`work-${project.slug}`}>
                <Link href={`/projects/${project.slug}`} className="work-row">
                  <span className="work-kicker">{project.company}</span>
                  <span className="work-row-title">{project.name}</span>
                  <span className="work-row-detail">{engineeringNotes[project.slug]?.title ?? project.tagline}</span>
                  <span className="work-row-arrow" aria-hidden>↗</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="work-motion-grid">
          <div className="work-motion-card" data-theme="dark" data-ground="obsidian">
            <PlanVisual />
            <p className="px-4 pb-4"><Link href="/projects/floorplan-cv#wall-scan" className="link">Try live wall detection <span aria-hidden>↗</span></Link></p>
          </div>
          <div className="work-motion-card" data-theme="dark" data-ground="obsidian">
            <TrackingVisual />
          </div>
        </div>
      </div>
    </section>
  );
}
