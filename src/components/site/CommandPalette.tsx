"use client";

import { useMemo, useState, useId } from "react";
import { useRouter } from "next/navigation";
import { allPages } from "./nav";
import { allProjects } from "@/content/projects";
import { skills } from "@/content/skills";
import { experiments } from "@/content/lab";
import { articles } from "@/content/articles";
import { profile } from "@/content/profile";
import { closeOverlay, openOverlay } from "@/lib/overlays";
import { setMotion, setTheme } from "@/lib/prefs";
import { cx } from "@/components/ui/controls";

type Item = { id: string; group: string; label: string; hint?: string; keywords: string; run: () => void };

export function scoreMatch(q: string, text: string): number {
  if (!q) return 1;
  const t = text.toLowerCase();
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  let score = 0;
  for (const w of words) {
    const i = t.indexOf(w);
    if (i < 0) return 0;
    score += i === 0 ? 3 : t[i - 1] === " " ? 2 : 1;
  }
  return score;
}

export function CommandPalette() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const listId = useId();

  const items = useMemo<Item[]>(() => {
    const go = (href: string) => () => {
      closeOverlay();
      router.push(href);
    };
    const projectSkills = new Map<string, string[]>();
    skills.forEach((s) => s.projects.forEach((p) => projectSkills.set(p, [...(projectSkills.get(p) ?? []), s.name])));
    return [
      { id: "ask", group: "Actions", label: "Ask Mahin AI a question", keywords: "chat assistant question", run: () => openOverlay("ask") },
      { id: "term", group: "Actions", label: "Open developer terminal", keywords: "terminal shell cli console", run: () => openOverlay("terminal") },
      { id: "dark", group: "Actions", label: "Switch to dark theme", keywords: "theme dark night", run: () => { setTheme("dark"); closeOverlay(); } },
      { id: "light", group: "Actions", label: "Switch to light theme", keywords: "theme light day", run: () => { setTheme("light"); closeOverlay(); } },
      { id: "mfull", group: "Actions", label: "Full motion", keywords: "motion animation on", run: () => { setMotion("full"); closeOverlay(); } },
      { id: "mred", group: "Actions", label: "Reduce motion", keywords: "motion animation off reduced accessibility", run: () => { setMotion("reduced"); closeOverlay(); } },
      { id: "cv", group: "Actions", label: "Download résumé (PDF)", keywords: "resume cv download pdf", run: () => { closeOverlay(); window.location.href = profile.resumePath; } },
      { id: "mail", group: "Actions", label: "Email Mahin", hint: profile.email, keywords: "email contact mail hire", run: () => { closeOverlay(); window.location.href = `mailto:${profile.email}`; } },
      ...allPages.map((p) => ({ id: `page-${p.href}`, group: "Pages", label: p.label, keywords: p.href, run: go(p.href) })),
      ...allProjects.map((p) => ({
        id: `proj-${p.slug}`,
        group: "Projects",
        label: p.name,
        hint: p.tagline,
        keywords: `${p.tech.join(" ")} ${p.domains.join(" ")}`,
        run: go(`/projects/${p.slug}`),
      })),
      ...experiments.map((e) => ({ id: `lab-${e.slug}`, group: "Sample demos", label: e.name, hint: e.area, keywords: `demo lab ${e.summary}`, run: go(`/lab/${e.slug}`) })),
      ...articles.map((a) => ({ id: `art-${a.slug}`, group: "Writing", label: a.title, hint: a.status === "draft" ? "Draft" : undefined, keywords: a.topics.join(" "), run: go(`/articles/${a.slug}`) })),
      ...skills.map((s) => ({
        id: `skill-${s.name}`,
        group: "Skills",
        label: s.name,
        hint: s.category,
        keywords: s.projects.join(" "),
        run: go(`/skills?q=${encodeURIComponent(s.name)}`),
      })),
    ];
  }, [router]);

  const results = useMemo(() => {
    const scored = items
      .map((it) => ({ it, s: Math.max(scoreMatch(q, it.label) * 2, scoreMatch(q, `${it.label} ${it.hint ?? ""} ${it.keywords} ${it.group}`)) }))
      .filter((x) => x.s > 0);
    if (q) scored.sort((a, b) => b.s - a.s);
    return scored.slice(0, q ? 30 : 18).map((x) => x.it);
  }, [items, q]);

  const safeActive = Math.min(active, Math.max(0, results.length - 1));

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      results[safeActive]?.run();
    }
  }

  let lastGroup = "";
  return (
    <div className="flex max-h-[76vh] flex-col">
      <div className="flex items-center gap-3 border-b border-rule px-5 transition-colors focus-within:border-b-signal">
        <span className="live-dot" aria-hidden />
        <input
          data-autofocus
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          placeholder="Search projects, skills, experiments, pages…"
          className="h-16 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-ink-3 focus-visible:outline-none"
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={results[safeActive] ? `${listId}-${results[safeActive].id}` : undefined}
          aria-label="Search the site"
        />
        <button type="button" onClick={closeOverlay} className="min-h-11 shrink-0 rounded-full border border-rule px-3 text-sm text-ink-2 hover:text-ink">
          Close
        </button>
      </div>
      <ul id={listId} role="listbox" aria-label="Results" className="flex-1 overflow-y-auto p-2">
        {results.length === 0 && <li className="px-3 py-6 text-ink-2">Nothing matches “{q}”. Try a technology like “FastAPI” or a topic like “RAG”.</li>}
        {results.map((r, i) => {
          const header = r.group !== lastGroup ? r.group : null;
          lastGroup = r.group;
          return (
            <li key={r.id} role="presentation">
              {header && <div className="px-3 pb-1 pt-3 text-xs text-ink-3">{header}</div>}
              <div
                id={`${listId}-${r.id}`}
                role="option"
                aria-selected={i === safeActive}
                onMouseMove={() => setActive(i)}
                onClick={() => r.run()}
                className={cx(
                    "flex cursor-pointer flex-col gap-1 rounded-md px-3 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4",
                  i === safeActive ? "bg-bg-3 text-ink" : "text-ink-2",
                )}
              >
                <span className="min-w-0 break-words sm:shrink-0">{r.label}</span>
                {r.hint && <span className="min-w-0 break-words text-sm text-ink-3 sm:truncate">{r.hint}</span>}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="flex gap-4 border-t border-rule px-5 py-2.5 text-xs text-ink-3">
        <span>↑↓ to move</span>
        <span>Enter to open</span>
      </div>
    </div>
  );
}
