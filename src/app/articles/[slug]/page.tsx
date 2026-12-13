import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { articles, getArticle } from "@/content/articles";
import { getProject } from "@/content/projects";
import { profile, SITE_URL } from "@/content/profile";
import { PageHeader } from "@/components/site/PageHeader";
import { JsonLd } from "@/components/site/JsonLd";
import { pageMeta, abs } from "@/lib/seo";

export function generateStaticParams() {
  return articles.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: PageProps<"/articles/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const a = getArticle(slug);
  if (!a) return {};
  const meta = pageMeta({ title: a.status === "draft" ? `${a.title} (draft)` : a.title, description: a.description, path: `/articles/${a.slug}` });
  // Drafts stay reachable but are kept out of search indexes.
  return a.status === "draft" ? { ...meta, robots: { index: false, follow: true } } : meta;
}

export default function ArticlePage({ params }: PageProps<"/articles/[slug]">) {
  // URL data is read inside Suspense so the shared navigation shell stays instant;
  // every slug is still fully prerendered at build time via generateStaticParams.
  return (
    <Suspense fallback={<div className="min-h-[80vh]" aria-busy="true" />}>
      <ArticlePageBody params={params} />
    </Suspense>
  );
}

async function ArticlePageBody({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = getArticle(slug);
  if (!a) notFound();
  const { default: Body } = await import(`@/content/articles/${slug}.mdx`);
  const date = new Date(a.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <article>
      {a.status === "published" && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "TechArticle",
            headline: a.title,
            description: a.description,
            datePublished: a.date,
            author: { "@type": "Person", "@id": `${SITE_URL}/#person`, name: profile.name },
            url: abs(`/articles/${a.slug}`),
            keywords: a.topics.join(", "),
          }}
        />
      )}
      <PageHeader
        title={a.title}
        lede={a.description}
        crumbs={[
          { name: "Writing", path: "/articles" },
          { name: a.title, path: `/articles/${a.slug}` },
        ]}
      >
        <p className="mt-8 text-sm text-ink-3">
          {a.status === "draft" ? <span className="text-warn">Draft — working notes · </span> : null}
          {profile.name} · <time dateTime={a.date}>{date}</time>
        </p>
      </PageHeader>
      <div className="shell">
        <div className="prose-lab border-t border-rule pt-12 text-[1.08rem] leading-[1.75]">
          <Body />
        </div>
        {a.related.length > 0 && (
          <aside className="mt-16 border-t border-rule pt-8">
            <h2 className="text-sm text-ink-3">Related case studies</h2>
            <ul className="mt-2 flex flex-wrap gap-x-5">
              {a.related.map((s) => {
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
          </aside>
        )}
      </div>
    </article>
  );
}
