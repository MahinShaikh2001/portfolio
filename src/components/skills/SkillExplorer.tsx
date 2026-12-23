"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { SKILL_GRAPH_H as H, SKILL_GRAPH_W as W, type SkillGraph } from "@/lib/skill-graph";
import { skills, skillCategories, portfolioStack, type Skill } from "@/content/skills";
import { allProjects, getProject } from "@/content/projects";

const noSubscribe = () => () => {};
const readUrlQuery = () => new URLSearchParams(window.location.search).get("q") ?? "";
const normalise = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const indexed = skills.map((skill) => ({
  skill,
  search: normalise([
    skill.name,
    skill.category,
    ...(skill.terms ?? []),
    ...skill.projects.map((slug) => getProject(slug)?.name ?? slug),
  ].join(" ")),
}));

export function SkillExplorer({ graph }: { graph: SkillGraph }) {
  const urlQuery = useSyncExternalStore(noSubscribe, readUrlQuery, () => "");
  const [queryState, setQuery] = useState<string>();
  const [category, setCategory] = useState("");
  const [project, setProject] = useState("");
  const [graphOpen, setGraphOpen] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const query = queryState ?? urlQuery;
  const words = normalise(query).split(" ").filter(Boolean);
  const hasFilter = words.length > 0 || category !== "" || project !== "";
  const showHog = words.includes("hog") || words.includes("oriented");
  const filtered = indexed.filter(({ skill, search }) =>
    (!category || skill.category === category)
    && (!project || skill.projects.includes(project))
    && words.every((word) => search.includes(word)),
  ).map(({ skill }) => skill);
  const matches = new Set(filtered.map((skill) => `s:${skill.name}`));
  const links = useMemo(() => graph.links.map((link) => ({ from: graph.nodes[link.s], to: graph.nodes[link.t] })), [graph]);
  const related = new Set<string>();

  if (hovered) {
    related.add(hovered);
    for (const { from, to } of links) {
      if (from.id === hovered) related.add(to.id);
      if (to.id === hovered) related.add(from.id);
    }
  }

  return (
    <div className="shell skill-index">
      <div className="skill-index-filters">
        <label>
          Search skills or projects
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="e.g. tool calling, RAG, YOLOv8" />
        </label>
        <label>
          Category
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">All categories</option>
            {skillCategories.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label>
          Project
          <select value={project} onChange={(event) => setProject(event.target.value)}>
            <option value="">All projects</option>
            {allProjects.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
          </select>
        </label>
      </div>

      <div className="skill-index-count">
        <p aria-live="polite"><strong>{filtered.length}</strong> of {skills.length} skills</p>
        {hasFilter && <button type="button" className="link py-2" onClick={() => { setQuery(""); setCategory(""); setProject(""); }}>Clear filters</button>}
      </div>
      {showHog && (
        <p className="border-b border-rule py-4 text-sm text-ink-2">
          Related experiment: <Link className="link" href="/lab/hog-features">Histogram of Oriented Gradients (HOG)</Link>
        </p>
      )}

      <details className="skill-index-graph hidden md:block" onToggle={(event) => setGraphOpen(event.currentTarget.open)}>
        <summary>See the skill-to-project graph</summary>
        {graphOpen && (
          <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Graph of skills and projects, with the same evidence available in the list below." onMouseLeave={() => setHovered(null)}>
            {links.map(({ from, to }) => {
              const active = hovered ? related.has(from.id) && related.has(to.id) : hasFilter && matches.has(from.id) && (!project || to.id === `p:${project}`);
              return <line key={`${from.id}-${to.id}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={active ? "var(--signal)" : "var(--rule)"} strokeWidth={active ? 1.6 : 1} className="transition-[stroke] duration-200" />;
            })}
            {graph.nodes.map((node) => {
              const visible = hovered ? related.has(node.id) : node.type === "project" ? !project || node.id === `p:${project}` : matches.has(node.id);
              return (
                <g key={node.id} transform={`translate(${node.x},${node.y})`} opacity={visible ? 1 : 0.2} className="transition-opacity duration-200" onMouseEnter={() => setHovered(node.id)}>
                  <circle r={node.type === "project" ? 7 : 3.5} fill={node.type === "project" ? "var(--signal)" : "var(--ink-2)"} />
                  <text x={node.type === "project" ? 0 : 7} y={node.type === "project" ? -13 : 4} textAnchor={node.type === "project" ? "middle" : "start"} className="fill-[var(--ink)] text-[11px]">
                    {node.label}
                  </text>
                </g>
              );
            })}
          </svg>
        )}
      </details>

      {filtered.length === 0 && <p className="border-b border-rule py-10 text-ink-2">No matching skills. Try a broader term or clear a filter.</p>}
      {skillCategories.map((item, index) => {
        const matching = filtered.filter((skill) => skill.category === item);
        if (matching.length === 0) return null;
        return (
          <section key={item} aria-labelledby={`skill-category-${index}`} className="skill-index-category">
            <h2 id={`skill-category-${index}`} className="h3">{item}</h2>
            <ul>
              {matching.map((skill) => <SkillRow key={skill.name} skill={skill} />)}
            </ul>
          </section>
        );
      })}

      <div className="grid gap-6 py-12 md:grid-cols-2">
        <section aria-labelledby="built-with">
          <h2 id="built-with" className="h3">Portfolio stack</h2>
          <p className="mt-4 text-sm text-ink-2">{portfolioStack.join(" · ")}</p>
        </section>
        <section aria-labelledby="skill-hog">
          <h2 id="skill-hog" className="h3">Computer vision demonstration</h2>
          <p className="mt-3 text-ink-2">Inspect HOG feature extraction with synthetic edges and an interactive orientation histogram.</p>
          <Link href="/lab/hog-features" className="link mt-3 inline-block">Open the HOG experiment <span aria-hidden>↗</span></Link>
        </section>
      </div>
    </div>
  );
}

function SkillRow({ skill }: { skill: Skill }) {
  return (
    <li className="skill-index-row">
      <span className="font-semibold">{skill.name}</span>
      <span className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-2">
        {skill.projects.length ? skill.projects.map((slug) => {
          const project = getProject(slug);
          if (!project) return null;
          return <Link key={slug} href={`/projects/${slug}`} className="link">{project.name}</Link>;
        }) : <span>Listed on the résumé</span>}
      </span>
    </li>
  );
}
