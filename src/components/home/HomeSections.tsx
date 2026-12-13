import Link from "next/link";
import { education, pillars, profile } from "@/content/profile";
import { roles } from "@/content/experience";
import { contributions, getProject, projectDemoHref } from "@/content/projects";
import { experiments, labModeLabel } from "@/content/lab";
import { ClusterPlot, CoveragePlot, FuelPlot, MatchPlot } from "@/components/visuals/MlPlots";
import { AnimatedPlot } from "@/components/visuals/AnimatedPlot";
import { CopyEmail } from "@/components/site/CopyEmail";
import { AskButton } from "./AskButton";
import { CareerTimeline } from "./CareerTimeline";
import { ClusterToy } from "./ClusterToy";

const projectHref = (slug: string) => `/projects/${slug}`;

export function Pillars() {
  return (
    <section aria-labelledby="pillars-title" data-theme="dark" data-ground="obsidian" className="pb-20 pt-16 md:pb-28 md:pt-24">
      <div className="shell">
        <h2 id="pillars-title" className="h2 max-w-[26ch]">The model is one part. I build the whole system around it.</h2>
        <ul className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 xl:grid-cols-4">
          {pillars.map((p) => (
            <li key={p.id} className="flex flex-col border-t-2 border-ink pt-5">
              <h3 className="h3">{p.name}</h3>
              <p className="mt-3 text-ink-2">{p.detail}</p>
              <p className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-5 text-[0.95rem]">
                {p.projects.map((s) => (
                  <Link key={s} href={projectHref(s)} className="link">
                    {getProject(s)!.name}
                  </Link>
                ))}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const plots: Record<string, () => React.JSX.Element> = { "engine-health": ClusterPlot, "fuel-anomaly": FuelPlot, "indoor-positioning": CoveragePlot, "driver-id": MatchPlot };

export function MoreMl() {
  return (
    <section aria-labelledby="ml-title" data-theme="dark" data-ground="obsidian" className="py-20 md:py-28">
      <div className="shell">
        <h2 id="ml-title" className="h2 max-w-[24ch]">More machine learning I contributed to at Uffizio</h2>
        <ul className="mt-12 grid gap-x-10 gap-y-14 sm:grid-cols-2 xl:grid-cols-4">
          {contributions.filter((project) => !project.classification).map((c) => {
            const Plot = plots[c.slug];
            return (
              <li key={c.slug}>
                {Plot && <AnimatedPlot label={c.name}><Plot /></AnimatedPlot>}
                <h3 className="mt-5 text-[1.3rem] font-semibold tracking-tight">{c.name}</h3>
                <p className="mt-2 text-ink-2">{c.summary}</p>
                {c.labLinks[0] && (
                  <Link href={projectDemoHref(c.labLinks[0])} className="link mt-3 inline-block">
                    {c.labLinks[0].label}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
        <p className="mt-10 text-[0.9rem] text-ink-3">Plots are drawn from synthetic data. No vehicle, driver or face data is used on this site.</p>
        <Link href="/projects" className="link mt-5 inline-block">Explore all projects <span aria-hidden>↗</span></Link>
      </div>
    </section>
  );
}

export function CareerSection() {
  const e = education[0];
  return (
    <section aria-labelledby="career-title" data-theme="light" data-ground="ice" className="py-20 md:py-28">
      <div className="shell">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 id="career-title" className="h1">Where I&apos;ve worked</h2>
          <Link href="/experience" className="link py-2">Full experience</Link>
        </div>

        <div className="mt-12">
          <CareerTimeline roles={roles} education={e} base="/experience" />
        </div>

        <div className="mt-12 grid gap-14 lg:grid-cols-2 lg:gap-20">
          {roles.map((r) => (
            <article key={r.id}>
              <p className="text-ink-2">{r.startLabel} to {r.endLabel.toLowerCase() === "present" ? "now" : r.endLabel}, {r.location}</p>
              <h3 className="h2 mt-2">{r.company}</h3>
              <p className="mt-1 text-[1.2rem] font-semibold">{r.title}</p>
              <ul className="mt-6 border-b border-rule">
                {r.highlights.map((h) => (
                  <li key={h} className="border-t border-rule py-3.5 text-ink-2">{h}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        <dl className="mt-14 grid gap-8 border-t-2 border-ink pt-6 md:grid-cols-3">
          <div>
            <dt className="text-ink-2">Education</dt>
            <dd className="mt-1 text-[1.2rem] font-semibold leading-snug">{e.degree} and {e.paired}</dd>
          </div>
          <div>
            <dt className="text-ink-2">University</dt>
            <dd className="mt-1 text-[1.2rem] font-semibold leading-snug">{e.institution}, {e.start} to {e.end}. CGPA {e.cgpa}</dd>
          </div>
          <div>
            <dt className="text-ink-2">Languages</dt>
            <dd className="mt-1 text-[1.2rem] font-semibold leading-snug">{profile.languages.map((l) => `${l.name} (${l.level.toLowerCase()})`).join(", ")}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

export function LabSection() {
  return (
    <section aria-labelledby="lab-title" data-theme="dark" data-ground="obsidian" className="py-20 md:py-28">
      <div className="shell grid gap-14 xl:grid-cols-[1.1fr_0.9fr] xl:gap-20">
        <div>
          <h2 id="lab-title" className="h1">Don&apos;t take my word for it. Run it.</h2>
          <p className="lede mt-5">This is real KMeans, the method behind the engine-health work, running in your browser on synthetic readings.</p>
          <div className="mt-9">
            <ClusterToy />
          </div>
        </div>
        <div>
          <h3 className="h3">All {experiments.length} experiments</h3>
          <ul className="mt-5 border-b border-rule">
            {experiments.map((x) => (
              <li key={x.slug} className="border-t border-rule">
                <Link href={`/lab/${x.slug}`} className="group flex flex-wrap items-baseline justify-between gap-x-6 py-3">
                  <span className="text-[1.2rem] font-semibold tracking-tight group-hover:text-signal">{x.name}</span>
                  <span className="text-[0.95rem] text-ink-3">{labModeLabel[x.modes[0]]}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/lab" className="btn btn-line mt-7">Open the lab</Link>
        </div>
      </div>
    </section>
  );
}

export function Closing() {
  return (
    <section aria-labelledby="contact-title" data-ground="cyan" className="py-20 md:py-28">
      <div className="shell">
        <h2 id="contact-title" className="display">Need AI that holds up in production?</h2>
        <div className="mt-12 grid gap-8 border-t-2 border-ink pt-7 lg:grid-cols-[1.4fr_0.6fr] lg:gap-20">
          <div>
            <CopyEmail large />
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={profile.resumePath} download className="btn btn-solid">Download résumé</a>
              <a href={profile.linkedin} target="_blank" rel="me noopener" className="btn btn-line">LinkedIn profile</a>
              <AskButton />
            </div>
          </div>
          <p className="text-[1.15rem]">{profile.availabilityLong}</p>
        </div>
      </div>
    </section>
  );
}
