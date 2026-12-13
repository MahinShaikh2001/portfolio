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
        lede="Simplified, public-safe views of five systems. Select any component to see what it is responsible for, what flows in and out, and which reliability mechanism protects it."
        crumbs={[{ name: "Architecture", path: "/architecture" }]}
      />
      <ArchitectureExplorer />
    </>
  );
}
