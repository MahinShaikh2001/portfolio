import { archiveProjects } from "./archive-projects";

/**
 * Interactive lab registry. `mode` is shown to visitors on every experiment:
 *  - "computed"    → real calculation runs in your browser (e.g. KMeans, z-scores, BM25)
 *  - "simulated"   → an educational simulation of a real system's behaviour, with synthetic data
 *  - "precomputed" → fixed example outputs, clearly not live model inference
 */
export type LabMode = "computed" | "simulated" | "precomputed";

export type LabExperiment = {
  slug: string;
  name: string;
  area: "Agentic AI" | "Retrieval" | "LLM systems" | "Documents" | "Voice" | "Machine learning" | "Computer vision" | "Data" | "Reliability" | "Telematics";
  modes: LabMode[];
  summary: string;
  explains: string;
  projects: string[];
  limitations: string;
};

export const labModeLabel: Record<LabMode, string> = {
  computed: "Real computation in your browser",
  simulated: "Educational simulation with synthetic data",
  precomputed: "Precomputed example",
};

export const experiments: LabExperiment[] = [
  {
    slug: "engineering-workbench",
    name: "Engineering utilities workbench",
    area: "Data",
    modes: ["computed"],
    summary: "Cluster GPS traces, index sample documentation, reconcile device inventories, render reports and explore developer tools on synthetic data.",
    explains: "How the underlying algorithms and reporting steps work on small, inspectable inputs.",
    projects: archiveProjects.map(({ slug }) => slug),
    limitations: "Generated fixtures only. Document ranking is lexical, and the repository exercises compare mock inventories without accessing external systems or local files.",
  },
  {
    slug: "repair-workflow",
    name: "Repair job workflow",
    area: "Agentic AI",
    modes: ["computed", "simulated"],
    summary: "Post a sample repair, inspect provider eligibility, choose a quote, confirm a visit and issue its invoice. Play the walkthrough or make each decision yourself.",
    explains: "How confirmed job posting, dispatch eligibility, offer selection and appointment confirmation operate as distinct steps.",
    projects: ["home-service-agents"],
    limitations: "Local state-machine simulation with a fictional job. No WhatsApp account, LLM, payment or live service is contacted.",
  },
  {
    slug: "agentic-simulator",
    name: "Agentic action simulator",
    area: "Agentic AI",
    modes: ["computed", "simulated"],
    summary: "Watch a request move through intent, context, tool selection, argument validation, authorization and execution — including controlled failures.",
    explains: "Why an agent that proposes actions should not be the same thing that is allowed to execute them.",
    projects: ["home-service-agents"],
    limitations: "Intent detection uses local rules, not an LLM. Validation, authorization and state checks are real code running on synthetic invoices.",
  },
  {
    slug: "rag-playground",
    name: "RAG playground",
    area: "Retrieval",
    modes: ["computed"],
    summary: "Chunk a fictional knowledge base, rank passages with BM25 or TF-IDF cosine similarity, inspect scores and assemble a cited context.",
    explains: "How chunking and ranking decide what a model gets to see.",
    projects: ["learning-document-pipeline", "telematics-rag"],
    limitations: "Ranking is lexical (BM25 / TF-IDF), not neural embeddings, and is labelled as such. The final answer is extractive, not generated.",
  },
  {
    slug: "llm-orchestration",
    name: "LLM provider fallback",
    area: "LLM systems",
    modes: ["simulated"],
    summary: "Toggle provider outages, quota errors and rate limits and watch retries, backoff and fallback routing decide where each request lands.",
    explains: "How a multi-provider abstraction turns provider failures into degraded service instead of failed jobs.",
    projects: ["learning-document-pipeline"],
    limitations: "No real provider is called. Failure behaviour is simulated; the retry/fallback policy is real code.",
  },
  {
    slug: "document-intelligence",
    name: "Document intelligence pipeline",
    area: "Documents",
    modes: ["computed", "simulated"],
    summary: "Open a local text file or pick a synthetic resource and follow extraction, metadata, curriculum coverage, indexing and search.",
    explains: "Why heterogeneous inputs need one normalised contract before enrichment.",
    projects: ["learning-document-pipeline"],
    limitations: "Plain-text files are processed for real (stats, keywords, extractive summary). Binary formats use synthetic sample content.",
  },
  {
    slug: "voice-pipeline",
    name: "Voice pipeline",
    area: "Voice",
    modes: ["computed", "simulated"],
    summary: "See a live waveform, transcribe with your browser's speech recognition where supported, route the text, and hear a synthesised reply.",
    explains: "The speech-to-text → reasoning → text-to-speech loop behind voice-note assistants.",
    projects: ["home-service-agents"],
    limitations: "Uses browser speech APIs, not Deepgram. The microphone is only used after you allow it, and nothing is recorded or uploaded by this site. In some browsers (e.g. Chrome) speech recognition itself is processed by the browser vendor's online service.",
  },
  {
    slug: "kmeans",
    name: "KMeans clustering",
    area: "Machine learning",
    modes: ["computed"],
    summary: "Run real KMeans step by step on synthetic engine readings: choose k, initialisation and watch centroids converge.",
    explains: "How clustering separates normal operating patterns from unusual ones.",
    projects: ["engine-health"],
    limitations: "Synthetic two-dimensional data for visual clarity.",
  },
  {
    slug: "vehicle-twin",
    name: "Vehicle digital twin",
    area: "Telematics",
    modes: ["simulated"],
    summary: "A procedural vehicle with synthetic telemetry — speed, RPM, coolant, fuel — and diagnostic events you can trigger.",
    explains: "How raw device readings become diagnostic context for an assistant.",
    projects: ["telematics-rag", "engine-health"],
    limitations: "Entirely synthetic. No real vehicle or customer data.",
  },
  {
    slug: "floorplan-vision",
    name: "Live floor-plan wall detection",
    area: "Computer vision",
    modes: ["precomputed", "computed"],
    summary: "Run a live wall scan on a synthetic raster, adjust detection thresholds, compare precision and recall, and preview training augmentations.",
    explains: "How dark-run detection identifies walls and how a separate object-detection evaluation measures precision and recall.",
    projects: ["floorplan-cv"],
    limitations: "The classical scan is computed locally. The object-detection metrics view uses precomputed examples and synthetic ground truth.",
  },
  {
    slug: "feature-matching",
    name: "Synthetic feature matching",
    area: "Computer vision",
    modes: ["computed"],
    summary: "Compare generated numeric vectors and adjust a confidence threshold while the browser calculates cosine similarity.",
    explains: "Why a similarity score and a match decision are separate steps in a feature-matching pipeline.",
    projects: ["driver-id"],
    limitations: "Only generated numbers are compared. There is no camera, image upload, face data, or identification of people.",
  },
  {
    slug: "hog-features",
    name: "HOG feature extraction",
    area: "Computer vision",
    modes: ["computed"],
    summary: "Build a Histogram of Oriented Gradients (HOG) from synthetic edges. Rotate the patterns and watch orientation votes and block-normalised features update in the browser.",
    explains: "How classical computer vision describes local edge structure, and why gradient normalisation limits the effect of contrast.",
    projects: [],
    limitations: "An educational feature-extraction demo using synthetic patterns. It does not run an object detector or use production project data.",
  },
  {
    slug: "indoor-positioning",
    name: "Router placement heatmap",
    area: "Computer vision",
    modes: ["computed"],
    summary: "Drag routers, switch between reference and detected walls, then inspect coverage and estimate a probe position from three readings.",
    explains: "How the extracted walls affect coverage, router placement and position estimates.",
    projects: ["indoor-positioning", "floorplan-cv"],
    limitations: "The lab uses a simplified path-loss model, fixed per-wall loss and simulated signal readings. It does not measure radio signals from real devices.",
  },
  {
    slug: "fuel-anomaly",
    name: "Fuel anomaly detection",
    area: "Machine learning",
    modes: ["computed"],
    summary: "Synthetic fuel-level time series with refuels, consumption and theft-like drops. Adjust a rolling z-score threshold and see what gets flagged.",
    explains: "How threshold choice trades false alarms against missed events.",
    projects: ["fuel-anomaly"],
    limitations: "Synthetic data and a single statistical method for clarity.",
  },
  {
    slug: "fuel-calibration",
    name: "Fuel sensor calibration",
    area: "Telematics",
    modes: ["computed"],
    summary: "Adjust a sensor reading and compare calibrated fuel volume against a straight-line estimate.",
    explains: "How interpolation between reference readings maps sensor output to litres.",
    projects: ["fuel-sensor-calibration"],
    limitations: "Uses fictional measurement tables and tank shapes. No telematics device or production calibration data is used.",
  },
  {
    slug: "shortest-route",
    name: "Shortest route planner",
    area: "Telematics",
    modes: ["computed"],
    summary: "Pick two locations, compare distance and travel time, and close a road to watch the route recalculate.",
    explains: "How changing weights or available edges affects a shortest-path search.",
    projects: ["shortest-route-planning"],
    limitations: "The example uses Dijkstra’s algorithm on a small fictional road graph with fixed costs.",
  },
  {
    slug: "analytics-builder",
    name: "No-code analytics builder",
    area: "Data",
    modes: ["computed"],
    summary: "Pick a dataset, see detected field types, compose formulas from a small operation library and get computed results plus a JSON report definition.",
    explains: "How a report DSL, type detection and a formula engine fit together.",
    projects: ["analytics-report-engine"],
    limitations: "A dozen representative operations, not the production engine's ~60.",
  },
  {
    slug: "reliability-inspector",
    name: "AI reliability inspector",
    area: "Reliability",
    modes: ["computed"],
    summary: "Fire duplicate webhooks, malformed tool calls, unauthorized actions and flaky dependencies at a tiny local runtime and inspect what each guard did.",
    explains: "Idempotency, deduplication, schema validation, authorization and retries — the unglamorous parts that make AI systems safe.",
    projects: ["home-service-agents"],
    limitations: "A miniature in-browser runtime with synthetic events.",
  },
];

export function getExperiment(slug: string) {
  return experiments.find((e) => e.slug === slug);
}
