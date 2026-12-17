import type { Metadata } from "next";
import { PageHeader } from "@/components/site/PageHeader";
import { CopyEmail } from "@/components/site/CopyEmail";
import { AskButton } from "@/components/home/AskButton";
import { profile } from "@/content/profile";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Contact — hire a remote Applied AI Engineer",
  description: "Contact Mohamad Mahin Shaikh, Applied AI Engineer in Ahmedabad, India, open to remote GenAI, agentic AI and AI platform roles. Email, LinkedIn and résumé.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <>
      <PageHeader title="Let's talk." lede={profile.availabilityLong} ground="cyan" crumbs={[{ name: "Contact", path: "/contact" }]}>
        <section aria-labelledby="email-h" className="mt-14 border-t-2 border-ink pt-7">
          <h2 id="email-h" className="mb-4 text-[1.2rem]">
            Email is the fastest way to reach me
          </h2>
          <CopyEmail large />
        </section>
      </PageHeader>
      <div className="shell">
        <section className="grid gap-10 py-16 md:grid-cols-3">
          <div>
            <h2 className="h3">LinkedIn</h2>
            <p className="mt-2 text-ink-2">Professional profile and messages.</p>
            <a href={profile.linkedin} target="_blank" rel="me noopener" className="mt-4 inline-block underline decoration-signal underline-offset-4">
              Open LinkedIn profile
            </a>
          </div>
          <div>
            <h2 className="h3">Résumé</h2>
            <p className="mt-2 text-ink-2">The current two-page PDF.</p>
            <a href={profile.resumePath} download className="mt-4 inline-block underline decoration-signal underline-offset-4">
              Download résumé (PDF)
            </a>
          </div>
          <div>
            <h2 className="h3">Quick questions</h2>
            <p className="mt-2 text-ink-2">Ask the site&apos;s local assistant about skills and projects.</p>
            <div className="mt-4">
              <AskButton />
            </div>
          </div>
        </section>
        <p className="border-t border-rule py-8 text-sm text-ink-3">
          There is no contact form on this site, so nothing you write is stored here. A phone number is shared on request by email.
        </p>
      </div>
    </>
  );
}
