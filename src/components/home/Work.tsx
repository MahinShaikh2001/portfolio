import Link from "next/link";
import Image from "next/image";
import { flagships, projectOutcomes } from "@/content/projects";

const [featured, ...more] = flagships;

export function Work() {
  return (
    <section id="work" aria-labelledby="work-title" className="work-exhibit">
      <div className="shell">
        <div className="work-heading">
          <h2 id="work-title" className="h1">Selected work</h2>
          <Link href="/projects" className="link">All projects <span aria-hidden>↗</span></Link>
        </div>

        <article id={`work-${featured.slug}`} className="work-feature">
          <div className="work-feature-copy">
            <p className="work-kicker">Home services</p>
            <h3 className="work-feature-title"><Link href={`/projects/${featured.slug}`}>{featured.name}</Link></h3>
            <p className="work-feature-description">{projectOutcomes[featured.slug]}</p>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link href={`/projects/${featured.slug}`} className="btn btn-solid">Read case study <span aria-hidden>↗</span></Link>
              <Link href="/lab/repair-workflow" className="link">Try a sample booking <span aria-hidden>↗</span></Link>
            </div>
          </div>
          <div className="work-preview">
            <Image src="/images/repair-dispatch-illustration.webp" width={1200} height={800} sizes="(min-width: 1000px) 48vw, 92vw" className="h-full w-full object-cover" alt="Illustration of a home connected to repair vans, a calendar, and an invoice" />
          </div>
        </article>

        <nav aria-label="More case studies" className="work-cases">
          <ul>
            {more.map((project) => (
              <li key={project.slug} id={`work-${project.slug}`}>
                <Link href={`/projects/${project.slug}`} className="work-row">
                  <span className="work-kicker">{project.company}</span>
                  <span className="work-row-title">{project.name}</span>
                  <span className="work-row-detail">{projectOutcomes[project.slug]}</span>
                  <span className="work-row-arrow card-arrow" aria-hidden>↗</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  );
}
