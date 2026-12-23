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
        <div><p className="contact-status"><span className="live-dot" />{profile.availability}</p><h1>Let&apos;s work<br /> <span>together.</span></h1></div>
        <p>Working on AI agents, machine learning, computer vision or a complex data problem? I&apos;d love to hear about it.</p>
      </header>
      <div className="contact-grid">
        <section data-theme="dark" className="contact-direct" aria-labelledby="email-h">
          <div className="contact-wave" aria-hidden><i /><i /><i /><i /></div>
          <div className="contact-direct-content">
            <p className="text-sm font-semibold text-signal">Direct contact</p>
            <h2 id="email-h" className="h2 mt-3">Email me.</h2>
            <p className="mt-3 text-ink-2">For recruiting, project enquiries and professional collaborations.</p>
            <div className="contact-email mt-8"><CopyEmail large /></div>
            <div className="contact-location"><span className="contact-location-mark" aria-hidden>◎</span><div><strong>{profile.location.city}, {profile.location.region}, {profile.location.country}</strong><p className="text-sm text-ink-2">Available for remote opportunities</p></div></div>
          </div>
        </section>
        <ContactComposer />
      </div>
      <div className="contact-resources">
        <article><span className="contact-resource-icon" aria-hidden>in</span><h2>LinkedIn</h2><p>Connect and explore my professional experience.</p><a href={profile.linkedin} target="_blank" rel="me noopener" className="link">Open LinkedIn profile ↗</a></article>
        <article><span className="contact-resource-icon" aria-hidden>↓</span><h2>Résumé</h2><p>My skills, experience and engineering background.</p><a href={profile.resumePath} download className="link">Download résumé (PDF) ↗</a></article>
        <article><span className="contact-resource-icon" aria-hidden>✳</span><h2>Ask Mahin</h2><p>Explore my portfolio through a conversational AI assistant with project references.</p><AskButton label="Ask a question" className="link" /></article>
      </div>
    </div>
  );
}
