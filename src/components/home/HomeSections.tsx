import Link from "next/link";
import { profile } from "@/content/profile";
import { roles } from "@/content/experience";
import { CopyEmail } from "@/components/site/CopyEmail";
import { AskButton } from "./AskButton";

export function CareerSection() {
  return (
    <section aria-labelledby="career-title" className="border-t border-rule py-14 md:py-20">
      <div className="shell">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 id="career-title" className="h1">Where I&apos;ve worked</h2>
          <Link href="/experience" className="link py-2">Full experience</Link>
        </div>
        <div className="mt-6 grid gap-3 md:grid-cols-2">
          {roles.map((role) => (
            <article key={role.id} className="rounded-xl border border-rule bg-bg-2 p-5 md:p-6">
              <h3 className="h3">{role.company}</h3>
              <p className="mt-1 text-ink-2">{role.title}</p>
              <p className="mt-2 text-sm text-ink-3">{role.startLabel} to {role.endLabel.toLowerCase() === "present" ? "now" : role.endLabel}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Closing() {
  return (
    <section aria-labelledby="contact-title" data-ground="cyan" className="py-20 md:py-28">
      <div className="shell">
        <h2 id="contact-title" className="display">Let?s work together</h2>
        <div className="mt-12 grid gap-8 border-t-2 border-ink pt-7 lg:grid-cols-[1.4fr_0.6fr] lg:gap-20">
          <div>
            <CopyEmail large />
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={profile.resumePath} download className="btn btn-solid">Download résumé</a>
              <a href={profile.linkedin} target="_blank" rel="me noopener" className="btn btn-line">LinkedIn profile</a>
              <AskButton />
            </div>
          </div>
          <p className="text-[1.15rem]">{profile.availabilityLong}</p>
        </div>
      </div>
    </section>
  );
}
