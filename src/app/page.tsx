import { Hero } from "@/components/home/Hero";
import { Work } from "@/components/home/Work";
import { RequestTrace } from "@/components/home/RequestTrace";
import Link from "next/link";
import { SkillShowcase } from "@/components/skills/SkillShowcase";
import { CareerSection, Closing } from "@/components/home/HomeSections";
import { JsonLd } from "@/components/site/JsonLd";
import { profilePageJsonLd } from "@/lib/seo";

const demos = [
  { name: "Find walls in a floor plan", description: "Watch the scan highlight walls, then change what it looks for.", href: "/projects/floorplan-cv#wall-scan" },
  { name: "Find a faster route", description: "Close a road and see how the best route changes.", href: "/lab/shortest-route" },
  { name: "Book a home repair", description: "Post a sample job, compare quotes, and pick a visit time.", href: "/lab/repair-workflow" },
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
            <h2 id="demo-title" className="h1">Try it yourself</h2>
            <Link href="/lab" className="link">All interactive demos <span aria-hidden>↗</span></Link>
          </div>
          <ul className="mt-6 grid gap-3 md:grid-cols-3">
            {demos.map(({ name, description, href }) => (
              <li key={name}>
                <Link href={href} className="group block h-full rounded-xl border border-rule bg-bg-2 p-5 transition-colors hover:border-signal md:p-6">
                  <h3 className="text-xl font-bold group-hover:text-signal">{name} <span aria-hidden>↗</span></h3>
                  <p className="mt-2 text-sm text-ink-2">{description}</p>
                </Link>
              </li>
            ))}
          </ul>
          <details className="mt-5 rounded-xl border border-rule bg-bg-2 p-4">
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
