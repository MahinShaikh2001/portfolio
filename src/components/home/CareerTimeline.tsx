import Link from "next/link";
import type { Role } from "@/content/experience";

type Edu = { institution: string; start: number; end: number };

const START = 2019;
const END = 2027; // The axis ends with the current year.
const ym = (s: string) => Number(s.slice(0, 4)) + (Number(s.slice(5, 7)) - 1) / 12;
const bar = (from: number, to: number) => ({ left: `${((from - START) / (END - START)) * 100}%`, width: `${((to - from) / (END - START)) * 100}%` });

/** Career to scale, one column per year. Each bar jumps to its detail. */
export function CareerTimeline({ roles, education, base = "" }: { roles: Role[]; education: Edu; base?: string }) {
  return (
    <nav aria-label="Career timeline" className="relative h-44">
      {Array.from({ length: END - START }, (_, i) => (
        <span key={i} aria-hidden className="absolute inset-y-0 border-l border-rule-strong pl-1.5 text-sm text-ink-2 md:pl-2" style={{ left: `${(i / (END - START)) * 100}%` }}>
          <span className="md:hidden">&rsquo;{String(START + i).slice(2)}</span>
          <span className="max-md:hidden">{START + i}</span>
        </span>
      ))}
      <Link href="/education" className="absolute bottom-[4.25rem] flex h-14 items-center overflow-hidden whitespace-nowrap bg-bg-3 px-2.5 font-semibold transition-[filter] hover:brightness-95 md:px-4" style={bar(education.start + 0.5, education.end + 0.45)}>
        BCA and MCA<span className="max-lg:hidden">, {education.institution}</span>
      </Link>
      {roles.map((r) => (
        <Link
          key={r.id}
          href={`${base}#${r.id}`}
          className={`absolute bottom-0 flex h-14 items-center justify-center text-[0.75rem] font-semibold leading-none tracking-tight transition-[filter] hover:brightness-125 md:justify-start md:px-3 md:text-base ${r.end ? "bg-ink text-bg" : "bg-signal text-signal-ink"}`}
          style={bar(ym(r.start), r.end ? ym(r.end) : 2026.95)}
        >
          {r.company}
        </Link>
      ))}
    </nav>
  );
}
