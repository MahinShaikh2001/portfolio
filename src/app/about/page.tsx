import type { Metadata } from "next";
import Link from "next/link";
import { breadcrumbJsonLd } from "@/lib/seo";
import { JsonLd } from "@/components/site/JsonLd";
import { profile, pillars, education } from "@/content/profile";
import { pageMeta, profilePageJsonLd } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "About — AI & ML Engineer in Bilimora, India",
  description:
    "Mohamad Mahin Shaikh builds production LLM applications, agentic workflows, RAG systems and computer vision as reliable Python/FastAPI services. 3+ years of experience; open to remote roles.",
  path: "/about",
});

const principles = [
  ["Validate a proposed action.", "A language model can extract the visit time from a voice note. I let the booking service check whether that time is still available before confirming it."],
  ["Check for duplicate requests.", "A messaging platform can resend a webhook. I check for duplicate events before creating a job and make the write safe to retry."],
  ["Show where the system struggles.", "For floor plans, I explain which walls the model tends to miss and make the highlights easy to review on the original drawing."],
  ["Make failed jobs recoverable.", "For a long document, I queue the work, return a job ID and expose progress through the API. A retry can continue without keeping a request open."],
];

export default function AboutPage() {
  return (
    <>
      <JsonLd data={profilePageJsonLd("/about")} />
      <JsonLd data={breadcrumbJsonLd([{ name: "About", path: "/about" }])} />
      <section data-theme="dark" data-ground="obsidian" className="border-b border-rule pb-16 pt-28">
        <div className="shell grid items-start gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <div>
            <p className="mb-3 text-ink-2">{profile.title}</p>
            <h1 className="h1">{profile.name}</h1>
            <div className="mt-7 max-w-[58ch] space-y-5 text-ink-2">
            <p className="text-[length:var(--step-1)] leading-snug text-ink">
              I’m based in {profile.location.city}, {profile.location.country}, and work on AI services for messaging and search.
            </p>
            <p>
              At <Link href="/experience" className="link text-ink">Impero</Link> I work on two services: WhatsApp assistants for quoting and booking repairs, and a document intelligence API that reads seven kinds of files through three LLM providers. Before that, at Uffizio, I worked across telematics analytics, retrieval-augmented support and computer vision, including training a YOLOv8x model for floor plans.
            </p>
            <p>
              I studied computer applications at {education[0].institution} (BCA and MCA, {education[0].start} to {education[0].end}). I speak English, Hindi and Gujarati. I&apos;m open to remote roles building applied AI in production.
            </p>
            </div>
          </div>
          <div className="article-notes">
            <h2 className="h3">Work in context</h2>
            <ol className="mt-5 divide-y divide-rule">
              <li className="py-4"><strong className="block">Conversational AI</strong><Link className="link text-ink-2" href="/projects/home-service-agents">Shared webhook, isolated assistant state and authorized actions</Link></li>
              <li className="py-4"><strong className="block">Document intelligence</strong><Link className="link text-ink-2" href="/projects/learning-document-pipeline">Provider fallback, asynchronous processing and hybrid search</Link></li>
              <li className="py-4"><strong className="block">Computer vision</strong><Link className="link text-ink-2" href="/projects/floorplan-cv">Wall detection evaluation, precision and recall</Link></li>
            </ol>
          </div>
        </div>
      </section>
      <div className="shell">

        <section aria-labelledby="principles" className="py-20">
          <h2 id="principles" className="h2 max-w-[18ch]">
            How I work
          </h2>
          <ul className="mt-10 grid gap-x-16 gap-y-10 md:grid-cols-2">
            {principles.map(([h, b]) => (
              <li key={h} className="border-t-2 border-ink pt-5">
                <h3 className="h3">{h}</h3>
                <p className="mt-2 max-w-[48ch] text-ink-2">{b}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="focus" className="border-t border-rule py-16">
          <h2 id="focus" className="h2">
            Where I focus
          </h2>
          <dl className="mt-8 divide-y divide-rule">
            {pillars.map((p) => (
              <div key={p.id} className="grid gap-2 py-6 md:grid-cols-[0.8fr_1.2fr]">
                <dt className="h3">{p.name}</dt>
                <dd className="text-ink-2">{p.detail}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  );
}
