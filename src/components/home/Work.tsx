import Link from "next/link";
import { flagships, allProjects } from "@/content/projects";
import { showcase } from "@/content/showcase";
import { ProjectVisual } from "@/components/visuals/ProjectVisual";

const [featured, ...more] = flagships;

export function Work() {
  return (
    <section id="work" aria-labelledby="work-title" className="work-exhibit">
      <div className="shell">
        <div className="section-bar">
          <h2 id="work-title" className="h1">Selected work</h2>
          <Link href="/projects" className="editorial-link">All {allProjects.length} projects <span aria-hidden>↗</span></Link>
        </div>

        <article id={`work-${featured.slug}`} className="featured-case">
          <div>
            <p className="case-discipline">{showcase[featured.slug].label}</p>
            <h3 className="h2"><Link href={`/projects/${featured.slug}`}>{featured.name}</Link></h3>
            <p>In this example, a homeowner wants to book a visit and mark the job as paid. The assistant can set a time, but payment has to wait until the job is complete.</p>
            <p>I built two WhatsApp agents, one for each side of a repair. Both use the same webhook. A state machine limits the actions each agent can request, and the API validates the arguments before writing to MySQL.</p>
            <p className="case-tools">Python · FastAPI · Pydantic · MySQL</p>
            <div className="case-links">
              <Link href={`/projects/${featured.slug}`} className="editorial-link">Read case study <span aria-hidden>↗</span></Link>
              <Link href="/lab/agentic-simulator" className="link">Explore sample workflow <span aria-hidden>↗</span></Link>
            </div>
          </div>
          <div className="example-agent"><ProjectVisual slug={featured.slug} /></div>
        </article>

        <nav aria-label="More case studies">
          <ul className="case-index">
            {more.map(p => (
              <li key={p.slug} id={`work-${p.slug}`}>
                <Link href={`/projects/${p.slug}`}>
                  <span className="case-discipline">{showcase[p.slug].label}</span>
                  <h3>{p.name}</h3>
                  <span className="case-outcome">{showcase[p.slug].headline}</span>
                  <span className="case-open" aria-hidden>↗</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  );
}
