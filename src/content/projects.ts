import type { PillarId, Source } from "./profile";
import { archiveContributions } from "./archive-projects";

export type ProjectDemoLink = { slug: string; label: string; section?: string };

export function projectDemoHref({ slug, section }: ProjectDemoLink): string {
  return section ? `/lab/${slug}#${section}` : `/lab/${slug}`;
}

/** Simplified, public-safe architecture. Never a copy of an internal diagram. */
export type ArchNode = {
  id: string;
  label: string;
  kind: "actor" | "edge" | "service" | "model" | "store" | "queue" | "output";
  /** Grid position (column, row) used by the diagram renderer. */
  x: number;
  y: number;
  role: string;
  inputs?: string;
  outputs?: string;
  tech?: string[];
  reliability?: string;
};
export type ArchEdge = { from: string; to: string; label?: string };

export type Metric = { label: string; value: string; note: string; source: Source };

export type Flagship = {
  slug: string;
  kind: "flagship";
  name: string;
  tagline: string;
  company: "Impero" | "Uffizio";
  period: string;
  pillars: PillarId[];
  domains: string[];
  tech: string[];
  problem: string;
  contributions: string[];
  implementation: { title: string; body: string }[];
  challenges: { title: string; body: string }[];
  decisions: { decision: string; tradeoff: string }[];
  reliability: string[];
  results: string[];
  metrics: Metric[];
  skills: string[];
  architecture: { caption: string; nodes: ArchNode[]; edges: ArchEdge[] };
  labLinks: ProjectDemoLink[];
  teamNote: string;
  source: Source;
};

export type Contribution = {
  slug: string;
  kind: "contribution";
  name: string;
  tagline: string;
  company: "Uffizio";
  pillars: PillarId[];
  domains: string[];
  tech: string[];
  summary: string;
  labLinks: ProjectDemoLink[];
  classification?: "Prototype" | "Engineering utility" | "Project component" | "Project overview";
  technicalNotes?: readonly string[];
  source: Source | "archive" | "reported";
};

export const flagships: Flagship[] = [
  {
    slug: "home-service-agents",
    kind: "flagship",
    name: "Messaging Agents for Home Services",
    tagline: "Two messaging assistants take a property repair from job posting through provider matching, quote selection, confirmed booking and invoicing.",
    company: "Impero",
    period: "Dec 2025 – present",
    pillars: ["genai", "systems"],
    domains: ["Agentic AI", "Conversational AI", "Voice AI", "Backend"],
    tech: [
      "Python",
      "FastAPI",
      "OpenAI GPT APIs",
      "Deepgram",
      "MySQL / MariaDB",
      "WhatsApp Cloud API",
      "Pydantic",
      "Pytest",
      "Docker",
    ],
    problem:
      "A home-services marketplace needs homeowners and tradespeople to do real business — describe jobs, onboard, quote, book, complete — entirely inside WhatsApp. Free-form chat is natural for people but dangerous for a system of record: an LLM that can write to the database without limits can corrupt state, double-book or leak data.",
    contributions: [
      "Built a shared messaging runtime for two role-specific assistants, one for homeowners and one for tradespeople. A single webhook routes each event to the receiving assistant.",
      "Combined LLM intent classification, semantic job intake, multimodal understanding and reply planning with deterministic state machines.",
      "Designed guardrails from state-specific action registries and allowlisted database operations, so the model plans actions without arbitrary SQL or unsafe mutation of sensitive fields.",
      "Implemented token-aware context budgeting, history trimming, webhook and outbound deduplication, idempotent business actions and MySQL-backed session/state persistence.",
      "Integrated voice-note workflows with Deepgram speech-to-text and text-to-speech for transcription and spoken replies.",
    ],
    implementation: [
      {
        title: "Job posting and dispatch",
        body: "Intake gathers a property, description, trade category, urgency and attachments. The confirmed post writes the job alongside an outbox event. Dispatch checks provider category, availability, radius and verification before issuing offers.",
      },
      {
        title: "Quoting, scheduling and completion",
        body: "The system tracks provider offers and quotes before a homeowner selects one. A separate booking proposal can be accepted, changed or withdrawn. Completion, unresolved snags and disputes have distinct handling paths.",
      },
      {
        title: "Documents and property records",
        body: "Quote, invoice and warranty workflows retain issued versions. Invoice preparation can use the awarded quote, while delivery and private document access check the relevant job and recipient. The same application supports onboarding, verification and homeowner property records.",
      },
      {
        title: "One webhook, two agents",
        body: "Both assistants share a single webhook runtime. The destination account determines which assistant handles the event. Each role has its own conversation flows and permissions while sharing transport, persistence and safety checks.",
      },
      {
        title: "Hybrid control: state machine + LLM",
        body: "Deterministic state machines own the conversation's position in a business flow. The LLM interprets what the person means — intent, job details, media — and proposes the next reply and action. The state machine decides whether that action is legal right now.",
      },
      {
        title: "Actions, not SQL",
        body: "Every state exposes a registry of allowed actions with typed, schema-validated arguments. The model chooses from that list; it never writes queries. Sensitive fields are outside any action's reach.",
      },
      {
        title: "Context as a budget",
        body: "Conversation history is trimmed against a token budget so prompts stay within limits and cost stays predictable, while the persisted state keeps the facts that matter.",
      },
      {
        title: "Voice notes",
        body: "Inbound voice notes are transcribed with Deepgram and enter the same pipeline as text; replies can be synthesised back to audio.",
      },
      {
        title: "Homeowner and trade journeys",
        body: "The homeowner assistant handles intake, job follow-up, property records and home-check reminders. The trade assistant handles registration, job offers, quotes, completion paperwork, invoices and payment records. The saved job record connects those workflows.",
      },
      {
        title: "Structured confirmations and document workflows",
        body: "The V2 implementation handles interactive WhatsApp replies alongside typed messages. It tracks quote and invoice issuance, job progress and document delivery as explicit steps, so a follow-up message can resume the right workflow.",
      },
    ],
    challenges: [
      {
        title: "At-least-once delivery",
        body: "Messaging webhooks can deliver the same event more than once, and retries on the outbound side can repeat messages. Without care, a duplicate could repeat a business action.",
      },
      {
        title: "Model freedom vs. business safety",
        body: "The assistant must understand messy, informal language yet never take an action the current business state does not allow.",
      },
      {
        title: "Long conversations",
        body: "Marketplace flows span many turns and media. Naively replaying history grows prompts without bound.",
      },
    ],
    decisions: [
      {
        decision: "Allowlisted, state-scoped actions instead of model-generated queries.",
        tradeoff: "Adding a capability means adding an action and its schema — slower to extend, but every write path is reviewable and testable.",
      },
      {
        decision: "Deterministic state machine as the authority; LLM as interpreter and planner.",
        tradeoff: "Less open-ended than a fully autonomous agent, in exchange for predictable flows that can be regression-tested.",
      },
      {
        decision: "Idempotency and deduplication at both inbound and outbound edges.",
        tradeoff: "Extra bookkeeping per message, removing a whole class of duplicate-action bugs.",
      },
    ],
    reliability: [
      "Inbound webhook and outbound message deduplication",
      "Idempotent business actions",
      "Schema validation on every proposed action",
      "MySQL-backed session and state persistence",
      "Regression coverage for normal and emergency job flows, webhook delivery, job-state reconciliation and document issuance",
    ],
    results: [
      "A production WhatsApp runtime hosting two distinct LLM-powered assistants on one webhook.",
      "Business actions that are planned by an LLM but executed only through allowlisted, validated paths.",
      "Voice-note support that extends the assistants beyond text.",
    ],
    metrics: [
      { label: "Role-specific assistants", value: "2", note: "One for homeowners and one for tradespeople", source: "both" },
    ],
    skills: [
      "LLM orchestration",
      "Tool / function calling",
      "AI guardrails",
      "Context management",
      "Speech-to-text / text-to-speech",
      "FastAPI",
      "Webhooks",
      "Idempotency",
      "MySQL / MariaDB",
      "Pytest",
      "Pydantic",
      "Docker",
    ],
    architecture: {
      caption:
        "Simplified public view. Two assistants share one webhook runtime; the LLM proposes, the state machine and action registry decide.",
      nodes: [
        { id: "users", label: "WhatsApp users", kind: "actor", x: 0, y: 1, role: "Homeowners and tradespeople chatting, sending photos and voice notes.", outputs: "Messages, media, button replies" },
        { id: "meta", label: "WhatsApp Cloud API", kind: "edge", x: 1, y: 1, role: "Delivers inbound events to the webhook and sends outbound replies.", tech: ["Meta Graph API"] },
        { id: "webhook", label: "Shared webhook", kind: "service", x: 2, y: 1, role: "Single FastAPI entry point. Verifies, deduplicates and routes each event by destination account.", inputs: "Webhook events", outputs: "Event routed to the appropriate assistant", tech: ["FastAPI", "Pydantic"], reliability: "Inbound deduplication" },
        { id: "voice", label: "Speech layer", kind: "model", x: 2, y: 0, role: "Transcribes voice notes and synthesises audio replies.", tech: ["Deepgram STT", "Deepgram TTS"] },
        { id: "agents", label: "Role-specific assistants", kind: "service", x: 3, y: 1, role: "Role-specific assistant runtimes with their own flows and permissions.", inputs: "Routed event + session state", outputs: "Reply plan + proposed action" },
        { id: "llm", label: "LLM interpreter", kind: "model", x: 3, y: 0, role: "Intent classification, job intake, multimodal understanding and reply planning within a trimmed, token-budgeted context.", tech: ["OpenAI GPT APIs"] },
        { id: "fsm", label: "State machine", kind: "service", x: 4, y: 0, role: "Authoritative position of each conversation in its business flow.", reliability: "Rejects actions not legal in the current state" },
        { id: "registry", label: "Action registry", kind: "service", x: 4, y: 1, role: "State-scoped allowlist of typed actions with schema validation.", reliability: "No arbitrary SQL; sensitive fields unreachable; idempotent execution" },
        { id: "db", label: "MySQL / MariaDB", kind: "store", x: 5, y: 1, role: "Sessions, conversation state and marketplace records." },
        { id: "out", label: "Outbound sender", kind: "output", x: 4, y: 2, role: "Sends replies back through the Cloud API.", reliability: "Outbound deduplication" },
      ],
      edges: [
        { from: "users", to: "meta" },
        { from: "meta", to: "webhook", label: "event" },
        { from: "webhook", to: "voice", label: "voice note" },
        { from: "webhook", to: "agents", label: "by number" },
        { from: "agents", to: "llm", label: "context" },
        { from: "llm", to: "fsm", label: "proposal" },
        { from: "fsm", to: "registry", label: "allowed?" },
        { from: "registry", to: "db", label: "write" },
        { from: "agents", to: "out", label: "reply" },
        { from: "out", to: "meta" },
      ],
    },
    labLinks: [
      { slug: "repair-workflow", label: "Run a repair workflow" },
      { slug: "agentic-simulator", label: "Agentic action simulator" },
      { slug: "reliability-inspector", label: "Reliability inspector" },
      { slug: "voice-pipeline", label: "Voice pipeline" },
    ],
    teamNote:
      "Delivered as part of Impero’s engineering team. My contributions focus on the assistant runtime and guardrails. The source implementation supports the workflow descriptions and the test count describes the project’s suite.",
    source: "both",
  },
  {
    slug: "learning-document-pipeline",
    kind: "flagship",
    name: "Curriculum Document Intelligence",
    tagline: "A document pipeline that maps educational resources to curriculum topics",
    company: "Impero",
    period: "Dec 2025 – present",
    pillars: ["genai", "systems"],
    domains: ["Document Intelligence", "RAG / Retrieval", "Backend", "Multimodal AI"],
    tech: [
      "FastAPI",
      "OpenAI",
      "Anthropic Claude",
      "Google Gemini",
      "OCR",
      "Embeddings",
      "Weaviate",
      "Celery",
      "Redis",
      "AWS S3 / EKS",
      "Docker",
      "JWT",
    ],
    problem:
      "Educational resources arrive as PDFs, slides, spreadsheets and media. The workspace gives content teams a place to upload resources, inspect the extracted information and see how material maps to a curriculum. Bulk imports and slow enrichment jobs need progress reporting and recovery when a provider fails.",
    contributions: [
      "Built a GenAI document-intelligence API that turns documents and media into searchable resources with summaries, educational metadata and labels. The frontend exposes upload, document inspection, enrichment and background task views.",
      "Engineered a provider abstraction across OpenAI, Anthropic Claude and Google Gemini with retry and fallback handling for rate limits, quota failures and model errors.",
      "Designed semantic, keyword, hybrid and metadata search using embeddings, cosine similarity, vector-database integration and reusable per-client prompt templates.",
      "Scaled long-running processing with Celery and Redis, real-time progress tracking, JWT authentication, AWS storage/deployment and documented REST/OpenAPI interfaces.",
    ],
    implementation: [
      { title: "Format-aware ingestion", body: "Each file type takes its own extraction path — text layers, OCR for images and scans, and media handling for audio and video — before converging on a common representation for enrichment." },
      { title: "Provider abstraction", body: "Calls go through one interface over OpenAI, Claude and Gemini. Rate-limit, quota and model errors are classified; retryable failures back off, and persistent ones fall back to another provider." },
      { title: "Enrichment", body: "Extracted content is summarised, labelled and given structured metadata, using prompt templates that can differ per client to control behaviour in a multi-tenant setting." },
      { title: "Four ways to search", body: "Semantic search over embeddings, keyword search, a hybrid of both, and metadata filters — backed by vector-database integration (Weaviate)." },
      { title: "Asynchronous by design", body: "Long jobs run on Celery workers with Redis as the broker. Clients follow progress in real time instead of holding a request open." },
      { title: "File, URL and spreadsheet intake", body: "The front end can queue files and URL imports. The API also handles bulk educational metadata from spreadsheets and can map lists of resource URLs to curriculum strands." },
      { title: "Curriculum mapping and gap analysis", body: "The pipeline can attach chapter and page labels to curriculum strands. Gap analysis helps editors inspect coverage across topics and identify where the selected content needs further review." },
      { title: "Operators can inspect background work", body: "Task screens show progress and job state. The API supports pause, resume and cancellation where the task state permits it, giving operators a way to recover from interrupted batches." },
    ],
    challenges: [
      { title: "Heterogeneous inputs", body: "Seven formats with very different structure and failure modes need one consistent output contract." },
      { title: "Provider instability", body: "Rate limits and quota errors are routine at volume; the pipeline has to degrade gracefully rather than fail jobs." },
      { title: "Tenant-specific behaviour", body: "Different clients need different summarisation and labelling behaviour without forking the code." },
    ],
    decisions: [
      { decision: "Abstract LLM providers behind one interface with classified errors.", tradeoff: "Lowest-common-denominator features at the interface, in exchange for resilience and freedom to change providers." },
      { decision: "Offer hybrid retrieval, not only vector search.", tradeoff: "More ranking logic to maintain, but exact terms (codes, names) are not lost to embedding fuzziness." },
      { decision: "Queue long work on Celery/Redis with progress events.", tradeoff: "More moving parts to deploy, but API latency stays low and work survives restarts." },
    ],
    reliability: [
      "Retry with backoff for transient provider errors",
      "Cross-provider fallback on quota and model failures",
      "Asynchronous jobs with progress tracking",
      "JWT-secured endpoints",
      "Documented REST / OpenAPI contracts",
    ],
    results: [
      "One API covering seven document and media formats.",
      "Three LLM providers behind a single, failure-aware abstraction.",
      "Semantic, keyword, hybrid and metadata search over enriched content.",
      "Frontend flows for file and URL intake, document review, metadata, labelling, summaries, gap analysis and task monitoring.",
    ],
    metrics: [
      { label: "Document / media formats", value: "7", note: "PDF, Word, PowerPoint, Excel, audio, video, images", source: "both" },
      { label: "LLM providers integrated", value: "3", note: "OpenAI, Anthropic Claude, Google Gemini", source: "both" },
      { label: "Search modes", value: "4", note: "Semantic, keyword, hybrid, metadata", source: "detailed" },
    ],
    skills: ["RAG", "Embeddings", "Vector search", "Weaviate", "Multi-LLM orchestration", "OCR", "Celery", "Redis", "AWS S3 / EKS", "Docker", "JWT", "OpenAPI"],
    architecture: {
      caption: "Simplified public view of the ingestion, enrichment and retrieval path.",
      nodes: [
        { id: "client", label: "Client apps", kind: "actor", x: 0, y: 1, role: "Upload content and query it.", outputs: "Files, search queries" },
        { id: "api", label: "FastAPI gateway", kind: "service", x: 1, y: 1, role: "JWT-authenticated REST/OpenAPI endpoints for upload, progress and search.", tech: ["FastAPI", "JWT"] },
        { id: "s3", label: "Object storage", kind: "store", x: 1, y: 0, role: "Stores uploaded source files.", tech: ["AWS S3"] },
        { id: "queue", label: "Task queue", kind: "queue", x: 2, y: 1, role: "Schedules long-running processing and reports progress.", tech: ["Celery", "Redis"], reliability: "Work survives API restarts; progress is observable" },
        { id: "extract", label: "Extractors", kind: "service", x: 3, y: 0, role: "Format-specific extraction: text layers, OCR, media handling.", inputs: "PDF, DOCX, PPTX, XLSX, audio, video, images", outputs: "Normalised content" },
        { id: "router", label: "LLM provider router", kind: "model", x: 3, y: 1, role: "Summaries, labels and metadata through one interface over three providers.", tech: ["OpenAI", "Claude", "Gemini"], reliability: "Retry, backoff, cross-provider fallback" },
        { id: "prompts", label: "Client prompt templates", kind: "store", x: 3, y: 2, role: "Per-tenant prompt templates controlling enrichment behaviour." },
        { id: "embed", label: "Embeddings", kind: "model", x: 4, y: 1, role: "Vector representations for semantic retrieval." },
        { id: "vdb", label: "Weaviate", kind: "store", x: 5, y: 1, role: "Vector + metadata index.", tech: ["Weaviate"] },
        { id: "search", label: "Search API", kind: "output", x: 5, y: 2, role: "Semantic, keyword, hybrid and metadata search." },
      ],
      edges: [
        { from: "client", to: "api", label: "upload" },
        { from: "api", to: "s3", label: "store" },
        { from: "api", to: "queue", label: "enqueue" },
        { from: "queue", to: "extract" },
        { from: "extract", to: "router", label: "content" },
        { from: "prompts", to: "router" },
        { from: "router", to: "embed", label: "enriched" },
        { from: "embed", to: "vdb", label: "index" },
        { from: "vdb", to: "search" },
        { from: "search", to: "client", label: "results" },
      ],
    },
    labLinks: [
      { slug: "document-intelligence", label: "Document intelligence pipeline" },
      { slug: "llm-orchestration", label: "LLM provider fallback" },
      { slug: "rag-playground", label: "RAG playground" },
    ],
    teamNote:
      "Delivered within Impero’s engineering team. I built the document-intelligence project described here. The supplied API source and frontend build verify the workflow and technical details.",
    source: "both",
  },
  {
    slug: "analytics-report-engine",
    kind: "flagship",
    name: "Self-Service Analytics Engine",
    tagline: "No-code analytics with a report DSL, a formula engine and LLM executive summaries",
    company: "Uffizio",
    period: "Dec 2023 – Dec 2025",
    pillars: ["data", "genai"],
    domains: ["Data Intelligence", "Analytics", "Generative AI"],
    tech: ["Python", "FastAPI", "MySQL", "MongoDB", "Pandas", "NumPy", "SciPy", "scikit-learn", "LLM APIs"],
    problem:
      "Fleet operators sit on large volumes of operational data but each new report traditionally needs an engineer. The goal: let users define analytics reports themselves, compute them correctly across very different data types, and get a readable executive summary rather than a wall of numbers.",
    contributions: [
      "Designed a custom JSON-based DSL that lets users define analytics reports from raw data, with automatic type detection for numeric, duration, geo-coordinate, boolean and string fields.",
      "Built a unified formula engine mapping about 60 operations across statistical aggregation, correlation, covariance, regression, geospatial calculations, moving windows, outlier detection, normalisation and duration arithmetic.",
      "Developed an LLM insights service that turns report outputs into structured sections — key insights, trends, predictions, recommendations — rendered as styled HTML reports.",
    ],
    implementation: [
      { title: "A DSL users can write", body: "Reports are JSON definitions: which fields, which formulas, which groupings. The DSL is the contract between a no-code builder and the engine." },
      { title: "Separate generator and runner", body: "The source archive contains separate APIs for generating report definitions and running them. The runner parses formula expressions and dispatches them to operation modules for durations, statistics, time series, geospatial calculations and other supported types." },
      { title: "Type detection first", body: "Before any formula runs, fields are classified as numeric, duration, geo-coordinate, boolean or string, so each operation receives data it can actually handle." },
      { title: "One engine, ~60 operations", body: "Operations share one execution path: aggregation and statistics, correlation/covariance/regression, geospatial distance calculations, moving windows, outlier detection, normalisation and duration arithmetic." },
      { title: "Structured LLM insight", body: "The computed result — not raw data — is passed to an LLM that returns fixed sections, rendered as styled HTML. The model explains numbers; it does not compute them." },
    ],
    challenges: [
      { title: "Messy types", body: "Durations, coordinates and booleans arrive as strings; treating them as plain text or numbers produces wrong answers silently." },
      { title: "Trustworthy narrative", body: "Executive summaries must stay faithful to computed values." },
    ],
    decisions: [
      { decision: "Deterministic engine computes; LLM only narrates.", tradeoff: "The model cannot invent figures, but insight quality depends on what the engine exposes." },
      { decision: "Declarative JSON DSL rather than user-written code.", tradeoff: "Less expressive than SQL or Python, but safe to execute and easy to validate." },
    ],
    reliability: ["Type detection before execution", "Deterministic, testable formula engine", "Fixed output sections for LLM insight"],
    results: [
      "Users define reports without engineering involvement.",
      "About 60 operations available through one engine.",
      "Structured executive insight rendered as HTML reports.",
    ],
    metrics: [{ label: "Formula operations", value: "≈60", note: "Statistical, geospatial, time-window, anomaly and duration operations", source: "both" }],
    skills: ["Pandas", "NumPy", "SciPy", "scikit-learn", "Statistics", "Geospatial computation", "Time-series", "DSL design", "FastAPI", "MySQL", "MongoDB", "Prompt engineering"],
    architecture: {
      caption: "Simplified public view. Computation is deterministic; the LLM only explains results.",
      nodes: [
        { id: "user", label: "Report author", kind: "actor", x: 0, y: 1, role: "Defines a report in the no-code builder." },
        { id: "dsl", label: "JSON report DSL", kind: "service", x: 1, y: 1, role: "Declarative report definition: fields, formulas, groupings." },
        { id: "data", label: "MySQL · MongoDB", kind: "store", x: 1, y: 0, role: "Operational source data." },
        { id: "types", label: "Type detection", kind: "service", x: 2, y: 1, role: "Classifies numeric, duration, geo-coordinate, boolean and string fields." },
        { id: "engine", label: "Formula engine", kind: "service", x: 3, y: 1, role: "About 60 operations on one execution path.", tech: ["Pandas", "NumPy", "SciPy", "scikit-learn"], reliability: "Deterministic and testable" },
        { id: "llm", label: "Insight LLM", kind: "model", x: 4, y: 0, role: "Produces key insights, trends, predictions and recommendations from computed results." },
        { id: "html", label: "HTML report", kind: "output", x: 5, y: 1, role: "Styled report combining tables and narrative." },
      ],
      edges: [
        { from: "user", to: "dsl" },
        { from: "data", to: "types" },
        { from: "dsl", to: "types" },
        { from: "types", to: "engine" },
        { from: "engine", to: "llm", label: "results" },
        { from: "engine", to: "html", label: "tables" },
        { from: "llm", to: "html", label: "narrative" },
      ],
    },
    labLinks: [{ slug: "analytics-builder", label: "No-code analytics builder" }],
    teamNote:
      "Built at Uffizio. LLM integrations in this project used the models available at the time; they are described here historically, not as current recommendations.",
    source: "detailed",
  },
  {
    slug: "telematics-rag",
    kind: "flagship",
    name: "Fleet Diagnostics with Retrieval",
    tagline: "Retrieval-augmented vehicle support grounded in documentation and live telemetry",
    company: "Uffizio",
    period: "Dec 2023 – Dec 2025",
    pillars: ["genai", "data"],
    domains: ["RAG / Retrieval", "Conversational AI", "Telematics"],
    tech: ["FastAPI", "OpenAI embeddings / GPT", "Apache Cassandra", "scikit-learn", "FuzzyWuzzy", "BeautifulSoup", "cloudscraper"],
    problem:
      "Support questions about vehicles mix product knowledge (“what does this error code mean?”) with live state (“why is this truck reporting it right now?”). Documentation alone cannot answer the second; raw telemetry alone cannot answer the first.",
    contributions: [
      "Built a knowledge base from multithreaded documentation scraping, OpenAI embedding generation and cosine-similarity retrieval.",
      "Integrated live telemetry from Cassandra rolling seven-day device tables, including fuzzy vehicle-number-to-IMEI mapping, device-string/IO parsing, latitude/longitude decoding and error-code explanation.",
      "Engineered a stateful conversational agent with per-user memory, TTL expiry, token budgeting, thread-safe locking, small-talk detection and error-context carry-over for follow-up troubleshooting.",
    ],
    implementation: [
      { title: "Knowledge ingestion", body: "Documentation is scraped in parallel (BeautifulSoup, cloudscraper), chunked and embedded with OpenAI embeddings. Questions are matched by cosine similarity." },
      { title: "Finding the vehicle", body: "People type vehicle numbers imperfectly. Fuzzy matching maps what they wrote to the right device IMEI before any telemetry is read." },
      { title: "Reading telemetry", body: "Recent device data comes from Cassandra tables holding a rolling seven days. Device strings and IO fields are parsed, coordinates decoded and error codes explained." },
      { title: "Conversation memory", body: "Each user has memory with TTL expiry and a token budget, protected by locks for concurrent requests. Error context carries into follow-up questions, and small talk is detected so it does not trigger retrieval." },
      { title: "Separate evidence paths", body: "The archive contains a conversational API and a messaging integration with shared retrieval patterns. The assistant can answer documentation-only questions without a telemetry lookup, while vehicle diagnostics use the resolved device and decoded records." },
    ],
    challenges: [
      { title: "Two kinds of truth", body: "Static documentation and live telemetry have to be combined in one answer without confusing them." },
      { title: "Concurrent users", body: "Shared in-process memory needs locking and expiry to stay correct and bounded." },
    ],
    decisions: [
      { decision: "Fuzzy identifier resolution before retrieval.", tradeoff: "Possible mismatch on very similar plates, in exchange for tolerating real-world typing." },
      { decision: "TTL-bounded, token-budgeted memory.", tradeoff: "Old context is forgotten, but memory and cost stay bounded." },
    ],
    reliability: ["Thread-safe per-user memory", "TTL expiry", "Token budgeting", "Small-talk detection to avoid needless retrieval"],
    results: [
      "Support answers that combine documentation retrieval with the vehicle's recent telemetry.",
      "Follow-up troubleshooting that remembers the error being discussed.",
    ],
    metrics: [{ label: "Telemetry window", value: "7 days", note: "Rolling device tables in Apache Cassandra", source: "detailed" }],
    skills: ["RAG", "Embeddings", "Cosine similarity", "Web scraping", "Apache Cassandra", "Fuzzy matching", "Conversation memory", "Concurrency", "FastAPI"],
    architecture: {
      caption: "Simplified public view combining document retrieval with live telemetry.",
      nodes: [
        { id: "docs", label: "Documentation", kind: "actor", x: 0, y: 0, role: "Product and device documentation sources." },
        { id: "scrape", label: "Parallel scraper", kind: "service", x: 1, y: 0, role: "Multithreaded scraping and chunking.", tech: ["BeautifulSoup", "cloudscraper"] },
        { id: "kb", label: "Embedding index", kind: "store", x: 2, y: 0, role: "Chunks with OpenAI embeddings for cosine-similarity retrieval." },
        { id: "user", label: "Support user", kind: "actor", x: 0, y: 1, role: "Asks about a vehicle or error." },
        { id: "agent", label: "Conversational agent", kind: "service", x: 1, y: 1, role: "Per-user memory with TTL, token budget and locks; small-talk detection.", reliability: "Thread-safe, bounded memory" },
        { id: "resolve", label: "Vehicle resolver", kind: "service", x: 2, y: 2, role: "Fuzzy vehicle number → IMEI mapping.", tech: ["FuzzyWuzzy"] },
        { id: "cass", label: "Cassandra (7-day)", kind: "store", x: 3, y: 2, role: "Rolling seven-day device telemetry tables." },
        { id: "parse", label: "Telemetry parser", kind: "service", x: 3, y: 1, role: "Device-string/IO parsing, lat/lon decoding, error-code explanation." },
        { id: "llm", label: "GPT answer", kind: "model", x: 4, y: 1, role: "Answers using retrieved documentation and parsed telemetry." },
      ],
      edges: [
        { from: "docs", to: "scrape" },
        { from: "scrape", to: "kb", label: "embed" },
        { from: "user", to: "agent" },
        { from: "agent", to: "kb", label: "retrieve" },
        { from: "agent", to: "resolve", label: "vehicle" },
        { from: "resolve", to: "cass", label: "IMEI" },
        { from: "cass", to: "parse" },
        { from: "kb", to: "llm", label: "context" },
        { from: "parse", to: "llm", label: "telemetry" },
        { from: "llm", to: "agent", label: "answer" },
      ],
    },
    labLinks: [
      { slug: "rag-playground", label: "RAG playground" },
      { slug: "vehicle-twin", label: "Vehicle digital twin" },
    ],
    teamNote: "Built at Uffizio. The techniques here (fuzzy matching, cosine retrieval) belong to this project specifically.",
    source: "detailed",
  },
  {
    slug: "floorplan-cv",
    kind: "flagship",
    name: "Computer Vision for Floor Plans",
    tagline: "A custom YOLOv8x wall detector for indoor positioning workflows",
    company: "Uffizio",
    period: "Dec 2023 – Dec 2025",
    pillars: ["ml-cv"],
    domains: ["Computer Vision", "Deep Learning", "Model Training"],
    tech: ["YOLOv8x", "PyTorch", "CUDA", "OpenCV", "FastAPI"],
    problem:
      "Indoor positioning and router placement start from the building itself. Floor plans arrive as images; their walls must be located automatically before anything downstream can reason about coverage.",
    contributions: [
      "Trained a YOLOv8x wall-detection model on custom-annotated floor-plan images.",
      "Used mixed-precision (AMP) training, the AdamW optimiser and Mosaic, MixUp and HSV augmentation, with GPU-based experimentation.",
      "Built inference APIs that return annotated detections for downstream indoor-positioning and router-placement workflows.",
    ],
    implementation: [
      { title: "Data", body: "Floor-plan images were annotated with wall regions to create a task-specific dataset." },
      { title: "Training", body: "YOLOv8x was fine-tuned on CUDA GPUs with automatic mixed precision for throughput and AdamW for optimisation." },
      { title: "Augmentation", body: "Mosaic and MixUp vary layout and context; HSV jitter varies scan colour and contrast — useful because floor plans come from many sources." },
      { title: "Serving", body: "A FastAPI inference service returns detections and annotated images for downstream workflows." },
    ],
    challenges: [
      { title: "Thin, long objects", body: "Walls are long and thin, which makes boxes a coarse fit and pushes recall down at strict thresholds." },
      { title: "Varied drawing styles", body: "Plans differ in line weight, colour and annotation clutter." },
    ],
    decisions: [
      { decision: "Fine-tune the largest YOLOv8 variant (x).", tradeoff: "Slower inference and training than smaller variants, in exchange for detection quality on a hard, small dataset." },
      { decision: "Heavy augmentation over collecting more data.", tradeoff: "Cheaper than annotation, but synthetic variety cannot replace every real-world style." },
    ],
    reliability: ["Reviewed which walls the model missed and which marks it mistook for walls", "Annotated outputs for human review"],
    results: [
      "Turns a floor-plan image into highlighted walls that people can review or use as input for indoor coverage planning.",
      "Thin lines and cluttered drawings can hide walls, so the output keeps the original image visible for review.",
    ],
    metrics: [],
    skills: ["YOLOv8", "PyTorch", "CUDA", "Mixed-precision training", "Data augmentation", "OpenCV", "Model evaluation", "FastAPI"],
    architecture: {
      caption: "Training and serving path for the wall detector.",
      nodes: [
        { id: "plans", label: "Floor-plan images", kind: "actor", x: 0, y: 1, role: "Source drawings and scans." },
        { id: "annot", label: "Annotation", kind: "service", x: 1, y: 1, role: "Custom wall labels." },
        { id: "aug", label: "Augmentation", kind: "service", x: 2, y: 0, role: "Mosaic, MixUp, HSV jitter." },
        { id: "train", label: "YOLOv8x training", kind: "model", x: 2, y: 1, role: "AMP, AdamW, CUDA GPU experiments.", tech: ["PyTorch", "CUDA"] },
        { id: "eval", label: "Evaluation", kind: "service", x: 3, y: 0, role: "Compare detected walls with hand-marked walls and review where they differ." },
        { id: "api", label: "Inference API", kind: "service", x: 3, y: 1, role: "Returns detections and annotated images.", tech: ["FastAPI", "OpenCV"] },
        { id: "ips", label: "Indoor positioning", kind: "output", x: 4, y: 1, role: "Downstream router placement and positioning workflows." },
      ],
      edges: [
        { from: "plans", to: "annot" },
        { from: "annot", to: "train" },
        { from: "aug", to: "train" },
        { from: "train", to: "eval" },
        { from: "train", to: "api", label: "weights" },
        { from: "api", to: "ips", label: "walls" },
      ],
    },
    labLinks: [
      { slug: "floorplan-vision", label: "Live floor-plan wall detection" },
      { slug: "indoor-positioning", label: "Router placement heatmap" },
    ],
    teamNote: "Built at Uffizio. The public browser example uses a fictional floor plan.",
    source: "both",
  },
];

export const projectOutcomes: Readonly<Record<string, string>> = {
  "home-service-agents": "Help homeowners book a repair and help tradespeople manage quotes, visits, and invoices through messages.",
  "learning-document-pipeline": "Help curriculum editors find the right lesson material across a growing collection of documents.",
  "analytics-report-engine": "Let teams turn raw records into reports without asking an engineer to build each one.",
  "telematics-rag": "Help fleet staff understand a vehicle alert by looking up both the manual and recent vehicle readings.",
  "floorplan-cv": "Find and highlight walls in floor-plan images so people can review where indoor signals may be blocked.",
};

export const contributions: Contribution[] = [
  {
    slug: "engine-health",
    kind: "contribution",
    name: "Engine health monitoring",
    tagline: "KMeans clustering over engine readings",
    company: "Uffizio",
    pillars: ["ml-cv", "data"],
    domains: ["Machine Learning", "Telematics"],
    tech: ["scikit-learn", "KMeans"],
    summary: "Contributed a KMeans-based approach to grouping engine operating behaviour so unusual patterns stand apart from normal clusters.",
    labLinks: [{ slug: "kmeans", label: "KMeans clustering lab" }, { slug: "vehicle-twin", label: "Vehicle digital twin" }],
    source: "detailed",
  },
  {
    slug: "driver-id",
    kind: "contribution",
    name: "Driver identification",
    tagline: "Facial recognition for identifying drivers",
    company: "Uffizio",
    pillars: ["ml-cv"],
    domains: ["Computer Vision"],
    tech: ["Facial recognition"],
    summary: "Contributed to a facial-recognition-based driver identification system. The portfolio demonstrates its similarity-threshold principle with generated numeric vectors.",
    labLinks: [{ slug: "feature-matching", label: "Compare synthetic feature vectors" }],
    source: "detailed",
  },
  {
    slug: "indoor-positioning",
    kind: "contribution",
    name: "Indoor positioning support",
    tagline: "A router-placement prototype and a separate wall-aware coverage example",
    company: "Uffizio",
    pillars: ["ml-cv", "data"],
    domains: ["Computer Vision", "Geospatial"],
    tech: ["Python", "FastAPI", "OpenCV", "NumPy", "LLM APIs"],
    summary: "The archived router-placement prototype accepts a floor-plan image and router settings. It decodes the image, requests placement guidance and generates random candidate coordinates within the image dimensions.",
    classification: "Prototype",
    technicalNotes: ["The archived prototype uses random coordinates as placeholders. The separate browser example computes wall-aware coverage and estimates a position from simulated signal readings."],
    labLinks: [{ slug: "indoor-positioning", label: "Router placement heatmap" }, { slug: "floorplan-vision", label: "Scan a floor plan for walls" }],
    source: "detailed",
  },
  {
    slug: "fuel-anomaly",
    kind: "contribution",
    name: "Fuel anomaly detection",
    tagline: "Flagging unusual fuel behaviour in telemetry",
    company: "Uffizio",
    pillars: ["ml-cv", "data"],
    domains: ["Machine Learning", "Time-series", "Telematics"],
    tech: ["Statistics", "Time-series"],
    summary: "Contributed to detecting anomalous fuel readings — such as sudden drops — in vehicle telemetry.",
    labLinks: [{ slug: "fuel-anomaly", label: "Fuel anomaly lab" }],
    source: "detailed",
  },
  {
    slug: "fuel-sensor-calibration",
    kind: "contribution",
    name: "Fuel Sensor Calibration",
    tagline: "Converting sensor readings into an estimated fuel volume",
    company: "Uffizio",
    pillars: ["data", "ml-cv"],
    domains: ["Telematics", "Time-series", "Sensor Calibration"],
    tech: ["Sensor calibration", "Piecewise interpolation"],
    summary: "A Uffizio project on calibrating fuel sensor readings. The portfolio example shows how a reference table can map a raw reading to litres, including the difference between a straight-line estimate and a shaped tank.",
    classification: "Project overview",
    technicalNotes: ["The example shows a standard calibration method on fictional reference points. The supplied archive does not establish the original project's implementation or results."],
    labLinks: [{ slug: "fuel-calibration", label: "Adjust a fuel calibration curve" }],
    source: "reported",
  },
  {
    slug: "shortest-route-planning",
    kind: "contribution",
    name: "Shortest Route Planning",
    tagline: "Comparing distance and travel time across a road network",
    company: "Uffizio",
    pillars: ["data", "systems"],
    domains: ["Geospatial", "Telematics", "Graph Algorithms"],
    tech: ["Weighted graphs", "Shortest-path search"],
    summary: "A Uffizio project on finding short routes. The portfolio example computes shortest-distance and fastest-time paths over a fictional road graph and recalculates when a road closes.",
    classification: "Project overview",
    technicalNotes: ["The example uses Dijkstra’s algorithm as a teaching implementation. The supplied archive does not establish the original project's algorithm or results."],
    labLinks: [{ slug: "shortest-route", label: "Calculate a route" }],
    source: "reported",
  },
  ...archiveContributions,
];

export const allProjects = [...flagships, ...contributions];
export type AnyProject = Flagship | Contribution;

export function getFlagship(slug: string) {
  return flagships.find((p) => p.slug === slug);
}
export function getProject(slug: string): AnyProject | undefined {
  return allProjects.find((p) => p.slug === slug);
}

export const projectDomains = Array.from(new Set(allProjects.flatMap((p) => p.domains))).sort();
export const projectTech = Array.from(new Set(allProjects.flatMap((p) => p.tech))).sort();
