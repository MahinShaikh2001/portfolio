import { profile, education, pillars } from "@/content/profile";
import { roles } from "@/content/experience";
import { flagships, contributions } from "@/content/projects";
import { skills, skillCategories } from "@/content/skills";
import { experiments } from "@/content/lab";
import { allPages } from "@/components/site/nav";

/**
 * A pure command interpreter over site content. It never evaluates input and
 * never executes system commands — every command is a lookup in this table.
 */
export type TermLine = { text: string; tone?: "ok" | "warn" | "fail" | "signal" | "dim"; href?: string };
export type TermResult = { lines: TermLine[]; clear?: boolean; navigate?: string; action?: "ask" | "palette" | "theme-dark" | "theme-light"; askSeed?: string };

const HELP: [string, string][] = [
  ["help", "list commands"],
  ["about", "who Mahin is"],
  ["experience", "roles and dates"],
  ["projects", "flagship case studies and contributions"],
  ["project <name>", "details for one project, e.g. project home-service-agents"],
  ["skills [category]", "skills with project evidence"],
  ["architecture", "open the architecture explorer"],
  ["lab", "list interactive experiments"],
  ["education", "degrees"],
  ["resume", "download the current résumé"],
  ["contact", "email and LinkedIn"],
  ["open <page>", "navigate, e.g. open lab"],
  ["ask <question>", "ask the local knowledge assistant"],
  ["theme dark|light", "switch theme"],
  ["clear", "clear the screen"],
];

export function runCommand(raw: string): TermResult {
  const input = raw.trim();
  if (!input) return { lines: [] };
  const [cmdRaw, ...rest] = input.split(/\s+/);
  const cmd = cmdRaw.toLowerCase();
  const arg = rest.join(" ").trim();

  switch (cmd) {
    case "help":
    case "?":
      return { lines: [{ text: "Available commands:", tone: "signal" }, ...HELP.map(([c, d]) => ({ text: `  ${c.padEnd(20)} ${d}` }))] };
    case "about":
    case "whoami":
      return {
        lines: [
          { text: `${profile.name} — ${profile.title}`, tone: "signal" },
          { text: `${profile.location.city}, ${profile.location.country} · ${profile.experienceLabel.toLowerCase()} of experience · ${profile.availability.toLowerCase()}` },
          { text: profile.summary },
          ...pillars.map((p) => ({ text: `  • ${p.name}: ${p.line}`, tone: "dim" as const })),
        ],
      };
    case "experience":
      return {
        lines: roles.flatMap((r) => [
          { text: `${r.startLabel} – ${r.endLabel}  ${r.title} @ ${r.company}`, tone: "signal" as const },
          ...r.highlights.map((h) => ({ text: `  • ${h}` })),
        ]),
      };
    case "projects":
      return {
        lines: [
          { text: "Flagship case studies:", tone: "signal" },
          ...flagships.map((p) => ({ text: `  ${p.slug.padEnd(18)} ${p.name} — ${p.tagline}`, href: `/projects/${p.slug}` })),
          { text: "Additional ML contributions:", tone: "signal" },
          ...contributions.map((p) => ({ text: `  ${p.slug.padEnd(18)} ${p.name} — ${p.tagline}` })),
          { text: "Type `project <slug>` for details.", tone: "dim" },
        ],
      };
    case "project": {
      const p = [...flagships, ...contributions].find((x) => x.slug === arg.toLowerCase() || x.name.toLowerCase().includes(arg.toLowerCase()));
      if (!arg || !p) return { lines: [{ text: `No project matches "${arg}". Try: ${flagships.map((f) => f.slug).join(", ")}`, tone: "warn" }] };
      if (p.kind === "contribution") return { lines: [{ text: p.name, tone: "signal" }, { text: p.summary }] };
      return {
        lines: [
          { text: `${p.name} (${p.company}, ${p.period})`, tone: "signal" },
          { text: p.problem },
          ...p.contributions.map((c) => ({ text: `  • ${c}` })),
          { text: `stack: ${p.tech.join(", ")}`, tone: "dim" },
          ...p.metrics.map((m) => ({ text: `  ${m.label}: ${m.value}`, tone: "ok" as const })),
          { text: `→ /projects/${p.slug}`, href: `/projects/${p.slug}` },
        ],
      };
    }
    case "skills": {
      const cats = arg ? skillCategories.filter((c) => c.toLowerCase().includes(arg.toLowerCase())) : skillCategories;
      if (!cats.length) return { lines: [{ text: `Unknown category. Try: ${skillCategories.join(", ")}`, tone: "warn" }] };
      return {
        lines: cats.flatMap((c) => [
          { text: c, tone: "signal" as const },
          { text: "  " + skills.filter((s) => s.category === c).map((s) => s.name).join(", ") },
        ]),
      };
    }
    case "architecture":
    case "arch":
      return { lines: [{ text: "Opening the architecture explorer…", tone: "ok" }], navigate: "/architecture" };
    case "demos":
    case "lab":
      return {
        lines: [
          { text: "Sample demos (open lab/<slug>):", tone: "signal" },
          ...experiments.map((e) => ({ text: `  ${e.slug.padEnd(24)} ${e.name}`, href: `/lab/${e.slug}` })),
        ],
      };
    case "education":
      return { lines: education.map((e) => ({ text: `${e.degree} + ${e.paired}, ${e.institution}, ${e.start}–${e.end}, CGPA ${e.cgpa}` })) };
    case "resume":
    case "cv":
      return { lines: [{ text: "Opening the current résumé (PDF)…", tone: "ok" }], navigate: profile.resumePath };
    case "contact":
      return {
        lines: [
          { text: `email     ${profile.email}`, href: `mailto:${profile.email}` },
          { text: `linkedin  ${profile.linkedin}`, href: profile.linkedin },
          { text: profile.availabilityLong, tone: "dim" },
        ],
      };
    case "open":
    case "cd": {
      const target = arg.toLowerCase().replace(/^\//, "").replace(/^demos(?=\/|$)/, "lab");
      if (target.startsWith("lab/")) {
        const e = experiments.find((x) => x.slug === target.slice(4));
        if (e) return { lines: [{ text: `Opening ${e.name}…`, tone: "ok" }], navigate: `/lab/${e.slug}` };
      }
      const page = allPages.find((p) => p.href.slice(1) === target || p.label.toLowerCase() === target);
      if (page) return { lines: [{ text: `Opening ${page.label}…`, tone: "ok" }], navigate: page.href };
      const proj = flagships.find((p) => p.slug === target);
      if (proj) return { lines: [{ text: `Opening ${proj.name}…`, tone: "ok" }], navigate: `/projects/${proj.slug}` };
      return { lines: [{ text: `No page "${arg}". Pages: ${allPages.map((p) => p.href.slice(1) || "home").join(", ")}`, tone: "warn" }] };
    }
    case "ask":
      if (!arg) return { lines: [{ text: "Usage: ask <question>", tone: "warn" }] };
      return { lines: [{ text: "Handing over to Ask Mahin AI…", tone: "ok" }], action: "ask", askSeed: arg };
    case "theme":
      if (arg === "dark" || arg === "light") return { lines: [{ text: `Theme: ${arg}`, tone: "ok" }], action: arg === "dark" ? "theme-dark" : "theme-light" };
      return { lines: [{ text: "Usage: theme dark|light", tone: "warn" }] };
    case "clear":
    case "cls":
      return { lines: [], clear: true };
    case "sudo":
    case "rm":
    case "bash":
    case "sh":
    case "exec":
    case "eval":
      return { lines: [{ text: "Permission denied. This terminal is a content browser; it runs no system commands.", tone: "fail" }] };
    case "hello":
    case "hi":
      return { lines: [{ text: "Hello. Type `help` to look around, or `ask` anything about Mahin's work.", tone: "signal" }] };
    default:
      return { lines: [{ text: `command not found: ${cmd}. Type \`help\`.`, tone: "warn" }] };
  }
}

export const COMMANDS = HELP.map(([c]) => c.split(" ")[0]);
