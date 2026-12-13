import type { Metadata } from "next";
import { PageHeader } from "@/components/site/PageHeader";
import { education, profile } from "@/content/profile";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Education — MCA and BCA, Uka Tarsadia University",
  description: "Master of Computer Applications and Bachelor of Computer Applications from Uka Tarsadia University, Gujarat, India (2019–2024), CGPA 7.8.",
  path: "/education",
});

export default function EducationPage() {
  const e = education[0];
  return (
    <>
      <PageHeader title="Education" crumbs={[{ name: "Education", path: "/education" }]} />
      <div className="shell">
        <section className="grid gap-6 py-16 lg:grid-cols-[0.5fr_1.5fr] lg:gap-16">
          <p className="h3">
            <time dateTime={String(e.start)}>{e.start}</time> – <time dateTime={String(e.end)}>{e.end}</time>
          </p>
          <div>
            <h2 className="h1">{e.degree}</h2>
            <p className="mt-2 text-[1.15rem] text-ink-2">with {e.paired}</p>
            <p className="mt-6 text-[1.4rem] font-semibold">{e.institution}</p>
            <p className="text-ink-3">{e.place}</p>
            <p className="mt-6 text-ink-2">
              CGPA <span className="h3 ml-1 text-ink">{e.cgpa}</span>
            </p>
          </div>
        </section>
        <section className="grid gap-6 border-t border-rule py-14 lg:grid-cols-[0.5fr_1.5fr] lg:gap-16">
          <h2 className="h3">Languages</h2>
          <ul className="space-y-2">
            {profile.languages.map((l) => (
              <li key={l.name} className="flex justify-between border-b border-rule pb-2 items-baseline sm:max-w-xl">
                <span className="h3">{l.name}</span>
                <span className="text-ink-2">{l.level}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
