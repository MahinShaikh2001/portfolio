import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHeader } from "@/components/site/PageHeader";
import { profile } from "@/content/profile";
import { roles } from "@/content/experience";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Résumé — Applied AI Engineer",
  description: "Download the current résumé of Mohamad Mahin Shaikh, Applied AI Engineer: GenAI and agentic systems, RAG, document intelligence, computer vision, Python and FastAPI.",
  path: "/resume",
});

export default function ResumePage() {
  return (
    <>
      <PageHeader title="Résumé" lede="The current one-page résumé. Contact details are limited to email and LinkedIn." crumbs={[{ name: "Résumé", path: "/resume" }]}>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href={profile.resumePath} download className="inline-flex min-h-12 items-center rounded-full bg-signal px-6 font-medium text-signal-ink">
            Download PDF
          </a>
          <a href={profile.resumePath} target="_blank" rel="noopener" className="inline-flex min-h-12 items-center rounded-full border border-rule-strong px-6 hover:border-signal">
            Open in a new tab
          </a>
        </div>
      </PageHeader>
      <div className="shell grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
        <section aria-labelledby="summary" className="border-t border-rule pt-10">
          <h2 id="summary" className="h3">
            At a glance
          </h2>
          <p className="mt-4 text-ink-2">{profile.summary}</p>
          <ul className="mt-6 space-y-4">
            {roles.map((r) => (
              <li key={r.id}>
                <p className="text-ink">{r.title}</p>
                <p className="text-sm text-ink-3">
                  {r.company} · {r.startLabel} – {r.endLabel}
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-sm text-ink-3">
            Prefer a web version? <Link href="/experience" className="underline underline-offset-4">Experience</Link>, <Link href="/projects" className="underline underline-offset-4">projects</Link> and <Link href="/skills" className="underline underline-offset-4">skills</Link> cover the same ground in more depth.
          </p>
        </section>
        {/* A rendered image of the public PDF: inline PDF viewers are missing on most phones. */}
        <div className="border-t border-rule pt-10">
          <a href={profile.resumePath} className="group block" aria-label="Open the résumé PDF">
            <Image
              src="/resume/resume-preview.webp"
              alt="Page one of the résumé."
              width={1100}
              height={1424}
              sizes="(min-width: 1024px) 55vw, 100vw"
              className="h-auto w-full rounded-md border border-rule shadow-[0_30px_80px_-30px_rgb(0_0_0/0.7)] transition-transform duration-300 group-hover:-translate-y-1"
            />
          </a>
          <p className="mt-3 text-sm text-ink-3">Preview image. The PDF has selectable text.</p>
        </div>
      </div>
    </>
  );
}
