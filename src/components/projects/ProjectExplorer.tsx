"use client";

import Link from "next/link";
import Image from "next/image";
import { ProjectScene, sceneNames } from "@/components/visuals/ProjectScene";
import { useMemo, useState } from "react";
import { allProjects, projectDomains, projectOutcomes, projectTech } from "@/content/projects";
import { projectCover, showcase } from "@/content/showcase";
import { pillars, type PillarId } from "@/content/profile";
import { cx } from "@/components/ui/controls";

const archiveFlows: Record<string, readonly string[]> = {
  "documentation-indexing": ["Fetch pages", "Extract text", "Embed corpus"],
  "device-inventory-export": ["Read telemetry", "Deduplicate", "Export CSV"],
  "report-insight-publishing": ["Run report", "Format insights", "Publish HTML"],
  "protocol-document-matching": ["Extract PDF", "Rank chunks", "Rank documents"],
  "fleet-billing-exports": ["Read inventory", "Join records", "Export rows"],
  "repository-migration": ["Map namespaces", "Mirror repos", "Review results"],
  "issue-worklog-reporting": ["Fetch issues", "Group worklogs", "Export reports"],
  "developer-activity-exports": ["Fetch summaries", "Group dates", "Export CSV"],
  "repository-structure-inventory": ["Walk tree", "Sort paths", "Export snapshot"],
};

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
          terms.every((term) => [p.name, p.tagline, p.company, ...p.tech, ...p.domains, ...(showcase[p.slug]?.keywords ?? []), ...(showcase[p.slug]?.features ?? []), ...(p.kind === "contribution" ? [p.summary] : p.skills)].join(" ").toLowerCase().includes(term)),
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

      <ul className="project-gallery pb-16">
        {list.length === 0 && (
          <li className="col-span-full py-16 text-ink-2">
            No projects match your search and filters.{" "}
            <button type="button" className="underline decoration-signal underline-offset-4" onClick={() => { setPillar("all"); setDomain("all"); setTech("all"); setQuery(""); }}>
              Clear filters
            </button>
          </li>
        )}
        {list.map((p) => (
          <li key={p.slug} id={p.slug} className="scroll-mt-24">
            <article className="project-gallery-card">
              <Link className={cx("project-gallery-image", sceneNames[p.slug] && "project-gallery-scene")} href={`/projects/${p.slug}`}>
                <span className="sr-only">View {p.name} case study</span>
                {sceneNames[p.slug]
                  ? <ProjectScene slug={p.slug} />
                  : <Image src={projectCover(p.slug)} alt="" fill sizes="(min-width: 1200px) 32vw, (min-width: 670px) 47vw, 92vw" />}
                <span className="card-arrow" aria-hidden>↗</span>
              </Link>
              {archiveFlows[p.slug] && <div className="project-catalog-flow" aria-label="Project workflow">
                {archiveFlows[p.slug].map(step => <span key={step}>{step}</span>)}
              </div>}
              <div className="project-gallery-copy">
                <p className="text-sm text-ink-3">
                  {p.company} · {p.kind === "flagship" ? "Flagship case study" : p.classification ?? "Applied ML contribution"}
                </p>
                <h2 className="project-gallery-title">
                  <Link href={`/projects/${p.slug}`} className="hover:text-signal">{p.name}</Link>
                </h2>
                <p className="text-ink-2">{projectOutcomes[p.slug] ?? p.tagline}</p>
                <ul className="project-keywords">{(showcase[p.slug]?.keywords ?? p.tech).slice(0, 4).map((technology) => <li key={technology}>{technology}</li>)}</ul>
                <div className="project-gallery-actions">
                  <Link href={`/projects/${p.slug}`} className="btn btn-solid">
                    {p.kind === "flagship" ? "Read the case study" : "Project details"}<span className="sr-only">: {p.name}</span>
                  </Link>
                  <a href={`/projects/${p.slug}#preview`} className="project-demo-link">View sample demonstration <span aria-hidden>↗</span><span className="sr-only">: {p.name}</span></a>
                </div>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}
