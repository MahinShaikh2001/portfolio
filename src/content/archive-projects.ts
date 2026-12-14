import type { Contribution } from "./projects";

export const workbenchSectionId = (slug: string) => `try-${slug}`;

export const archiveProjects = [
  {
    slug: "documentation-indexing",
    name: "Documentation Ingestion and Indexing",
    tagline: "Turning support pages into a searchable evidence collection",
    classification: "Project component",
    pillars: ["genai", "data"],
    domains: ["RAG / Retrieval", "Data Engineering"],
    tech: ["Python", "BeautifulSoup", "Concurrent page fetching", "Embeddings", "JSON"],
    summary: "The ingestion utilities discover documentation URLs, extract and clean page text, save a structured corpus, and generate embeddings offline for the fleet diagnostics assistant.",
    technicalNotes: ["Sitemap discovery, page extraction and embedding generation run as separate stages. The embedding stage saves the title, source URL and encoded text for later retrieval.", "The public exercise uses fictional pages and lexical scoring. The original workflow uses embeddings."],
    demoLabel: "Build and search a sample index",
  },
  {
    slug: "device-inventory-export",
    name: "Telematics Device Inventory Export",
    tagline: "Consolidating active device identifiers across telemetry partitions",
    classification: "Engineering utility",
    pillars: ["data", "systems"],
    domains: ["Data Engineering", "Telematics"],
    tech: ["Python", "Apache Cassandra", "CSV", "Deduplication"],
    summary: "An archive-backed utility reads recent daily telemetry partitions, retrieves device identifiers, drops missing identifiers and eliminates duplicates before producing a CSV.",
    technicalNotes: ["Deduplication spans the selected partitions. Results may be partial if an individual partition cannot be read.", "The public exercise uses fictional device identifiers."],
    demoLabel: "Deduplicate sample device records",
  },
  {
    slug: "report-insight-publishing",
    name: "Analytics Report Publishing",
    tagline: "Turning computed metrics into readable HTML reports",
    classification: "Project component",
    pillars: ["data", "genai"],
    domains: ["Analytics", "Generative AI", "Reporting"],
    tech: ["Python", "FastAPI", "MongoDB", "LLM APIs", "HTML reporting"],
    summary: "A separate service in the analytics stack fetches a report definition, requests computed data, prepares readable labels and values, and renders formatted insights alongside the result tables.",
    technicalNotes: ["The archived renderer handles empty result sections and normalizes duration formatting. The public exercise renders fixed rules over fictional metrics."],
    demoLabel: "Render a sample analytics report",
  },
  {
    slug: "gps-stop-detection",
    name: "Vehicle Stop Detection",
    tagline: "Finding candidate stop locations in GPS traces",
    classification: "Prototype",
    pillars: ["ml-cv", "data"],
    domains: ["Machine Learning", "Geospatial", "Telematics"],
    tech: ["Python", "FastAPI", "pandas", "scikit-learn", "DBSCAN"],
    summary: "Built a prototype that normalizes fixed-point coordinates, filters GPS readings by time and clusters nearby samples with DBSCAN.",
    technicalNotes: ["Converts timestamps into a selected time window before clustering.", "Returns a centroid for each candidate stop and excludes noise points. A separate example plots clustered results on a map.", "Dense samples indicate a candidate stop. A production stop rule would also need dwell time or vehicle speed."],
    demoLabel: "Cluster a synthetic GPS trace",
  },
  {
    slug: "protocol-document-matching",
    name: "Device Protocol Document Matching",
    tagline: "Ranking reference manuals against an uploaded technical PDF",
    classification: "Prototype",
    pillars: ["genai", "data"],
    domains: ["Document Intelligence", "RAG / Retrieval", "Telematics"],
    tech: ["Python", "FastAPI", "FAISS", "Sentence Transformers", "PDF extraction"],
    summary: "Built an offline index of embedded protocol-document chunks and a Python API that compares an uploaded PDF with the indexed references.",
    technicalNotes: ["Extracts PDF text, chunks it and normalizes sentence embeddings before indexing them with inner-product search.", "Aggregates chunk matches into document candidates and connects results to a separate lookup table."],
    demoLabel: "Rank fictional protocol references",
  },
  {
    slug: "fleet-billing-exports",
    name: "Fleet Billing Reconciliation",
    tagline: "Consolidating per-source vehicle inventory for billing reviews",
    classification: "Engineering utility",
    pillars: ["data", "systems"],
    domains: ["Data Engineering", "Telematics"],
    tech: ["Python", "MySQL", "CSV"],
    summary: "Built a family of scripts that pulls fleet inventory from multiple sources, prepares structured billing exports and merges companion lookup data.",
    technicalNotes: ["Uses a shared export shape across sources so the records can be compared.", "Includes variants for delimited exports and batched database inserts. The browser example performs only a read-only rollup."],
    demoLabel: "Reconcile synthetic fleet records",
  },
  {
    slug: "repository-migration",
    name: "Repository Migration Automation",
    tagline: "Coordinating repository moves and recording the outcome",
    classification: "Engineering utility",
    pillars: ["systems"],
    domains: ["Developer Tooling", "Automation"],
    tech: ["Python", "Git", "Git LFS", "HTTP APIs", "CSV"],
    summary: "Built automation for mapping repository namespaces, mirroring repositories and writing a per-project migration report.",
    technicalNotes: ["Supports a mirroring path and a separate export/import approach documented in the scripts.", "Tracks outcomes so an operator can review failed transfers. The browser example compares fictional inventories without copying anything."],
    demoLabel: "Compare mock repository inventories",
  },
  {
    slug: "issue-worklog-reporting",
    name: "Issue and Worklog Reporting",
    tagline: "Turning ticket activity into project and assignee summaries",
    classification: "Engineering utility",
    pillars: ["data", "systems"],
    domains: ["Analytics", "Developer Tooling"],
    tech: ["Python", "HTTP APIs", "pandas", "Matplotlib", "CSV"],
    summary: "Built scripts that fetch issue records, resolve tracker fields, summarize work by project or assignee and produce CSV reports and comparison charts.",
    technicalNotes: ["Handles missing fields in issue exports and groups related records by epic.", "A separate charting script joins exported tables and generates comparisons."],
    demoLabel: "Aggregate sample issue worklogs",
  },
  {
    slug: "developer-activity-exports",
    name: "Developer Activity Exports",
    tagline: "Collecting daily coding activity into a reviewable report",
    classification: "Engineering utility",
    pillars: ["data", "systems"],
    domains: ["Analytics", "Automation"],
    tech: ["Python", "HTTP APIs", "CSV"],
    summary: "Built a reporting script that fetches daily activity summaries over a date range and writes a CSV for review.",
    technicalNotes: ["Collects day-level summaries so gaps in the selected period remain visible.", "The public example uses fictional daily activity. Reported activity is a time measure."],
    demoLabel: "Summarize a sample activity week",
  },
  {
    slug: "repository-structure-inventory",
    name: "Repository Structure Inventory",
    tagline: "Producing a readable source-tree snapshot for onboarding",
    classification: "Engineering utility",
    pillars: ["systems"],
    domains: ["Developer Tooling", "Automation"],
    tech: ["Python", "Filesystem traversal", "Text exports"],
    summary: "Wrote a lightweight tool that traverses a local source directory and prints a sorted tree that can be shared in text form.",
    technicalNotes: ["Keeps the utility separate from repository contents and dependencies.", "The browser example adjusts the depth of a fictional project tree without accessing the device filesystem."],
    demoLabel: "Inspect a fictional project tree",
  },
] as const satisfies readonly {
  slug: string;
  name: string;
  tagline: string;
  classification: NonNullable<Contribution["classification"]>;
  pillars: readonly Contribution["pillars"][number][];
  domains: readonly string[];
  tech: readonly string[];
  summary: string;
  technicalNotes: readonly string[];
  demoLabel: string;
}[];

export const archiveContributions: Contribution[] = archiveProjects.map(({ demoLabel, ...project }) => ({
  ...project,
  kind: "contribution",
  company: "Uffizio",
  source: "archive",
  pillars: [...project.pillars],
  domains: [...project.domains],
  tech: [...project.tech],
  labLinks: [{ slug: "engineering-workbench", section: workbenchSectionId(project.slug), label: demoLabel }],
}));
