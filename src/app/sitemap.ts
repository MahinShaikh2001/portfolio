import type { MetadataRoute } from "next";
import { SITE_URL } from "@/content/profile";
import { allProjects } from "@/content/projects";
import { experiments } from "@/content/lab";
import { articles } from "@/content/articles";
import { allPages } from "@/components/site/nav";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date("2026-12-09");
  return [
    ...allPages.map((p) => ({ url: `${SITE_URL}${p.href === "/" ? "" : p.href}`, lastModified: now, priority: p.href === "/" ? 1 : 0.7 })),
    ...allProjects.map((p) => ({ url: `${SITE_URL}/projects/${p.slug}`, lastModified: now, priority: p.kind === "flagship" ? 0.9 : 0.7 })),
    ...experiments.map((e) => ({ url: `${SITE_URL}/lab/${e.slug}`, lastModified: now, priority: 0.5 })),
    ...articles.filter((a) => a.status === "published").map((a) => ({ url: `${SITE_URL}/articles/${a.slug}`, lastModified: new Date(a.date), priority: 0.6 })),
  ];
}
