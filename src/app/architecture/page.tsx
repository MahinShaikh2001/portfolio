import type { Metadata } from "next";
import { PageHeader } from "@/components/site/PageHeader";
import { ArchitectureExplorer } from "@/components/arch/ArchitectureExplorer";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Architecture explorer — AI systems design",
  description:
    "Interactive, simplified architecture diagrams for agentic WhatsApp assistants, multi-LLM document intelligence, a no-code analytics engine, a telematics RAG assistant and a YOLOv8 inference pipeline.",
  path: "/architecture",
});

export default function ArchitecturePage() {
  return (
    <>
      <PageHeader
        title="Architecture explorer"
        lede="Select a component to inspect its inputs, outputs and failure handling. The five diagrams simplify the original systems for public review."
        crumbs={[{ name: "Architecture", path: "/architecture" }]}
      />
      <ArchitectureExplorer />
    </>
  );
}
