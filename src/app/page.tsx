import { Hero } from "@/components/home/Hero";
import { Work } from "@/components/home/Work";
import { RequestTrace } from "@/components/home/RequestTrace";
import Link from "next/link";
import { SkillWall } from "@/components/home/SkillWall";
import { SkillShowcase } from "@/components/skills/SkillShowcase";
import { CareerSection, Closing, LabSection, MoreMl, Pillars } from "@/components/home/HomeSections";
import { JsonLd } from "@/components/site/JsonLd";
import { profilePageJsonLd } from "@/lib/seo";

export default function HomePage() {
  return (
    <>
      <JsonLd data={profilePageJsonLd("/")} />
      <Hero />
      <Work />
      <section id="demo" aria-labelledby="demo-title" className="demo-section" data-theme="dark" data-ground="obsidian">
        <div className="shell demo-grid">
          <div>
            <h2 id="demo-title" className="h1">Inside an agent request</h2>
            <p className="lede mt-5">Pick a sample invoice request and follow it through intent, schema validation, permissions and execution.</p>
            <Link href="/lab" className="link mt-7 inline-block">Explore the AI lab <span aria-hidden>↗</span></Link>
          </div>
          <RequestTrace />
        </div>
      </section>
      <SkillShowcase />
      <SkillWall />
      <MoreMl />
      <Pillars />
      <CareerSection />
      <LabSection />
      <Closing />
    </>
  );
}
