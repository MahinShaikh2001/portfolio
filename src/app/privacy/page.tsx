import type { Metadata } from "next";
import { PageHeader } from "@/components/site/PageHeader";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Privacy",
  description: "Privacy information for portfolio visitors, including AI assistant requests, browser-based lab experiments and local preferences.",
  path: "/privacy",
});

const items = [
  ["No tracking", "This site uses no analytics, advertising or third-party tracking scripts, and sets no cookies. Theme and motion preferences are saved in your browser's local storage and never sent anywhere."],
  ["Ask Mahin AI", "Questions and recent conversation messages are sent to the portfolio server and Groq's language-model API along with relevant public portfolio references. The portfolio does not save chat history in a database. Temporary hashed request identifiers help limit automated requests. Groq processes requests under its own privacy terms. Please avoid entering sensitive information. When the AI service is unavailable, the assistant uses local portfolio retrieval."],
  ["Lab experiments", "All experiments use synthetic data and run locally. The voice experiment only uses your microphone after you press the button and grant permission. Audio is processed by your browser's own speech features (in some browsers, such as Chrome, the browser vendor's speech service may process recognition). This site does not record, store or upload audio."],
  ["Files you open in demos", "Text files you load into the document-intelligence experiment are read in your browser and never uploaded."],
  ["Employer and client data", "Case studies describe architecture and techniques at a public level. No proprietary code, prompts, credentials, customer records or internal metrics are published. Lab experiments never connect to employer systems."],
  ["Contact", "There is no contact form. If you email, your message is handled by ordinary email."],
];

export default function PrivacyPage() {
  return (
    <>
      <PageHeader title="Privacy" lede="How the portfolio handles preferences, assistant conversations and interactive demos." crumbs={[{ name: "Privacy", path: "/privacy" }]} />
      <div className="shell">
        {items.map(([h, b]) => (
          <section key={h} className="grid gap-4 border-t border-rule py-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
            <h2 className="h3">{h}</h2>
            <p className="max-w-[62ch] text-ink-2">{b}</p>
          </section>
        ))}
      </div>
    </>
  );
}
