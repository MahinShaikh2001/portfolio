import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/site/PageHeader";
import { roles } from "@/content/experience";
import { getProject } from "@/content/projects";
import { CareerTimeline } from "@/components/home/CareerTimeline";
import { education } from "@/content/profile";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Experience — AI/ML Engineer at Impero and Uffizio",
  description:
    "About three years of applied AI/ML engineering: GenAI and agentic systems at Impero (Dec 2025–present) and applied ML, RAG and computer vision at Uffizio (Dec 2023–Dec 2025).",
  path: "/experience",
});

export default function ExperiencePage() {
  return (
    <>
      <PageHeader
        title="Experience"
        lede="About three years of production AI work, from telematics analytics and computer vision to agentic assistants and document intelligence."
        crumbs={[{ name: "Experience", path: "/experience" }]}
      />
      <div data-theme="light" data-ground="ice" className="py-12">
        <div className="shell">
          <CareerTimeline roles={roles} education={education[0]} />
        </div>
      </div>
      <div className="shell">
        <ol className="relative pt-16">
          {roles.map((r) => (
            <li key={r.id} id={r.id} className="scroll-mt-20 grid gap-6 border-t-2 border-ink py-14 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
              <div>
                <p className="flex items-center gap-2.5 text-ink-3">
                  {r.end === null && <span className="live-dot" aria-hidden />}
                  <time dateTime={r.start}>{r.startLabel}</time> – {r.end ? <time dateTime={r.end}>{r.endLabel}</time> : r.endLabel}
                </p>
                <h2 className="h1 mt-3">{r.company}</h2>
                <p className="mt-3 text-[1.25rem] font-semibold leading-snug">{r.title}</p>
                <p className="text-sm text-ink-3">{r.location}</p>
              </div>
              <div>
                <p className="text-[1.1rem] text-ink-2">{r.focus}</p>
                <ul className="mt-6 space-y-3">
                  {r.highlights.map((h) => (
                    <li key={h} className="border-t border-rule pt-3 text-ink-2">
                      {h}
                    </li>
                  ))}
                </ul>
                <h3 className="mt-8 text-sm text-ink-3">Projects from this role</h3>
                <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
                  {r.projects.map((s) => {
                    const p = getProject(s);
                    return p ? (
                      <li key={s}>
                        <Link href={`/projects/${s}`} className="underline decoration-rule-strong underline-offset-4 hover:decoration-signal">
                          {p.name}
                        </Link>
                      </li>
                    ) : null;
                  })}
                </ul>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}
