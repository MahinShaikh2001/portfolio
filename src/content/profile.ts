/**
 * Single source of truth for personal and professional identity.
 *
 * Evidence sources (kept privately, never shipped):
 *  - "current"  → current official résumé (Dec 2026). Wins on identity, location, dates, title.
 *  - "detailed" → older detailed résumé, used ONLY as a reference for technical depth.
 *
 * The phone number is deliberately absent. Do not add it here.
 */

export type Source = "current" | "detailed" | "both";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const profile = {
  name: "Mohamad Mahin Shaikh",
  shortName: "Mahin",
  title: "AI & ML Engineer",
  subtitle: "Machine learning · Generative AI · Python / FastAPI",
  location: { city: "Bilimora", region: "Gujarat", country: "India", countryCode: "IN" },
  availability: "Open to remote roles",
  availabilityLong:
    "Based in Bilimora, Gujarat, India, and open to fully remote AI/ML, Generative AI and AI engineering roles.",
  experienceYears: 3,
  experienceLabel: "3+ years",
  email: "mohamadmahinshaikh@gmail.com",
  linkedin: "https://www.linkedin.com/in/mohamad-mahin-shaikh-a3b837268",
  resumePath: "/resume/Mohamad-Mahin-Shaikh-Resume.pdf",
  languages: [
    { name: "English", level: "Fluent" },
    { name: "Hindi", level: "Native" },
    { name: "Gujarati", level: "Native" },
  ],
  headline: "Building AI systems that learn, reason and act.",
  summary:
    "AI/ML engineer with 3+ years of experience building production-oriented LLM applications, agentic workflows and Python backend services. I have delivered WhatsApp AI assistants, multi-provider document intelligence, RAG systems and applied computer vision, with a focus on safe tool execution, retrieval, asynchronous processing and API reliability.",
  summarySource: "current" as Source,
  seoDescription:
    "AI & ML engineer in Bilimora, Gujarat, India. Explore machine learning, deep learning, computer vision, agentic AI, RAG, document intelligence and Python/FastAPI case studies.",
} as const;

export const education = [
  {
    degree: "Master of Computer Applications (MCA)",
    paired: "Bachelor of Computer Applications (BCA)",
    institution: "Uka Tarsadia University",
    place: "Gujarat, India",
    start: 2019,
    end: 2024,
    cgpa: "7.8",
    source: "both" as Source,
  },
] as const;

export const pillars = [
  {
    id: "genai",
    name: "Generative & agentic AI",
    line: "Assistants that plan actions, call tools and stay inside guardrails.",
    detail:
      "LLM orchestration, intent recognition, state-scoped tool allowlists, schema-validated actions, context budgeting, multi-provider fallback and retrieval-augmented generation.",
    projects: ["home-service-agents", "learning-document-pipeline", "telematics-rag"],
  },
  {
    id: "ml-cv",
    name: "Machine learning & computer vision",
    line: "Models trained, measured and exposed through APIs.",
    detail:
      "YOLOv8 training on custom-annotated data, augmentation strategy, evaluation by mAP, precision and recall, clustering for health monitoring and statistical anomaly detection.",
    projects: ["floorplan-cv", "engine-health", "fuel-anomaly", "driver-id"],
  },
  {
    id: "systems",
    name: "AI systems & backend engineering",
    line: "The plumbing that makes model output dependable.",
    detail:
      "FastAPI services, webhooks, idempotency, deduplication, Celery/Redis job orchestration, JWT-secured APIs, Docker and AWS S3/EKS deployment, and test suites that catch regressions.",
    projects: ["home-service-agents", "learning-document-pipeline"],
  },
  {
    id: "data",
    name: "Data intelligence & automation",
    line: "Turning raw operational data into decisions.",
    detail:
      "A JSON report DSL, a formula engine of about 60 operations, geospatial and time-window analytics, telemetry parsing and structured executive insight generation.",
    projects: ["analytics-report-engine", "telematics-rag", "indoor-positioning"],
  },
] as const;

export type PillarId = (typeof pillars)[number]["id"];
