import Link from "next/link";
import type { ReactNode } from "react";
import { JsonLd } from "./JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo";

export function PageHeader({
  title,
  lede,
  crumbs,
  children,
  ground,
}: {
  title: ReactNode;
  lede?: ReactNode;
  crumbs: { name: string; path: string }[];
  children?: ReactNode;
  ground?: "midnight" | "blueprint" | "obsidian" | "ice" | "cyan";
}) {
  return (
    <header data-theme={ground ? (ground === "ice" || ground === "cyan" ? "light" : "dark") : undefined} data-ground={ground} className={`border-b border-rule pb-10 pt-24 md:pb-14 md:pt-28 ${ground ? "" : "bg-bg-2"}`}>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <div className="shell">
        <nav aria-label="Breadcrumb" className="mb-6 text-[0.95rem] text-ink-3">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="hover:text-ink">
                Home
              </Link>
            </li>
            {crumbs.map((c, i) => (
              <li key={c.path} className="flex items-center gap-2">
                <span aria-hidden>/</span>
                {i === crumbs.length - 1 ? (
                  <span aria-current="page" className="text-ink-2">
                    {c.name}
                  </span>
                ) : (
                  <Link href={c.path} className="hover:text-ink">
                    {c.name}
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <div className={lede ? "page-heading grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-end lg:gap-20" : "page-heading"}>
          <h1 className="display max-w-[16ch] !text-[length:var(--step-4)]">{title}</h1>
          {lede && <div className="lede">{lede}</div>}
        </div>
        {children}
      </div>
    </header>
  );
}
