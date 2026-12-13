import type { Metadata } from "next";
import { PageHeader } from "@/components/site/PageHeader";
import { ProjectExplorer } from "@/components/projects/ProjectExplorer";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Projects — agentic AI, RAG, document intelligence, computer vision",
  description:
    "AI engineering case studies and browser demos covering document intelligence, fleet analytics, computer vision, GPS clustering, developer tooling and reporting.",
  path: "/projects",
});

export default function ProjectsPage() {
  return (
    <>
      <PageHeader
        title="Projects"
        lede="AI case studies, machine-learning contributions, and engineering tools from Impero and Uffizio."
        crumbs={[{ name: "Projects", path: "/projects" }]}
      />
      <ProjectExplorer />
    </>
  );
}
