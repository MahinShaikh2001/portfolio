"use client";

import Link from "next/link";
import Image from "next/image";
import { useMemo, useState } from "react";
import { allProjects, projectDemoHref, projectDomains, projectTech } from "@/content/projects";
import { caseDetails } from "@/content/case-details";
import { pillars, type PillarId } from "@/content/profile";
import { ClusterPlot, CoveragePlot, FuelPlot, MatchPlot } from "@/components/visuals/MlPlots";
import { AnimatedPlot } from "@/components/visuals/AnimatedPlot";
import { projectGround } from "@/components/visuals/grounds";
import { cx } from "@/components/ui/controls";

const plots: Partial<Record<string, () => React.JSX.Element>> = { "engine-health": ClusterPlot, "fuel-anomaly": FuelPlot, "indoor-positioning": CoveragePlot, "driver-id": MatchPlot };

/** Filterable project index. Filters combine with AND; every project remains a crawlable link. */
export function ProjectExplorer() {
  const [pillar, setPillar] = useState<PillarId | "all">("all");
  const [domain, setDomain] = useState("all");
  const [tech, setTech] = useState("all");
  const [query, setQuery] = useState("");

  const list = useMemo(() => {
    const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return allProjects.filter(
        (p) =>
          (pillar === "all" || p.pillars.includes(pillar)) &&
          (domain === "all" || p.domains.includes(domain)) &&
          (tech === "all" || p.tech.includes(tech)) &&
          terms.every((term) => [p.name, p.tagline, p.company, ...p.tech, ...p.domains, ...(p.kind === "contribution" ? [p.summary] : p.skills)].join(" ").toLowerCase().includes(term)),
      );
    }, [pillar, domain, tech, query]);

  const select = "min-h-11 w-full rounded-full border border-rule-strong bg-bg px-3 text-ink";

  return (
    <div className="shell">
      <div className="grid gap-4 py-6">
        <label className="grid max-w-xl gap-1.5 text-sm text-ink-2">
          Search projects
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try Cassandra, DBSCAN or reporting" className={select} />
        </label>
        <div role="group" aria-label="Filter by AI specialisation" className="flex flex-wrap gap-2">
          {[{ id: "all" as const, name: "Everything" }, ...pillars].map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={pillar === p.id}
              onClick={() => setPillar(p.id)}
              className={cx("min-h-10 rounded-full border px-4 text-sm transition-colors", pillar === p.id ? "border-ink bg-ink text-bg" : "border-rule-strong text-ink-2 hover:text-ink")}
            >
              {p.name}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-[minmax(0,18rem)_minmax(0,18rem)_1fr]">
          <label className="flex flex-col gap-1.5 text-sm text-ink-2">
            Engineering domain
            <select className={select} value={domain} onChange={(e) => setDomain(e.target.value)}>
              <option value="all">All domains</option>
              {projectDomains.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm text-ink-2">
            Technology
            <select className={select} value={tech} onChange={(e) => setTech(e.target.value)}>
              <option value="all">All technologies</option>
              {projectTech.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
          <p className="col-span-2 pb-2 text-sm text-ink-3 sm:col-span-1 sm:justify-self-end" aria-live="polite">
            Showing {list.length} of {allProjects.length} projects.
          </p>
        </div>
      </div>

      <ul className="space-y-4 pb-20">
        {list.length === 0 && (
          <li className="py-16 text-ink-2">
            No projects match your search and filters.{" "}
            <button type="button" className="underline decoration-signal underline-offset-4" onClick={() => { setPillar("all"); setDomain("all"); setTech("all"); setQuery(""); }}>
              Clear filters
            </button>
          </li>
        )}
        {list.map((p) => {
          const Plot = plots[p.slug];
          return (
          <li key={p.slug} id={p.slug} className="scroll-mt-24">
            <article
              data-theme={p.kind !== "flagship" ? undefined : projectGround[p.slug] === "ice" ? "light" : "dark"}
              data-ground={p.kind === "flagship" ? (projectGround[p.slug] === "obsidian" ? "graphite" : projectGround[p.slug]) : undefined}
              className={cx("grid gap-8 rounded-2xl md:gap-14", p.kind === "flagship" ? "p-6 md:grid-cols-[1.25fr_0.75fr] md:p-12" : "border-t border-rule py-10", p.kind === "contribution" && !!Plot && "md:grid-cols-[15rem_1fr]")}
            >
              {p.kind === "contribution" && Plot && <div className="max-w-[22rem]"><AnimatedPlot label={p.name}><Plot /></AnimatedPlot></div>}
              <div>
                <p className="text-ink-3">
                  {p.company} · {p.kind === "flagship" ? "Flagship case study" : p.classification ?? "Applied ML contribution"}
                </p>
                <h2 className={cx("mt-2", p.kind === "flagship" ? "h2" : "h3")}>
                  <Link href={`/projects/${p.slug}`} className="hover:text-signal">{p.name}</Link>
                </h2>
                <p className="lede mt-3">{p.tagline}</p>
                {p.kind === "contribution" && <p className="mt-4 max-w-[62ch] text-ink-2">{p.summary}</p>}
                {p.kind === "contribution" && p.technicalNotes && (
                  <ul className="mt-3 max-w-[68ch] list-disc space-y-1 pl-5 text-sm text-ink-2">
                    {p.technicalNotes.map((note) => <li key={note}>{note}</li>)}
                  </ul>
                )}
                <p className="mt-4 text-sm text-ink-2">{p.tech.join(", ")}</p>
                <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
                  <Link href={`/projects/${p.slug}`} className="btn btn-solid">
                    {p.kind === "flagship" ? "Read the case study" : "Project details"}<span className="sr-only">: {p.name}</span>
                  </Link>
                  {p.kind === "flagship" && (
                      <a href={`/projects/${p.slug}#preview`} className="link">
                        Interactive preview<span className="sr-only">: {p.name}</span>
                      </a>
                  )}
                  {p.labLinks.map((l) => (
                    <a key={projectDemoHref(l)} href={projectDemoHref(l)} className="link">
                      {l.label}
                    </a>
                  ))}
                </div>
              </div>
              {p.kind === "flagship" && (
                <div className="min-w-0 self-center">
                  {caseDetails[p.slug] && (
                    <a className="case-illustration mb-4 block" href={`/projects/${p.slug}#example`} aria-label={`View worked example: ${p.name}`}>
                      <Image
                        src={caseDetails[p.slug]!.illustration}
                        alt=""
                        width={1200}
                        height={800}
                        sizes="(min-width: 768px) 36vw, 100vw"
                        className="h-auto w-full"
                      />
                    </a>
                  )}
                  <dl>
                    {p.metrics.map((m) => (
                      <div key={m.label} className="flex flex-col-reverse border-t border-rule-strong py-4">
                        <dt className="text-ink-2">{m.label}</dt>
                        <dd className="text-[clamp(2.4rem,4.6vw,4.6rem)] font-semibold leading-none tracking-tighter [font-stretch:110%]">{m.value.replace("≈", "≈\u2009")}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </article>
          </li>
          );
        })}
      </ul>
    </div>
  );
}
