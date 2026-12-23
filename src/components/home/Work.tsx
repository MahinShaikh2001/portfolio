import Link from "next/link";
import Image from "next/image";
import { flagships, projectOutcomes } from "@/content/projects";
import { projectCover, showcase } from "@/content/showcase";
import { ProjectVisual } from "@/components/visuals/ProjectVisual";
import { ProjectScene } from "@/components/visuals/ProjectScene";

const [featured, ...more] = flagships;

export function Work() {
  return (
    <section id="work" aria-labelledby="work-title" className="work-exhibit">
      <div className="shell">
        <div className="work-heading">
          <div><p className="section-eyebrow">Professional projects</p><h2 id="work-title" className="h1">Selected work</h2></div>
          <div className="work-heading-aside"><p>From language models and document understanding to spatial vision and operational analytics.</p><Link href="/projects" className="editorial-link">All projects <span aria-hidden>↗</span></Link></div>
        </div>

        <article id={`work-${featured.slug}`} className="work-feature">
          <div className="work-feature-copy">
            <p className="work-kicker">{showcase[featured.slug].label}</p>
            <h3 className="work-feature-title"><Link href={`/projects/${featured.slug}`}>{featured.name}</Link></h3>
            <p className="work-feature-description">{projectOutcomes[featured.slug]}</p>
            <ul className="featured-functions">{showcase[featured.slug].features.slice(0, 3).map((feature) => <li key={feature}>{feature}</li>)}</ul>
            <ul className="project-keywords">{showcase[featured.slug].keywords.map((keyword) => <li key={keyword}>{keyword}</li>)}</ul>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link href={`/projects/${featured.slug}`} className="btn btn-solid">Read case study <span aria-hidden>↗</span></Link>
            </div>
          </div>
          <Link href={`/projects/${featured.slug}`} className="work-preview">
            <span className="sr-only">Read {featured.name} case study</span>
            <div className="case-art-stack">
              <Image src={projectCover(featured.slug)} width={1200} height={800} sizes="(min-width: 1000px) 48vw, 92vw" className="case-art-cover" alt="" />
              <ProjectScene slug={featured.slug} />
            </div>
            <span className="card-arrow" aria-hidden>↗</span>
          </Link>
        </article>

        <nav aria-label="More case studies" className="work-cases">
          <ul className="work-grid">
            {more.map((project) => { const story = showcase[project.slug]; return (
              <li key={project.slug} id={`work-${project.slug}`}>
                <Link href={`/projects/${project.slug}`} className="work-tile">
                  <div className="work-tile-art">
                    <div className="case-art-stack">
                      <Image src={projectCover(project.slug)} alt="" width={1200} height={800} sizes="(min-width: 768px) 45vw, 92vw" className="case-art-cover" />
                      <ProjectScene slug={project.slug} />
                    </div>
                    <span className="card-arrow" aria-hidden>↗</span>
                  </div>
                  <div className="work-tile-copy">
                    <span className="work-kicker">{story.label}</span>
                    <h3 className="work-row-title">{project.name}</h3>
                    <p className="work-row-detail">{story.headline}</p>
                    <ul className="project-keywords">{story.keywords.map((keyword) => <li key={keyword}>{keyword}</li>)}</ul>
                    <span className="work-case-link">Explore case study <span aria-hidden>↗</span></span>
                  </div>
                </Link>
              </li>
            ); })}
          </ul>
        </nav>
        <section className="work-live" data-theme="dark" aria-labelledby="work-live-title">
          <div className="work-live-heading"><div><p className="work-kicker">Sample workflow simulation</p><h3 id="work-live-title" className="h2 mt-2">How an AI agent handles a request.</h3></div><Link className="btn btn-solid" href="/lab/agentic-simulator">Explore sample workflow ↗</Link></div>
          <ProjectVisual slug="home-service-agents" />
        </section>
      </div>
    </section>
  );
}
