import { AskMahin } from "@/components/site/AskMahin";
import { PageHeader } from "@/components/site/PageHeader";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Ask Mahin",
  description: "Ask an AI assistant about Mahin’s projects, technical skills, engineering decisions and experience with portfolio references.",
  path: "/ask",
});

export default function AskPage() {
  return (
    <>
      <PageHeader title="Ask Mahin" lede="Explore my AI engineering work in conversation, from high-level project summaries to implementation details." crumbs={[{ name: "Ask Mahin", path: "/ask" }]} />
      <div className="shell pb-16">
        <section aria-label="Portfolio assistant" className="mx-auto max-w-5xl rounded-xl border border-rule bg-bg-2">
          <AskMahin standalone />
        </section>
      </div>
    </>
  );
}
