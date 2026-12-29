import { profile } from "@/content/profile";
import { HeroArtwork } from "./HeroArtwork";

export function Hero() {
  const [first, ...rest] = profile.name.split(" ");
  return (
    <section aria-labelledby="hero-title" className="folio-hero">
      <div className="shell hero-content">
        <div className="hero-copy">
          <p className="hero-role">{profile.title} <span aria-hidden>/</span> {profile.experienceLabel}</p>
          <h1 id="hero-title" className="hero-headline">{first}<br /> {rest.join(" ")}</h1>
          <p className="hero-summary">
            I build WhatsApp agents for booking repairs, retrieval systems for fleet diagnostics, and vision models that read floor plans.
          </p>
          <div className="hero-actions">
            <a href="#work" className="btn btn-solid">View case studies <span aria-hidden>↓</span></a>
            <a href={profile.resumePath} download className="btn btn-line">Download résumé <span aria-hidden>↓</span></a>
          </div>
          <p className="hero-location"><span>{profile.availability}</span> · {profile.location.city}, {profile.location.country}</p>
        </div>
        <HeroArtwork />
      </div>
      <nav className="shell hero-index" aria-label="On this page">
        <a href="#demo">Explore sample demos <span aria-hidden>↓</span></a>
        <a href="#skill-showcase">Explore skills <span aria-hidden>↓</span></a>
        <a href="#career-title">Experience <span aria-hidden>↓</span></a>
      </nav>
    </section>
  );
}
