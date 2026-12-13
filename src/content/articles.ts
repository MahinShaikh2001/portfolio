/**
 * Engineering writing. `status` is shown publicly: "draft" articles are clearly
 * marked as working notes, not finished publications.
 */
export type ArticleMeta = {
  slug: string;
  title: string;
  description: string;
  status: "published" | "draft";
  date: string; // ISO
  topics: string[];
  related: string[]; // project slugs
};

export const articles: ArticleMeta[] = [
  {
    slug: "agents-propose-systems-dispose",
    title: "Agents propose, systems dispose",
    description: "Why an LLM that plans actions should never be the component that is allowed to execute them — and what to put in between.",
    status: "published",
    date: "2026-12-01",
    topics: ["Agent reliability", "Guardrails", "Tool calling"],
    related: ["home-service-agents"],
  },
  {
    slug: "context-is-a-budget",
    title: "Context is a budget, not a transcript",
    description: "Token-aware context management for long conversations: what to keep, what to summarise into state, and what to drop.",
    status: "published",
    date: "2026-11-20",
    topics: ["Context management", "LLM cost"],
    related: ["home-service-agents", "telematics-rag"],
  },
  {
    slug: "hybrid-retrieval-in-practice",
    title: "Hybrid retrieval in practice",
    description: "When vector search loses to keywords, and how semantic, keyword and metadata search complement each other in document intelligence.",
    status: "published",
    date: "2026-11-08",
    topics: ["RAG", "Retrieval", "Document intelligence"],
    related: ["learning-document-pipeline", "telematics-rag"],
  },
  {
    slug: "async-pipelines-for-llm-work",
    title: "Asynchronous pipelines for LLM work",
    description: "Notes on Celery/Redis job orchestration, progress reporting and provider fallback for long-running document processing.",
    status: "draft",
    date: "2026-12-05",
    topics: ["Asynchronous systems", "LLM orchestration"],
    related: ["learning-document-pipeline"],
  },
  {
    slug: "reading-a-detector-honestly",
    title: "Reading a detector honestly",
    description: "What mAP@50, precision and recall do — and don't — tell you about a small custom YOLO model.",
    status: "draft",
    date: "2026-12-07",
    topics: ["Computer vision", "Model evaluation"],
    related: ["floorplan-cv"],
  },
];

export function getArticle(slug: string) {
  return articles.find((a) => a.slug === slug);
}
