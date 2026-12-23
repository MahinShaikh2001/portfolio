import Link from "next/link";
import { profile } from "@/content/profile";
import { roles } from "@/content/experience";
import { CopyEmail } from "@/components/site/CopyEmail";
import { AskButton } from "./AskButton";

export function CareerSection() {
  return (
    <section aria-labelledby="career-title" className="career-editorial border-t border-rule py-14 md:py-20">
      <div className="shell">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div><p className="section-eyebrow">Career</p><h2 id="career-title" className="h1">Where I&apos;ve worked</h2></div>
          <Link href="/experience" className="editorial-link py-2">Full experience <span aria-hidden>↗</span></Link>
        </div>
        <div className="career-work-list mt-7">
          {roles.map((role) => (
            <article key={role.id} className="career-work-row">
              <div><h3 className="h3">{role.company}</h3><p className="mt-1 text-sm text-ink-3">{role.startLabel} – {role.endLabel}</p></div>
              <div><p className="text-xl font-medium">{role.title}</p><p className="mt-2 max-w-2xl text-ink-2">{role.focus}</p></div>
              <Link href="/experience" className="editorial-link" aria-label={`Experience at ${role.company}`}>Experience <span aria-hidden>↗</span></Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Closing() {
  return (
    <section aria-labelledby="contact-title" data-theme="dark" className="home-contact-band py-12 md:py-16">
      <div className="shell">
        <h2 id="contact-title" className="display">Let&apos;s work together</h2>
        <div className="mt-12 grid gap-8 border-t-2 border-ink pt-7 lg:grid-cols-[1.4fr_0.6fr] lg:gap-20">
          <div>
            <CopyEmail large />
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={profile.resumePath} download className="btn btn-solid">Download résumé</a>
              <a href={profile.linkedin} target="_blank" rel="me noopener" className="btn btn-line">LinkedIn profile</a>
              <Link href="/contact" className="btn btn-line">Contact me ↗</Link>
              <AskButton />
            </div>
          </div>
          <p className="text-[1.15rem]">{profile.availabilityLong}</p>
        </div>
      </div>
    </section>
  );
}
