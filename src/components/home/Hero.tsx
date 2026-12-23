import { profile } from "@/content/profile";
import { allProjects } from "@/content/projects";
import { skills } from "@/content/skills";
import { HeroArtwork } from "./HeroArtwork";

const coreExpertise = ["Agentic AI", "Large language models", "RAG & hybrid retrieval", "Machine learning", "Deep learning", "Computer vision", "Python / FastAPI", "Multimodal AI", "Data engineering"];

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="hero editorial-hero" data-theme="dark">
      <div className="hero-field" aria-hidden="true"><i /><i /><i /><i /></div>
      <div className="shell hero-content">
        <div className="hero-copy">
          <p className="hero-role">{profile.availability}</p>
          <h1 id="hero-title" className="hero-headline">{profile.name}</h1>
          <p className="hero-statement">AI &amp; ML <span>Engineer<span className="hero-title-dot">.</span></span></p>
          <p className="hero-summary">I build intelligent systems that learn, reason and act, from LLM-powered agents and computer vision to scalable Python APIs and data pipelines.</p>
          <div className="hero-actions">
            <a href="#work" className="hero-primary">View case studies <span aria-hidden>↓</span></a>
            <a href="#demo" className="hero-lab">Explore sample demos <span aria-hidden>↓</span></a>
            <a href="#skill-showcase" className="hero-lab">Explore skills <span aria-hidden>↓</span></a>
          </div>
        </div>
        <HeroArtwork />
      </div>
      <div className="shell hero-capabilities">
        <div><strong>{profile.experienceLabel.replace(" years", "")}</strong><span>Years in AI/ML engineering</span></div>
        <div><strong>{allProjects.length}</strong><span>Projects & contributions</span></div>
        <div><strong>{skills.length}+</strong><span>Technical skills</span></div>
        <div className="hero-credentials"><p>{profile.location.city}, {profile.location.region}, {profile.location.country}</p><a href={profile.resumePath} download>Download résumé <span aria-hidden>↗</span></a></div>
      </div>
      <div className="expertise-ribbon" role="group" aria-label="Core technical expertise">
        <div className="expertise-ribbon-track">
          <ul>{coreExpertise.map((term) => <li key={term}>{term}</li>)}</ul>
          <ul aria-hidden="true">{coreExpertise.map((term) => <li key={term}>{term}</li>)}</ul>
        </div>
      </div>
    </section>
  );
}
