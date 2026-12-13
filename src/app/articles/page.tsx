import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/site/PageHeader";
import { articles } from "@/content/articles";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Engineering writing — agent reliability, RAG, context management",
  description: "Technical writing on AI agent reliability, hybrid retrieval, context management, asynchronous LLM pipelines and computer vision evaluation.",
  path: "/articles",
});

const fmt = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default function ArticlesPage() {
  const sorted = [...articles].sort((a, b) => (a.status === b.status ? b.date.localeCompare(a.date) : a.status === "published" ? -1 : 1));
  return (
    <>
      <PageHeader
        title="Engineering writing"
        lede="Notes on making AI systems behave. Published pieces are finished; drafts are working notes and are marked as such."
        crumbs={[{ name: "Writing", path: "/articles" }]}
      />
      <div className="shell">
        <ul className="border-t border-rule">
          {sorted.map((a) => (
            <li key={a.slug} className="border-b border-rule">
              <Link href={`/articles/${a.slug}`} className="group grid gap-3 py-9 md:grid-cols-[12rem_1fr] md:gap-10">
                <span className="text-sm text-ink-3">
                  {a.status === "draft" ? <span className="text-warn">Draft · </span> : null}
                  <time dateTime={a.date}>{fmt(a.date)}</time>
                </span>
                <span>
                  <span className="h2 block group-hover:text-signal">{a.title}</span>
                  <span className="mt-3 block max-w-[60ch] text-ink-2">{a.description}</span>
                  <span className="mt-3 block text-sm text-ink-3">{a.topics.join(", ")}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
