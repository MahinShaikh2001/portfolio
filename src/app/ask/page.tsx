import { AskMahin } from "@/components/site/AskMahin";
import { PageHeader } from "@/components/site/PageHeader";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Ask Mahin",
  description: "Search Mahin’s projects, technical skills and experience using the portfolio’s browser-based assistant.",
  path: "/ask",
});

export default function AskPage() {
  return (
    <>
      <PageHeader title="Ask Mahin" lede="Ask about a project, the technology behind it, or the work I contributed." crumbs={[{ name: "Ask Mahin", path: "/ask" }]} />
      <div className="shell pb-16">
        <section aria-label="Portfolio assistant" className="max-w-4xl rounded-xl border border-rule bg-bg-2">
          <AskMahin standalone />
        </section>
      </div>
    </>
  );
}
