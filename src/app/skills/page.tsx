import type { Metadata } from "next";
import { PageHeader } from "@/components/site/PageHeader";
import { SkillExplorer } from "@/components/skills/SkillExplorer";
import { SkillShowcase } from "@/components/skills/SkillShowcase";
import { pageMeta } from "@/lib/seo";
import { layoutSkillGraph } from "@/lib/skill-graph";
import { skills } from "@/content/skills";

export const metadata: Metadata = pageMeta({
  title: "Applied AI Engineering Skills — GenAI, Machine Learning, Deep Learning and Python",
  description:
    `Explore ${skills.length} skills in LLM orchestration, retrieval-augmented generation, computer vision and Python/FastAPI. Find the case studies that show how they were used.`,
  path: "/skills",
});

export default function SkillsPage() {
  return (
    <>
      <PageHeader
        title="Skills and project evidence"
        lede={`Browse ${Math.floor(skills.length / 10) * 10}+ technical skills by topic or project. Each entry shows the related case studies or its résumé source.`}
        crumbs={[{ name: "Skills", path: "/skills" }]}
      />
      <SkillExplorer graph={layoutSkillGraph()} />
      <SkillShowcase />
    </>
  );
}
