import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { experiments, getExperiment, labModeLabel } from "@/content/lab";
import { getProject } from "@/content/projects";
import { PageHeader } from "@/components/site/PageHeader";
import { ExperimentHost } from "@/components/lab/ExperimentHost";
import { pageMeta } from "@/lib/seo";

export function generateStaticParams() {
  return experiments.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: PageProps<"/lab/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const e = getExperiment(slug);
  if (!e) return {};
  return pageMeta({ title: `${e.name} — interactive ${e.area} demo`, description: `${e.summary} ${e.explains}`, path: `/lab/${e.slug}` });
}

export default function ExperimentPage({ params }: PageProps<"/lab/[slug]">) {
  // URL data is read inside Suspense so the shared navigation shell stays instant;
  // every slug is still fully prerendered at build time via generateStaticParams.
  return (
    <Suspense fallback={<div className="min-h-[80vh]" aria-busy="true" />}>
      <ExperimentPageBody params={params} />
    </Suspense>
  );
}

async function ExperimentPageBody({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const e = getExperiment(slug);
  if (!e) notFound();
  const i = experiments.findIndex((x) => x.slug === slug);
  const prev = experiments[(i - 1 + experiments.length) % experiments.length];
  const next = experiments[(i + 1) % experiments.length];

  return (
    <>
      <PageHeader
        title={e.name}
        lede={e.summary}
        crumbs={[
          { name: "Demos", path: "/lab" },
          { name: e.name, path: `/lab/${e.slug}` },
        ]}
      >
        <div className="mt-8 flex flex-wrap gap-2">
          {e.modes.map((m) => (
            <span key={m} className="inline-flex items-center gap-2 rounded-full border border-rule-strong px-3.5 py-1.5 text-sm text-ink">
              {m === "computed" && <span className="h-1.5 w-1.5 rounded-full bg-signal" aria-hidden />}
              {labModeLabel[m]}
            </span>
          ))}
        </div>
        <p className="mt-4 text-sm text-ink-2">Standalone portfolio demonstration using independent browser code.</p>
      </PageHeader>
      <div className="shell">
        <section id="experiment" aria-labelledby="experiment-title" className="scroll-mt-20 border-t border-rule pt-10">
          <h2 id="experiment-title" className="sr-only">
            Interactive experiment
          </h2>
          <ExperimentHost slug={e.slug} />
        </section>
        <section className="mt-14 grid gap-10 border-t border-rule py-12 md:grid-cols-3">
          <div>
            <h2 className="text-sm text-ink-3">What it explains</h2>
            <p className="mt-2 text-ink-2">{e.explains}</p>
          </div>
          <div>
            <h2 className="text-sm text-ink-3">Limitations</h2>
            <p className="mt-2 text-ink-2">{e.limitations}</p>
          </div>
          <div>
            <h2 className="text-sm text-ink-3">Related work</h2>
            <ul className="mt-2 space-y-1">
              {e.projects.map((s) => {
                const p = getProject(s);
                return p ? (
                  <li key={s}>
                    <Link href={`/projects/${s}`} className="underline decoration-signal underline-offset-4">
                      {p.name}
                    </Link>
                  </li>
                ) : null;
              })}
            </ul>
          </div>
        </section>
        <nav aria-label="More experiments" className="flex justify-between gap-6 border-t border-rule py-10 text-sm">
          <Link href={`/lab/${prev.slug}`} className="text-ink-2 hover:text-ink">
            Previous: {prev.name}
          </Link>
          <Link href={`/lab/${next.slug}`} className="text-right text-ink-2 hover:text-ink">
            Next: {next.name}
          </Link>
        </nav>
      </div>
    </>
  );
}
