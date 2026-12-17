import { profile } from "@/content/profile";
import { HeroArtwork } from "./HeroArtwork";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="hero" data-theme="dark">
      <div className="shell hero-content">
        <div className="hero-copy">
          <p className="hero-role">{profile.title}</p>
          <h1 id="hero-title" className="hero-headline">Mohamad<br /> Mahin Shaikh</h1>
          <p className="hero-summary">I build AI tools that help people find answers, make sense of data, and get work done.</p>
          <div className="hero-actions">
            <a href="#work" className="hero-primary">View case studies <span aria-hidden>↓</span></a>
            <a href="#demo" className="hero-lab">Try a live demo <span aria-hidden>↓</span></a>
            <a href="#skill-showcase" className="hero-lab">Explore skills <span aria-hidden>↓</span></a>
          </div>
        </div>
        <HeroArtwork />
      </div>
      <div className="shell hero-footer">
        <p>{profile.location.city}, {profile.location.country}<span aria-hidden> / </span>{profile.availability}</p>
        <a href={profile.resumePath} download>Download résumé <span aria-hidden>↗</span></a>
      </div>
    </section>
  );
}
