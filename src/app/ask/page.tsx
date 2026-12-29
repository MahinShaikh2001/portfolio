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
      <PageHeader title="Ask Mahin" lede="Ask about a project, a technical decision or my responsibilities on a team." crumbs={[{ name: "Ask Mahin", path: "/ask" }]} />
      <div className="shell pb-16">
        <section aria-label="Portfolio assistant" className="mx-auto max-w-5xl rounded-xl border border-rule bg-bg-2">
          <AskMahin standalone />
        </section>
      </div>
    </>
  );
}
