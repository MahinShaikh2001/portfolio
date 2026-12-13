import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHeader } from "@/components/site/PageHeader";
import { experiments, labModeLabel } from "@/content/lab";
import { getProject } from "@/content/projects";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Interactive AI & ML lab — agents, RAG, KMeans, computer vision",
  description:
    "Interactive AI and machine learning demos: agentic tool execution, RAG, LLM fallback, OCR, HOG feature extraction, YOLO evaluation, and KMeans clustering.",
  path: "/lab",
});

export default function LabPage() {
  const areas = Array.from(new Set(experiments.map((e) => e.area)));
  return (
    <>
      <PageHeader
        title="The lab"
        lede="Working experiments that recreate the engineering patterns behind my projects, using synthetic data only. Each one states whether it is real computation in your browser, an educational simulation or a precomputed example."
        crumbs={[{ name: "Lab", path: "/lab" }]}
      >
        <dl className="mt-10 grid max-w-3xl gap-4 border-t border-rule pt-6 text-sm sm:grid-cols-3">
          {Object.entries(labModeLabel).map(([k, v]) => (
            <div key={k}>
              <dt className="font-semibold capitalize">{k}</dt>
              <dd className="text-ink-3">{v}</dd>
            </div>
          ))}
        </dl>
      </PageHeader>
      <div className="shell">
        <div className="grid gap-4 pb-10 md:grid-cols-2">
          <Link href="/lab/repair-workflow#experiment" className="lab-feature group">
            <Image src="/images/repair-dispatch-illustration.webp" alt="" width={1200} height={800} loading="eager" sizes="(min-width: 768px) 45vw, 92vw" />
            <span><strong>Post and dispatch a repair</strong><span aria-hidden>↗</span></span>
          </Link>
          <Link href="/lab/shortest-route#experiment" className="lab-feature group">
            <Image src="/images/route-lab-illustration.webp" alt="" width={1200} height={800} loading="eager" sizes="(min-width: 768px) 45vw, 92vw" />
            <span><strong>Recalculate a route</strong><span aria-hidden>↗</span></span>
          </Link>
        </div>
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-4">
          <h2 className="h2">All experiments</h2>
          <Link className="link" href="/lab/floorplan-vision#experiment">Run the floor-plan wall scan <span aria-hidden>↗</span></Link>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {experiments.map((e) => (
            <li key={e.slug} className="rounded-xl border border-rule bg-bg-2">
              <a href={`/lab/${e.slug}`} className="group flex h-full flex-col gap-3 rounded-xl p-5 transition-colors hover:bg-bg-3">
                <span>
                  <span className="h3 block group-hover:text-signal">{e.name}</span>
                  <span className="text-sm text-ink-3">{e.area}</span>
                </span>
                <span className="text-ink-2">{e.summary}</span>
                <span className="mt-auto flex flex-wrap items-center gap-1.5 pt-2">
                  {e.modes.map((m) => (
                    <span key={m} className="rounded-full border border-rule px-2.5 py-0.5 text-xs capitalize text-ink-2">
                      {m}
                    </span>
                  ))}
                  <span className="ml-auto text-sm text-ink group-hover:text-signal" aria-hidden>Open demo ↗</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm text-ink-3">
          Areas covered: {areas.join(", ")}. Related case studies:{" "}
          {Array.from(new Set(experiments.flatMap((e) => e.projects)))
            .map((s) => getProject(s))
            .filter((p) => p?.kind === "flagship")
            .map((p, i, arr) => (
              <span key={p!.slug}>
                <Link href={`/projects/${p!.slug}`} className="underline underline-offset-4">
                  {p!.name}
                </Link>
                {i < arr.length - 1 ? ", " : "."}
              </span>
            ))}
        </p>
      </div>
    </>
  );
}
