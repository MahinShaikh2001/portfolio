"use client";

import Link from "next/link";
import { useState } from "react";
import { skillCategories, skills } from "@/content/skills";
import { allProjects } from "@/content/projects";

const groups = skillCategories.map((category) => ({
  category,
  skills: skills.filter((skill) => skill.category === category).sort((a, b) => b.projects.length - a.projects.length),
}));

export function SkillWall() {
  const [selected, setSelected] = useState("");
  const project = allProjects.find((item) => item.slug === selected);
  const count = project ? skills.filter((skill) => skill.projects.includes(project.slug)).length : skills.length;

  return (
    <section id="skill-stack" aria-labelledby="skills-title" data-theme="dark" data-ground="midnight" className="skill-stack">
      <div className="shell skill-stack-layout">
        <div className="skill-stack-intro">
          <h2 id="skills-title" className="h1">{Math.floor(skills.length / 10) * 10}+ technical skills</h2>
          <p className="lede mt-4">Pick a project to see the tools and techniques that went into it.</p>
          <label className="skill-stack-filter">
            Project
            <select value={selected} onChange={(event) => setSelected(event.target.value)}>
              <option value="">All projects</option>
              {allProjects.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
            </select>
          </label>
          <p className="skill-stack-result" aria-live="polite">
            <span key={count}>{count}</span> {project ? `skills linked to ${project.name}` : "skills across six areas"}
          </p>
          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2">
            {project && (
              <Link href={`/projects/${project.slug}`} className="link">
                Open project <span aria-hidden>↗</span>
              </Link>
            )}
            <Link href="/skills" className="link">Browse the complete skill index <span aria-hidden>↗</span></Link>
          </div>
        </div>

        <dl className="skill-stack-groups">
          {groups.map(({ category, skills: group }) => {
            const matching = project ? group.filter((skill) => skill.projects.includes(project.slug)) : group;
            const preview = project ? matching : matching.slice(0, 4);
            return (
              <div key={category} className="skill-stack-group">
                <dt className="skill-stack-group-heading">
                  <span>{category}</span>
                  <span aria-label={`${matching.length} skills`}>{String(matching.length).padStart(2, "0")}</span>
                </dt>
                <dd>
                  <span aria-hidden="true" className="skill-stack-meter">
                    <span style={{ transform: `scaleX(${matching.length / group.length})` }} />
                  </span>
                  {preview.length > 0 && (
                    <ul className="skill-stack-tags">
                      {preview.map((skill) => (
                        <li key={skill.name}><Link href={`/skills?q=${encodeURIComponent(skill.name)}`}>{skill.name}</Link></li>
                      ))}
                    </ul>
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
      </div>
    </section>
  );
}
