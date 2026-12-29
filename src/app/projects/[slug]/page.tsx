import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { allProjects, flagships, getProject, projectDemoHref, projectOutcomes, type Contribution } from "@/content/projects";
import { getExperiment } from "@/content/lab";
import { engineeringNotes } from "@/content/engineering";
import { caseDetails } from "@/content/case-details";
import { contributionWorkflows } from "@/content/contribution-workflows";
import { skills } from "@/content/skills";
import { PageHeader } from "@/components/site/PageHeader";
import { ExperimentHost } from "@/components/lab/ExperimentHost";
import { ArchitectureDiagram } from "@/components/arch/ArchitectureDiagram";
import { EngineeringFlow } from "@/components/projects/EngineeringFlow";
import { ProjectVisual } from "@/components/visuals/ProjectVisual";
import { WorkflowPreview } from "@/components/visuals/WorkflowPreview";
import { projectGround } from "@/components/visuals/grounds";
import { pageMeta } from "@/lib/seo";
import { projectCover, showcase } from "@/content/showcase";

export function generateStaticParams() {
  return allProjects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = getProject(slug);
  if (!p) return {};
  const note = engineeringNotes[slug];
  return { ...pageMeta({
    title: `${p.name} — ${note?.searchTitle ?? p.tagline}`,
    description: note?.searchDescription ?? p.tagline,
    path: `/projects/${p.slug}`,
  }), keywords: [...p.tech, ...p.domains, ...(showcase[slug]?.keywords ?? [])] };
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="case-content-section grid gap-6 border-t border-rule py-14 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
      <h2 id={id} className="h3 text-ink">
        {title}
      </h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

const componentsByProject: Readonly<Record<string, readonly string[]>> = {
  "analytics-report-engine": ["report-insight-publishing"],
  "telematics-rag": ["documentation-indexing", "device-inventory-export"],
};

export default function CaseStudyPage({ params }: PageProps<"/projects/[slug]">) {
  // URL data is read inside Suspense so the shared navigation shell stays instant;
  // every slug is still fully prerendered at build time via generateStaticParams.
  return (
    <Suspense fallback={<div className="min-h-[80vh]" aria-busy="true" />}>
      <CaseStudyPageBody params={params} />
    </Suspense>
  );
}

function ContributionPage({ project }: { project: Contribution }) {
  const workflow = contributionWorkflows[project.slug];
  const linkedSkills = skills.filter(({ projects }) => projects.includes(project.slug));
  return (
    <article>
      <PageHeader title={project.name} lede={project.tagline} crumbs={[
        { name: "Projects", path: "/projects" },
        { name: project.name, path: `/projects/${project.slug}` },
      ]}>
        <p className="mt-6 text-sm text-ink-2">{project.company} · {project.classification ?? "Applied ML contribution"}</p>
        <ul className="project-keywords">{project.tech.map((technology) => <li key={technology}>{technology}</li>)}</ul>
        <a className="btn btn-solid mt-5" href="#preview">Try a sample demo <span aria-hidden>↓</span></a>
        <nav aria-label="In this project" className="mt-6 flex flex-wrap gap-x-5 gap-y-3 text-sm">
          <a href="#summary" className="link">What it does</a>
          <a href="#preview" className="link">Interactive preview</a>
          <a href="#workflow" className="link">How it works</a>
          <a href="#demos" className="link">Browser demos</a>
        </nav>
      </PageHeader>
      <div className="shell">
        <section className="contribution-showcase" aria-label="Project workflow illustration">
          <figure className="contribution-cover"><Image src={projectCover(project.slug)} alt={`Conceptual illustration of ${project.name.toLowerCase()}`} width={1200} height={800} sizes="(min-width: 900px) 48vw, 92vw" /><figcaption>AI-generated project illustration</figcaption></figure>
          <WorkflowPreview steps={workflow.steps} output={workflow.output} />
        </section>
        <Section id="summary" title="What it does">
          <p className="max-w-[65ch] text-lg text-ink-2">{project.summary}</p>
        </Section>
        <Section id="workflow" title="How it works">
          <dl className="grid gap-4 text-ink-2">
            <div className="rounded-xl border border-rule bg-bg-2 p-5">
              <dt className="font-semibold text-ink">Input</dt>
              <dd className="mt-2">{workflow.input}</dd>
            </div>
            <div className="rounded-xl border border-rule bg-bg-2 p-5">
              <dt className="font-semibold text-ink">Features and functions</dt>
              <dd><ol className="mt-2 list-decimal space-y-2 pl-5">{workflow.steps.map((step) => <li key={step}>{step}</li>)}</ol></dd>
            </div>
            <div className="rounded-xl border border-rule bg-bg-2 p-5">
              <dt className="font-semibold text-ink">Output</dt>
              <dd className="mt-2">{workflow.output}</dd>
            </div>
          </dl>
          {project.technicalNotes && <ul className="mt-5 list-disc space-y-3 pl-5 text-ink-2">{project.technicalNotes.map((note) => <li key={note}>{note}</li>)}</ul>}
          <p className="mt-5 text-sm text-ink-3"><strong>Technologies</strong> · {project.tech.join(" · ")}</p>
          {linkedSkills.length > 0 && (
            <ul aria-label="Skills demonstrated" className="mt-4 flex flex-wrap gap-2">
              {linkedSkills.map(({ name }) => (
                <li key={name}><Link className="inline-flex rounded-full border border-rule px-3 py-1.5 text-sm hover:border-signal" href={`/skills?q=${encodeURIComponent(name)}`}>{name}</Link></li>
              ))}
            </ul>
          )}
        </Section>
        <section id="preview" aria-labelledby="preview-title" className="contribution-demo">
          <div className="contribution-demo-heading"><div><h2 id="preview-title" className="h2">Interactive preview</h2><p className="mt-2 text-ink-2">{workflow.demo}</p><p className="mt-2 text-sm text-ink-3">Example implementation with synthetic data.</p></div><a href={projectDemoHref(project.labLinks[0])} className="btn btn-line">Open standalone example ↗</a></div>
          <ExperimentHost slug={project.labLinks[0].slug} projectSlug={project.slug} />
        </section>
        <Section id="demos" title="Browser demos">
          <p className="mb-5 text-ink-2">{workflow.demo}</p>
          <ul className="grid gap-3">
            {project.labLinks.map((demo) => (
              <li key={projectDemoHref(demo)}>
                <a className="link" href={projectDemoHref(demo)}>{demo.label} <span aria-hidden>↗</span></a>
                {!demo.section && <p className="mt-1 text-sm text-ink-2">{getExperiment(demo.slug)?.summary}</p>}
              </li>
            ))}
          </ul>
        </Section>
        <div className="border-t border-rule py-8"><Link href="/projects" className="link">Back to all projects</Link></div>
      </div>
    </article>
  );
}

async function CaseStudyPageBody({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = getProject(slug);
  if (!p) notFound();
  if (p.kind === "contribution") return <ContributionPage project={p} />;
  const i = flagships.findIndex((f) => f.slug === slug);
  const next = flagships[(i + 1) % flagships.length];
  const engineering = engineeringNotes[p.slug];
  const details = caseDetails[p.slug];
  const story = showcase[p.slug];
  const wallDetection = p.slug === "floorplan-cv";

  return (
    <article>
      <PageHeader
        title={p.name}
        lede={projectOutcomes[p.slug] ?? p.tagline}
        crumbs={[
          { name: "Projects", path: "/projects" },
          { name: p.name, path: `/projects/${p.slug}` },
        ]}
      >
        {story && <ul className="project-keywords mt-6">{story.keywords.map((keyword) => <li key={keyword}>{keyword}</li>)}</ul>}
        <dl className="mt-10 flex flex-wrap gap-x-10 gap-y-4 border-t border-rule pt-5">
          <div>
            <dt className="text-ink-3">Company</dt>
            <dd className="text-ink">{p.company}</dd>
          </div>
          <div>
            <dt className="text-ink-3">Period</dt>
            <dd className="text-ink">{p.period}</dd>
          </div>
          <div>
            <dt className="text-ink-3">Domains</dt>
            <dd className="text-ink">{p.domains.join(", ")}</dd>
          </div>
        </dl>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          {wallDetection && <a className="btn btn-solid" href="#wall-scan">Try sample wall detection <span aria-hidden>↓</span></a>}
          {p.labLinks[0] && <a className={wallDetection ? "link" : "btn btn-solid"} href={projectDemoHref(p.labLinks[0])}>Run the browser demo <span aria-hidden>↗</span></a>}
        </div>
        <nav aria-label="In this case study" className="mt-6 border-t border-rule pt-3">
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-2">
            <li><a className="link inline-block py-2" href="#problem">What it does</a></li>
            <li><a className="link inline-block py-2" href="#preview">Interactive preview</a></li>
            {details && <li><a className="link inline-block py-2" href="#example">Worked example</a></li>}
            {engineering && <li><a className="link inline-block py-2" href="#engineering">Engineering walkthrough</a></li>}
            <li><a className="link inline-block py-2" href="#decisions">Trade-offs</a></li>
            {p.labLinks.length > 0 && <li><a className="link inline-block py-2" href="#lab">More demos</a></li>}
          </ul>
        </nav>
      </PageHeader>

      {story && <section className="shell case-result" aria-labelledby="capabilities-title">
        <div className="case-result-grid">
          <div><p className="work-kicker">{story.label}</p><h2 id="capabilities-title" className="h2 mt-3">{story.headline}</h2><p className="mt-4 text-ink-2">{p.tagline}</p></div>
          <div className="case-feature-list"><h3 className="text-sm font-bold text-ink-2">Core functionality</h3><ul>{story.features.map((feature) => <li key={feature}><span aria-hidden>↳</span>{feature}</li>)}</ul></div>
        </div>
        {!details && <figure className="case-standalone-image mt-5"><div className="case-illustration"><Image src={projectCover(p.slug)} alt={`Conceptual illustration of ${p.name.toLowerCase()}`} width={1200} height={800} sizes="(min-width: 900px) 70vw, 92vw" /></div><figcaption className="mt-2 text-sm text-ink-3">AI-generated project illustration</figcaption></figure>}
      </section>}

      {wallDetection && (
        <div className="shell">
          <section id="wall-scan" aria-labelledby="wall-scan-title" className="py-10 md:py-14">
            <h2 id="wall-scan-title" className="h2 mb-2">Sample floor-plan wall detection</h2>
            <p className="mb-5 text-ink-2">A browser exercise using a generated floor plan and a classical image-processing scan.</p>
            <ExperimentHost slug="floorplan-vision" />
          </section>
        </div>
      )}
      <div className="shell">
        <Section id="problem" title="What it does">
          <p className="max-w-[62ch] text-[length:var(--step-1)] leading-snug">{p.problem}</p>
        </Section>
      </div>

      <section id="preview" aria-labelledby="preview-title" data-theme={projectGround[p.slug] === "ice" ? "light" : "dark"} data-ground={projectGround[p.slug]} className="py-10 md:py-14">
        <div className="shell">
          <h2 id="preview-title" className="h3 mb-2">Interactive preview</h2>
          <p className="mb-6 text-sm text-ink-2">Illustrative workflow using sample data.</p>
          <ProjectVisual slug={p.slug} />
        </div>
      </section>

      <div className="shell">
        {details && (
          <section id="example" aria-labelledby="example-title" className="border-b border-rule py-14">
            <div className="grid items-center gap-7 lg:grid-cols-2 lg:gap-12">
              <div>
                <h2 id="example-title" className="h2">{details.title}</h2>
                <p className="lede mt-4">{details.intro}</p>
                <a className="btn btn-solid mt-6" href={projectDemoHref(p.labLinks[0])}>Try this workflow <span aria-hidden>↗</span></a>
              </div>
              <figure>
                <div className="case-illustration">
                  <Image src={projectCover(p.slug)} alt={details.alt} width={1200} height={800} sizes="(min-width: 1024px) 47vw, 100vw" className="h-auto w-full" />
                </div>
                <figcaption className="mt-2 text-sm text-ink-3">AI-generated illustration</figcaption>
              </figure>
            </div>
            <ol className="mt-9 grid gap-4 lg:grid-cols-3">
              {details.examples.map(({ title, input, behaviour, result }) => (
                <li key={title} className="rounded-md border border-rule bg-bg-2 p-5">
                  <h3 className="h3">{title}</h3>
                  <p className="mt-3 font-semibold">{input}</p>
                  <p className="mt-3 text-ink-2">{behaviour}</p>
                  <p className="mt-4 border-t border-rule pt-3 font-mono text-xs leading-relaxed text-ink-2">{result}</p>
                </li>
              ))}
            </ol>
          </section>
        )}
        {engineering && (
          <section aria-labelledby="engineering" className="py-14">
            <div className="article-notes">
              <h2 id="engineering" className="h3">Engineering walkthrough</h2>
              <h3 className="mt-5 text-xl font-semibold">{engineering.title}</h3>
              <p className="mt-2 max-w-[65ch] text-ink-2">{engineering.summary}</p>
              <EngineeringFlow stages={engineering.pipeline} />
              <dl className="mt-6 grid gap-5 md:grid-cols-2">
                {engineering.checks.map(({ label, detail }) => (
                  <div key={label}>
                    <dt className="font-semibold">{label}</dt>
                    <dd className="mt-1 text-ink-2">{detail}</dd>
                  </div>
                ))}
              </dl>
              {p.slug === "floorplan-cv" && (
                <p className="mt-6 text-sm text-ink-2">
                  Explore classical feature extraction on synthetic images in the{" "}
                  <Link href="/lab/hog-features" className="link">Histogram of Oriented Gradients (HOG) lab</Link>.
                </p>
              )}
            </div>
          </section>
        )}
        <Section id="contrib" title="What I contributed">
          <ul className="max-w-[64ch] space-y-4">
            {p.contributions.map((c) => (
              <li key={c} className="border-t border-rule pt-4 text-ink-2">
                {c}
              </li>
            ))}
          </ul>
          <p className="mt-6 max-w-[64ch] text-sm text-ink-3">{p.teamNote}</p>
        </Section>

        <section aria-labelledby="arch" className="border-t border-rule py-14">
          <h2 id="arch" className="h3">
            System architecture
          </h2>
          <p className="mb-8 mt-2 max-w-[60ch] text-ink-2">A simplified public view. Select a component to see its responsibility and reliability mechanism.</p>
          <ArchitectureDiagram nodes={p.architecture.nodes} edges={p.architecture.edges} caption={p.architecture.caption} />
        </section>

        <Section id="impl" title="How it works">
          <div className="grid gap-8 md:grid-cols-2">
            {p.implementation.map((s) => (
              <div key={s.title}>
                <h3 className="text-[1.25rem] font-semibold leading-snug tracking-tight">{s.title}</h3>
                <p className="mt-2 text-ink-2">{s.body}</p>
              </div>
            ))}
          </div>
        </Section>
        {componentsByProject[p.slug] && (
          <Section id="related-components" title="Related engineering work">
            <ul className="grid gap-4">
              {componentsByProject[p.slug].map((componentSlug) => {
                const project = getProject(componentSlug);
                return project && (
                  <li key={componentSlug}>
                    <Link href={`/projects/${componentSlug}`} className="link font-semibold">{project.name}</Link>
                    <p className="mt-1 text-sm text-ink-2">{project.tagline}</p>
                  </li>
                );
              })}
            </ul>
          </Section>
        )}

        <Section id="challenges" title="Engineering challenges">
          <div className="space-y-6">
            {p.challenges.map((c) => (
              <div key={c.title}>
                <h3 className="text-[1.25rem] font-semibold leading-snug tracking-tight">{c.title}</h3>
                <p className="mt-1 max-w-[62ch] text-ink-2">{c.body}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section id="decisions" title="Decisions and trade-offs">
          <div className="overflow-x-auto" tabIndex={0}>
            <table className="w-full min-w-[520px] border-collapse text-left">
              <thead>
                <tr className="border-b border-rule-strong text-sm text-ink-3">
                  <th scope="col" className="py-3 pr-6 font-normal">
                    Decision
                  </th>
                  <th scope="col" className="py-3 font-normal">
                    Trade-off accepted
                  </th>
                </tr>
              </thead>
              <tbody>
                {p.decisions.map((d) => (
                  <tr key={d.decision} className="border-b border-rule align-top">
                    <td className="py-4 pr-6 text-ink">{d.decision}</td>
                    <td className="py-4 text-ink-2">{d.tradeoff}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section id="reliability" title="Reliability">
          <ul className="grid gap-x-10 sm:grid-cols-2">
            {p.reliability.map((r) => (
              <li key={r} className="border-t border-rule py-3 text-[1.1rem] font-semibold">
                {r}
              </li>
            ))}
          </ul>
        </Section>

        <Section id="results" title="Results">
          <ul className="max-w-[62ch] space-y-3">
            {p.results.map((r) => (
              <li key={r} className="text-ink-2">
                {r}
              </li>
            ))}
          </ul>
        </Section>

        <Section id="stack" title="Technologies and skills">
          <p className="text-[1.35rem] font-semibold leading-snug tracking-tight">{p.tech.join(", ")}</p>
          <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-sm">
            {p.skills.map((s) => (
              <li key={s}>
                <Link href={`/skills?q=${encodeURIComponent(s)}`} className="text-ink-2 underline decoration-rule-strong underline-offset-4 hover:text-ink">
                  {s}
                </Link>
              </li>
            ))}
          </ul>
        </Section>

        {p.labLinks.length > 0 && (
          <Section id="lab" title="Try the ideas">
            <ul className="flex flex-col gap-3">
              {p.labLinks.map((l) => (
                <li key={projectDemoHref(l)}>
                  <a href={projectDemoHref(l)} className="text-xl tracking-tight text-ink underline decoration-signal underline-offset-[6px] hover:text-signal">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-ink-3">These standalone sample demos demonstrate techniques from the case study using independent browser code.</p>
          </Section>
        )}

        <nav aria-label="Next case study" className="border-t border-rule py-16">
          <p className="text-sm text-ink-3">Next case study</p>
          <Link href={`/projects/${next.slug}`} className="h1 mt-3 block hover:text-signal">
            {next.name}
          </Link>
        </nav>
      </div>
    </article>
  );
}
