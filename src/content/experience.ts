import type { Source } from "./profile";
import { archiveProjects } from "./archive-projects";

export type Role = {
  id: string;
  company: string;
  title: string;
  start: string; // ISO yyyy-mm
  end: string | null; // null = present
  startLabel: string;
  endLabel: string;
  location: string;
  focus: string;
  highlights: string[];
  projects: string[];
  source: Source;
};

export const roles: Role[] = [
  {
    id: "impero",
    company: "Impero",
    title: "AI/ML Engineer, GenAI & Agentic Systems",
    start: "2025-12",
    end: null,
    startLabel: "Dec 2025",
    endLabel: "Present",
    location: "Ahmedabad, India",
    focus:
      "Production LLM applications: WhatsApp-native agentic assistants and a multi-format document intelligence API.",
    highlights: [
      "Built a WhatsApp-first assistant platform with two role-specific agents sharing one webhook runtime, routed by phone-number ID.",
      "Combined LLM intent recognition and action planning with deterministic state machines, state-scoped tool allowlists and schema validation.",
      "Implemented persistent conversation state, token-aware context trimming, idempotent actions, inbound/outbound deduplication and voice-note workflows; the platform is supported by 275+ automated tests.",
      "Developed a multi-format ingestion API with multi-provider LLM integration (OpenAI, Anthropic Claude, Google Gemini), hybrid retrieval and Celery/Redis job orchestration.",
    ],
    projects: ["home-service-agents", "learning-document-pipeline"],
    source: "current",
  },
  {
    id: "uffizio",
    company: "Uffizio",
    title: "Associate AI/ML Engineer",
    start: "2023-12",
    end: "2025-12",
    startLabel: "Dec 2023",
    endLabel: "Dec 2025",
    location: "Valsad, Gujarat, India",
    focus:
      "Applied ML and LLM features for telematics and fleet workflows, plus reporting, data reconciliation and developer tooling.",
    highlights: [
      "Designed a JSON-based report DSL and a formula engine of about 60 numeric, statistical, geospatial, time-window and anomaly-detection operations, with structured LLM executive insights.",
      "Built a retrieval-augmented vehicle support assistant combining documentation retrieval with live telemetry from Apache Cassandra.",
      "Trained a custom YOLOv8x wall-detection model for floor plans (≈0.78 mAP@50, ≈0.81 precision, ≈0.74 recall) and exposed it through inference APIs.",
      "Contributed to engine health monitoring (KMeans), facial-recognition driver identification, indoor positioning support and fuel anomaly detection.",
      "Built additional Python prototypes and utilities for GPS stop detection, protocol document matching, billing reconciliation, reports and repository operations.",
    ],
    projects: [
      "analytics-report-engine",
      "telematics-rag",
      "floorplan-cv",
      "engine-health",
      "driver-id",
      "indoor-positioning",
      "fuel-anomaly",
      "fuel-sensor-calibration",
      "shortest-route-planning",
      ...archiveProjects.map(({ slug }) => slug),
    ],
    source: "both",
  },
];
