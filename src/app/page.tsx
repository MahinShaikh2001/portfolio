import { Hero } from "@/components/home/Hero";
import { Work } from "@/components/home/Work";
import { RequestTrace } from "@/components/home/RequestTrace";
import Link from "next/link";
import { ProjectScene } from "@/components/visuals/ProjectScene";
import { SkillShowcase } from "@/components/skills/SkillShowcase";
import { CareerSection, Closing } from "@/components/home/HomeSections";
import { JsonLd } from "@/components/site/JsonLd";
import { profilePageJsonLd } from "@/lib/seo";

const demos = [
  { name: "Find walls in a floor plan", description: "Watch the scan highlight walls, then change what it looks for.", href: "/projects/floorplan-cv#wall-scan", slug: "floorplan-cv" },
  { name: "Find a faster route", description: "Close a road and see how the best route changes.", href: "/lab/shortest-route", slug: "shortest-route-planning" },
  { name: "Home repair workflow", description: "Post a sample job, compare fictional quotes, and pick a visit time.", href: "/lab/repair-workflow", slug: "home-service-agents" },
];

export default function HomePage() {
  return (
    <>
      <JsonLd data={profilePageJsonLd("/")} />
      <Hero />
      <Work />
      <section id="demo" aria-labelledby="demo-title" className="demo-section">
        <div className="shell">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div><p className="section-eyebrow">Explore the techniques</p><h2 id="demo-title" className="h1">Sample demos</h2></div>
            <Link href="/lab" className="editorial-link">All interactive demos <span aria-hidden>↗</span></Link>
          </div>
          <p className="mt-2 text-ink-2">Interactive examples of the engineering techniques used in my projects, with sample data.</p>
          <ul className="mt-7 grid gap-4 md:grid-cols-3">
            {demos.map(({ name, description, href, slug }) => (
              <li key={name}>
                <Link href={href} className="demo-card surface-card">
                  <div className="demo-card-art">
                    <ProjectScene slug={slug} />
                    <span className="card-arrow" aria-hidden>↗</span>
                  </div>
                  <div className="demo-card-copy">
                    <h3 className="text-xl font-bold">{name}</h3>
                    <p className="mt-2 text-sm text-ink-2">{description}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <details className="surface-card mt-5 p-4">
            <summary className="cursor-pointer font-semibold">See how an assistant checks permissions</summary>
            <div className="mt-4 rounded-lg" data-theme="dark" data-ground="obsidian"><RequestTrace /></div>
          </details>
        </div>
      </section>
      <SkillShowcase showIndex />
      <CareerSection />
      <Closing />
    </>
  );
}
