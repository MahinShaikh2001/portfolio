import type { Metadata } from "next";
import { profile, education, SITE_URL } from "@/content/profile";
import { roles } from "@/content/experience";

export function abs(path: string) {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Per-page metadata with canonical URL and matching Open Graph fields. */
export function pageMeta({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title: `${title} — ${profile.name}`, description, url: path },
    twitter: { title: `${title} — ${profile.name}`, description },
  };
}

export function personJsonLd() {
  const current = roles.find((r) => r.end === null);
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${SITE_URL}/#person`,
    name: profile.name,
    alternateName: profile.shortName,
    jobTitle: profile.title,
    description: profile.summary,
    url: SITE_URL,
    email: `mailto:${profile.email}`,
    sameAs: [profile.linkedin],
    address: { "@type": "PostalAddress", addressLocality: profile.location.city, addressCountry: profile.location.countryCode },
    worksFor: current ? { "@type": "Organization", name: current.company } : undefined,
    alumniOf: education.map((e) => ({ "@type": "CollegeOrUniversity", name: e.institution })),
    knowsLanguage: profile.languages.map((l) => l.name),
    knowsAbout: [
      "Generative AI",
      "Agentic AI",
      "Large language models",
      "Retrieval-augmented generation",
      "Document intelligence",
      "Computer vision",
      "Machine learning",
      "Python",
      "FastAPI",
    ],
  };
}

export function profilePageJsonLd(path: string) {
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: abs(path),
    mainEntity: { "@id": `${SITE_URL}/#person` },
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Home", path: "/" }, ...items].map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: abs(it.path),
    })),
  };
}
