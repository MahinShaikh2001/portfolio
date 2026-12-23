import { profile, education, pillars } from "./profile";
import { roles } from "./experience";
import { flagships, contributions } from "./projects";
import { skills, type Skill } from "./skills";
import { experiments, getExperiment } from "./lab";

/** Knowledge base for the local "Ask Mahin" assistant. Built only from public site content. */
export type KnowledgeDoc = {
  id: string;
  title: string;
  text: string;
  answer: string;
  href: string;
};

export function buildKnowledge(): KnowledgeDoc[] {
  const docs: KnowledgeDoc[] = [];
  docs.push({
    id: "about",
    title: "About Mahin",
    text: `who is mahin about summary introduction background profile ${profile.title} ${profile.summary}`,
    answer: `${profile.name} is an ${profile.title} based in ${profile.location.city}, ${profile.location.country}, with ${profile.experienceLabel.toLowerCase()} of professional experience. ${profile.summary}`,
    href: "/about",
  });
  docs.push({
    id: "availability",
    title: "Availability and contact",
    text: "availability available hire hiring remote relocate contact email linkedin reach work open job opportunity role location based where",
    answer: `${profile.availabilityLong} The best way to reach him is email (${profile.email}) or LinkedIn. His current résumé is downloadable from the résumé page.`,
    href: "/contact",
  });
  docs.push({
    id: "experience-years",
    title: "Years of experience",
    text: "how many years experience long career seniority total professional",
    answer: `${profile.experienceLabel} of AI/ML engineering: Associate AI/ML Engineer at Uffizio from December 2023 to December 2025, then AI/ML Engineer (GenAI & Agentic Systems) at Impero since December 2025.`,
    href: "/experience",
  });
  docs.push({
    id: "education",
    title: "Education",
    text: "education degree university college study mca bca masters bachelor cgpa qualification",
    answer: education
      .map((e) => `${e.degree} and ${e.paired}, ${e.institution} (${e.start}–${e.end}), CGPA ${e.cgpa}.`)
      .join(" "),
    href: "/education",
  });
  docs.push({
    id: "languages",
    title: "Languages",
    text: "languages speak english hindi gujarati spoken fluent native",
    answer: `He speaks ${profile.languages.map((l) => `${l.name} (${l.level.toLowerCase()})`).join(", ")}.`,
    href: "/about",
  });
  for (const r of roles) {
    docs.push({
      id: `role-${r.id}`,
      title: `${r.title} at ${r.company}`,
      text: `${r.company} ${r.title} ${r.focus} ${r.highlights.join(" ")} job work employer company role current previous`,
      answer: `${r.title} at ${r.company} (${r.startLabel} – ${r.endLabel}). ${r.focus} ${r.highlights[0]}`,
      href: "/experience",
    });
  }
  for (const p of flagships) {
    docs.push({
      id: `project-${p.slug}`,
      title: p.name,
      text: `${p.name} ${p.tagline} ${p.problem} ${p.contributions.join(" ")} ${p.tech.join(" ")} ${p.domains.join(" ")} ${p.skills.join(" ")} project case study`,
      answer: `${p.name} — ${p.tagline}. ${p.contributions[0]} ${p.contributions[1] ?? ""}`.trim(),
      href: `/projects/${p.slug}`,
    });
    if (p.metrics.length) {
      docs.push({
        id: `metrics-${p.slug}`,
        title: `${p.name} — measured results`,
        text: `${p.name} metrics results numbers accuracy tests performance ${p.metrics.map((m) => `${m.label} ${m.value} ${m.note}`).join(" ")}`,
        answer: `${p.name}: ${p.metrics.map((m) => `${m.label} ${m.value} (${m.note})`).join("; ")}.`,
        href: `/projects/${p.slug}`,
      });
    }
  }
  for (const c of contributions) {
    docs.push({
      id: `contrib-${c.slug}`,
      title: c.name,
      text: `${c.name} ${c.tagline} ${c.summary} ${c.tech.join(" ")} ${c.domains.join(" ")} ${c.technicalNotes?.join(" ") ?? ""}`,
      answer: `${c.name}: ${c.summary}`,
      href: `/projects/${c.slug}`,
    });
  }
  for (const pl of pillars) {
    docs.push({
      id: `pillar-${pl.id}`,
      title: pl.name,
      text: `${pl.name} ${pl.line} ${pl.detail} expertise strengths skills specialisation`,
      answer: `${pl.name}: ${pl.detail}`,
      href: "/skills",
    });
  }
  const byCat = new Map<string, Skill[]>();
  for (const skill of skills) byCat.set(skill.category, [...(byCat.get(skill.category) ?? []), skill]);
  byCat.forEach((entries, cat) => {
    docs.push({
      id: `skills-${cat}`,
      title: `Skills — ${cat}`,
      text: `${cat} skills tools technologies stack know ${entries.flatMap((skill) => [skill.name, ...(skill.terms ?? [])]).join(" ")}`,
      answer: `${cat}: ${entries.map((skill) => skill.name).join(", ")}.`,
      href: "/skills",
    });
  });
  docs.push({
    id: "lab",
    title: "Interactive sample demos",
    text: "lab demo demos experiments interactive try playground simulator",
    answer: `The Demos section has ${experiments.length} educational browser examples, including agentic action simulation, RAG search, KMeans clustering, floor-plan detection and HOG feature extraction. Each uses sample data and identifies its computation mode. Professional project case studies are in Projects.`,
    href: "/lab",
  });
  const hog = getExperiment("hog-features");
  if (hog) docs.push({
    id: "hog-lab",
    title: hog.name,
    text: `${hog.name} hog gradients classical computer vision feature extraction ${hog.summary}`,
    answer: `${hog.summary} ${hog.limitations}`,
    href: "/lab/hog-features",
  });
  return docs;
}
