import type { Metadata } from "next";
import Link from "next/link";
import { CopyEmail } from "@/components/site/CopyEmail";
import { AskButton } from "@/components/home/AskButton";
import { ContactComposer } from "@/components/site/ContactComposer";
import { JsonLd } from "@/components/site/JsonLd";
import { profile } from "@/content/profile";
import { pageMeta, breadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Contact — AI & ML Engineer",
  description: "Contact Mohamad Mahin Shaikh for AI/ML, deep learning, Generative AI and remote AI engineering roles.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <div className="contact-page shell">
      <JsonLd data={breadcrumbJsonLd([{ name: "Contact", path: "/contact" }])} />
      <nav aria-label="Breadcrumb" className="contact-breadcrumb"><Link href="/">Home</Link><span aria-hidden>/</span><span aria-current="page">Contact</span></nav>
      <header className="contact-intro">
        <div><p className="contact-status"><span className="live-dot" />{profile.availability}</p><h1>Contact me</h1></div>
        <p>For a role, include the team, location and scope. For a project, tell me what the system needs to do and where it gets stuck.</p>
      </header>
      <div className="contact-grid">
        <section className="contact-direct" aria-labelledby="email-h">
          <div className="contact-direct-content">
            <p className="text-sm font-semibold text-signal">Direct contact</p>
            <h2 id="email-h" className="h2 mt-3">Email Mahin</h2>
            <p className="mt-3 text-ink-2">For recruiting, project enquiries and professional collaborations.</p>
            <div className="contact-email mt-8"><CopyEmail large /></div>
            <div className="contact-location"><span className="contact-location-mark" aria-hidden>◎</span><div><strong>{profile.location.city}, {profile.location.region}, {profile.location.country}</strong><p className="text-sm text-ink-2">Available for remote opportunities</p></div></div>
          </div>
        </section>
        <ContactComposer />
      </div>
      <div className="contact-resources">
        <article><h2>LinkedIn</h2><p>See my current and previous engineering roles.</p><a href={profile.linkedin} target="_blank" rel="me noopener" className="link">Open LinkedIn profile ↗</a></article>
        <article><h2>Résumé</h2><p>Two pages covering my roles, project work and education.</p><a href={profile.resumePath} download className="link">Download résumé (PDF) ↗</a></article>
        <article><h2>Ask Mahin</h2><p>Ask a technical question and open the supporting case study.</p><AskButton label="Ask a question" className="link" /></article>
      </div>
    </div>
  );
}
