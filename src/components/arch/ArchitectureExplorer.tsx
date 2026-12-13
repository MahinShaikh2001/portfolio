"use client";

import Link from "next/link";
import { useState } from "react";
import { flagships } from "@/content/projects";
import { ArchitectureDiagram } from "./ArchitectureDiagram";
import { cx } from "@/components/ui/controls";

export function ArchitectureExplorer() {
  const [slug, setSlug] = useState(flagships[0].slug);
  const p = flagships.find((f) => f.slug === slug)!;
  return (
    <div className="shell">
      <div role="tablist" aria-label="Choose a system" className="flex flex-wrap gap-2 border-y border-rule py-5">
        {flagships.map((f) => (
          <button
            key={f.slug}
            role="tab"
            type="button"
            id={`tab-${f.slug}`}
            aria-selected={slug === f.slug}
            aria-controls="arch-panel"
            onClick={() => setSlug(f.slug)}
            className={cx("min-h-10 rounded-full border px-4 text-sm transition-colors", slug === f.slug ? "border-ink bg-ink text-bg" : "border-rule-strong text-ink-2 hover:text-ink")}
          >
            {f.name}
          </button>
        ))}
      </div>
      <div id="arch-panel" role="tabpanel" aria-labelledby={`tab-${slug}`} className="pt-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="h2">{p.name}</h2>
            <p className="mt-2 max-w-[60ch] text-ink-2">{p.tagline}</p>
          </div>
          <Link href={`/projects/${p.slug}`} className="underline decoration-signal underline-offset-4">
            Full case study
          </Link>
        </div>
        <ArchitectureDiagram key={p.slug} nodes={p.architecture.nodes} edges={p.architecture.edges} caption={p.architecture.caption} />
        <div className="mt-12 grid gap-10 border-t border-rule pt-10 lg:grid-cols-2">
          <section>
            <h3 className="h3">Reliability mechanisms</h3>
            <ul className="mt-4 space-y-2">
              {p.reliability.map((r) => (
                <li key={r} className="border-l-2 border-signal pl-3 text-ink-2">
                  {r}
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h3 className="h3">Trade-offs</h3>
            <dl className="mt-4 space-y-5">
              {p.decisions.map((d) => (
                <div key={d.decision}>
                  <dt className="text-ink">{d.decision}</dt>
                  <dd className="mt-1 text-ink-2">{d.tradeoff}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
