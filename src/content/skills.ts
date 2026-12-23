import type { Source } from "./profile";

/**
 * Skills used professionally, each linked to project evidence.
 * `projects: []` means the skill is listed on the résumé but not tied to a specific
 * public project — shown honestly as "listed skill" rather than inventing evidence.
 */
export type Skill = {
  name: string;
  category: SkillCategory;
  projects: string[];
  source: Source | "archive";
  terms?: readonly string[];
};

export const skillCategories = [
  "AI & LLM",
  "Retrieval & search",
  "Machine learning & CV",
  "Backend & APIs",
  "Data & databases",
  "Cloud & delivery",
] as const;
export type SkillCategory = (typeof skillCategories)[number];

export const skills: Skill[] = [
  // AI & LLM
  { name: "LLM orchestration", category: "AI & LLM", projects: ["home-service-agents", "learning-document-pipeline"], source: "both", terms: ["large language models", "generative AI", "GenAI", "multi-LLM orchestration", "model routing", "LLM-powered applications"] },
  { name: "Agentic workflows", category: "AI & LLM", projects: ["home-service-agents"], source: "both", terms: ["AI agents", "agentic AI", "stateful agents"] },
  { name: "Tool / function calling", category: "AI & LLM", projects: ["home-service-agents"], source: "both", terms: ["tool calling", "function calling", "tool use"] },
  { name: "AI guardrails", category: "AI & LLM", projects: ["home-service-agents"], source: "both", terms: ["safe tool execution", "action authorization", "human-in-the-loop", "schema validation"] },
  { name: "Context management", category: "AI & LLM", projects: ["home-service-agents", "telematics-rag"], source: "both", terms: ["context engineering", "token budgeting", "conversation context"] },
  { name: "Prompt engineering", category: "AI & LLM", projects: ["learning-document-pipeline", "analytics-report-engine"], source: "both" },
  { name: "Multimodal AI", category: "AI & LLM", projects: ["home-service-agents", "learning-document-pipeline"], source: "detailed" },
  { name: "Speech-to-text / text-to-speech", category: "AI & LLM", projects: ["home-service-agents"], source: "both" },
  { name: "Multi-provider LLM fallback", category: "AI & LLM", projects: ["learning-document-pipeline"], source: "both" },
  { name: "OpenAI", category: "AI & LLM", projects: ["home-service-agents", "learning-document-pipeline", "telematics-rag"], source: "both" },
  { name: "Anthropic Claude", category: "AI & LLM", projects: ["learning-document-pipeline"], source: "both" },
  { name: "Google Gemini", category: "AI & LLM", projects: ["learning-document-pipeline"], source: "both" },
  { name: "Deepgram", category: "AI & LLM", projects: ["home-service-agents"], source: "both" },
  { name: "LangGraph", category: "AI & LLM", projects: [], source: "current" },
  { name: "Token / cost optimisation", category: "AI & LLM", projects: ["home-service-agents", "telematics-rag"], source: "detailed" },
  { name: "Intent classification", category: "AI & LLM", projects: ["home-service-agents"], source: "both", terms: ["intent detection", "intent routing"] },
  { name: "Conversation memory", category: "AI & LLM", projects: ["home-service-agents", "telematics-rag"], source: "both", terms: ["session state", "stateful conversation", "TTL", "concurrency"] },
  // Retrieval
  { name: "RAG", category: "Retrieval & search", projects: ["learning-document-pipeline", "telematics-rag"], source: "both", terms: ["retrieval-augmented generation", "retrieval augmented generation", "grounded answers"] },
  { name: "Embeddings", category: "Retrieval & search", projects: ["learning-document-pipeline", "telematics-rag"], source: "both" },
  { name: "Hybrid retrieval", category: "Retrieval & search", projects: ["learning-document-pipeline"], source: "both", terms: ["hybrid search", "semantic search", "keyword search", "retrieval pipeline"] },
  { name: "Semantic search", category: "Retrieval & search", projects: ["learning-document-pipeline"], source: "both" },
  { name: "Weaviate", category: "Retrieval & search", projects: ["learning-document-pipeline"], source: "both", terms: ["vector database", "vector search"] },
  { name: "OCR", category: "Retrieval & search", projects: ["learning-document-pipeline"], source: "detailed", terms: ["optical character recognition", "document intelligence", "document extraction"] },
  { name: "Web scraping", category: "Retrieval & search", projects: ["telematics-rag", "documentation-indexing"], source: "detailed" },
  { name: "FAISS vector indexing", category: "Retrieval & search", projects: ["protocol-document-matching"], source: "archive", terms: ["vector search", "inner product", "similarity index"] },
  { name: "Sentence Transformers", category: "Retrieval & search", projects: ["protocol-document-matching"], source: "archive", terms: ["sentence embeddings", "semantic document matching"] },
  { name: "PDF text extraction", category: "Retrieval & search", projects: ["protocol-document-matching", "learning-document-pipeline"], source: "archive" },
  { name: "Document chunking", category: "Retrieval & search", projects: ["telematics-rag"], source: "detailed", terms: ["document ingestion", "retrieval pipeline"] },
  { name: "Cosine similarity", category: "Retrieval & search", projects: ["learning-document-pipeline", "telematics-rag"], source: "detailed" },
  { name: "Metadata filtering", category: "Retrieval & search", projects: ["learning-document-pipeline"], source: "detailed" },
  { name: "Fuzzy matching", category: "Retrieval & search", projects: ["telematics-rag"], source: "detailed", terms: ["entity resolution", "fuzzy search"] },
  // ML & CV
  { name: "PyTorch", category: "Machine learning & CV", projects: ["floorplan-cv"], source: "both" },
  { name: "YOLOv8", category: "Machine learning & CV", projects: ["floorplan-cv"], source: "both", terms: ["YOLOv8x", "object detection", "wall detection", "computer vision", "deep learning"] },
  { name: "OpenCV", category: "Machine learning & CV", projects: ["floorplan-cv", "indoor-positioning"], source: "both" },
  { name: "CUDA / mixed precision", category: "Machine learning & CV", projects: ["floorplan-cv"], source: "detailed", terms: ["mixed-precision training"] },
  { name: "scikit-learn", category: "Machine learning & CV", projects: ["analytics-report-engine", "telematics-rag", "engine-health", "gps-stop-detection"], source: "both", terms: ["machine learning"] },
  { name: "DBSCAN density clustering", category: "Machine learning & CV", projects: ["gps-stop-detection"], source: "archive", terms: ["density-based clustering", "GPS stop detection", "noise points"] },
  { name: "Clustering (KMeans)", category: "Machine learning & CV", projects: ["engine-health"], source: "detailed" },
  { name: "Anomaly detection", category: "Machine learning & CV", projects: ["fuel-anomaly", "analytics-report-engine"], source: "both" },
  { name: "Facial recognition", category: "Machine learning & CV", projects: ["driver-id"], source: "detailed" },
  { name: "Object detection evaluation", category: "Machine learning & CV", projects: ["floorplan-cv"], source: "both", terms: ["model evaluation", "precision", "recall", "mAP", "intersection over union", "IoU"] },
  { name: "Data augmentation", category: "Machine learning & CV", projects: ["floorplan-cv"], source: "detailed", terms: ["Mosaic", "MixUp", "HSV jitter"] },
  { name: "AdamW optimisation", category: "Machine learning & CV", projects: ["floorplan-cv"], source: "detailed", terms: ["AdamW optimizer", "weight decay"] },
  // Backend
  { name: "Python", category: "Backend & APIs", projects: ["home-service-agents", "learning-document-pipeline", "analytics-report-engine", "telematics-rag", "floorplan-cv", "gps-stop-detection", "protocol-document-matching", "documentation-indexing", "device-inventory-export", "report-insight-publishing", "fleet-billing-exports", "issue-worklog-reporting", "developer-activity-exports", "repository-migration", "repository-structure-inventory"], source: "both" },
  { name: "FastAPI", category: "Backend & APIs", projects: ["home-service-agents", "learning-document-pipeline", "analytics-report-engine", "telematics-rag", "floorplan-cv", "gps-stop-detection", "protocol-document-matching", "report-insight-publishing"], source: "both" },
  { name: "Concurrent data collection", category: "Backend & APIs", projects: ["documentation-indexing", "telematics-rag"], source: "archive", terms: ["parallel fetching", "thread pool"] },
  { name: "Filesystem traversal", category: "Backend & APIs", projects: ["repository-structure-inventory"], source: "archive" },
  { name: "Pydantic", category: "Backend & APIs", projects: ["home-service-agents"], source: "both" },
  { name: "REST / OpenAPI", category: "Backend & APIs", projects: ["learning-document-pipeline"], source: "both" },
  { name: "Webhooks", category: "Backend & APIs", projects: ["home-service-agents"], source: "both" },
  { name: "JWT auth", category: "Backend & APIs", projects: ["learning-document-pipeline"], source: "both" },
  { name: "Celery", category: "Backend & APIs", projects: ["learning-document-pipeline"], source: "both" },
  { name: "Redis", category: "Backend & APIs", projects: ["learning-document-pipeline"], source: "both" },
  { name: "Pytest", category: "Backend & APIs", projects: ["home-service-agents"], source: "both" },
  { name: "Idempotency & deduplication", category: "Backend & APIs", projects: ["home-service-agents"], source: "both" },
  { name: "Deterministic state machines", category: "Backend & APIs", projects: ["home-service-agents"], source: "both", terms: ["state transitions", "finite state machines"] },
  { name: "Schema validation", category: "Backend & APIs", projects: ["home-service-agents"], source: "both", terms: ["typed tool arguments", "structured outputs"] },
  { name: "Retries & backoff", category: "Backend & APIs", projects: ["learning-document-pipeline"], source: "detailed", terms: ["rate limits", "quota handling", "recovery"] },
  // Data
  { name: "Pandas", category: "Data & databases", projects: ["analytics-report-engine", "gps-stop-detection", "issue-worklog-reporting"], source: "both" },
  { name: "NumPy / SciPy", category: "Data & databases", projects: ["analytics-report-engine"], source: "both" },
  { name: "Statistics & time-series", category: "Data & databases", projects: ["analytics-report-engine", "fuel-anomaly"], source: "detailed" },
  { name: "Geospatial computation", category: "Data & databases", projects: ["analytics-report-engine", "telematics-rag"], source: "detailed" },
  { name: "MySQL / MariaDB", category: "Data & databases", projects: ["home-service-agents", "analytics-report-engine", "fleet-billing-exports", "protocol-document-matching"], source: "both" },
  { name: "MongoDB", category: "Data & databases", projects: ["analytics-report-engine", "report-insight-publishing"], source: "both" },
  { name: "Apache Cassandra", category: "Data & databases", projects: ["telematics-rag", "device-inventory-export"], source: "both" },
  { name: "CSV automation", category: "Data & databases", projects: ["device-inventory-export", "fleet-billing-exports", "issue-worklog-reporting", "developer-activity-exports", "repository-migration"], source: "archive", terms: ["structured exports", "data reconciliation"] },
  { name: "Partitioned data and deduplication", category: "Data & databases", projects: ["device-inventory-export"], source: "archive", terms: ["distinct identifiers", "daily partitions", "data management"] },
  { name: "Matplotlib reporting", category: "Data & databases", projects: ["issue-worklog-reporting"], source: "archive", terms: ["data visualization", "comparison charts"] },
  { name: "HTML report rendering", category: "Data & databases", projects: ["report-insight-publishing", "analytics-report-engine"], source: "archive" },
  { name: "Multi-tenant data design", category: "Data & databases", projects: ["learning-document-pipeline"], source: "detailed" },
  { name: "Telemetry parsing", category: "Data & databases", projects: ["telematics-rag"], source: "detailed", terms: ["device data", "error-code decoding", "time series"] },
  { name: "Typed report DSL", category: "Data & databases", projects: ["analytics-report-engine"], source: "detailed", terms: ["formula engine", "JSON DSL", "DSL design", "type detection"] },
  // Cloud
  { name: "Docker", category: "Cloud & delivery", projects: ["home-service-agents", "learning-document-pipeline"], source: "both" },
  { name: "AWS S3 / EKS", category: "Cloud & delivery", projects: ["learning-document-pipeline"], source: "both" },
  { name: "Git mirroring and Git LFS", category: "Cloud & delivery", projects: ["repository-migration"], source: "archive", terms: ["repository migration", "large file storage", "git refs"] },
];

/** Technologies used to build THIS portfolio — kept separate from professional experience. */
export const portfolioStack = [
  "Next.js (App Router)",
  "React",
  "TypeScript (strict)",
  "Tailwind CSS",
  "Canvas 2D and CSS scroll-driven animation",
  "Browser-based agent runtime simulation",
  "Manrope and JetBrains Mono",
  "d3-force",
  "MDX",
  "Vitest",
  "Playwright + axe-core",
] as const;
