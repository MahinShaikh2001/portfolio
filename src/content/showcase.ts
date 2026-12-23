export function projectCover(slug: string) {
  return `/images/projects/${slug}.webp`;
}

export const showcase: Record<string, { label: string; headline: string; keywords: string[]; features: string[] }> = {
  "home-service-agents": {
    label: "Agentic AI · Voice & messaging",
    headline: "Turn a conversation into a completed repair.",
    keywords: ["Agent orchestration", "Tool calling", "Context engineering", "Human-in-the-loop"],
    features: ["Multimodal job intake and property records", "Provider eligibility, dispatch and quotes", "Booking, rescheduling and completion", "Role-aware actions, invoices and voice replies"],
  },
  "learning-document-pipeline": {
    label: "Generative AI · Document intelligence",
    headline: "Make a library of learning resources searchable and actionable.",
    keywords: ["Hybrid retrieval", "Vector databases", "Model routing", "Asynchronous pipelines"],
    features: ["File, URL and spreadsheet ingestion", "LLM summaries and structured curriculum labels", "Keyword, semantic and metadata retrieval", "Multi-provider fallback and background processing"],
  },
  "analytics-report-engine": {
    label: "Data engineering · Applied ML",
    headline: "Build operational reports without writing code.",
    keywords: ["Data pipelines", "Report DSL", "Time-series analytics", "LLM insights"],
    features: ["Configurable report definitions and transformation stages", "Reusable mathematical and statistical operations", "Geospatial and time-window processing", "Structured report findings and automated publishing"],
  },
  "telematics-rag": {
    label: "Retrieval-augmented generation · IoT",
    headline: "Connect vehicle questions to technical knowledge and telemetry.",
    keywords: ["RAG", "Semantic search", "Entity resolution", "Cassandra"],
    features: ["Technical document scraping and indexing", "Embedding-based retrieval", "Fuzzy vehicle identifier resolution", "Telemetry history lookup and contextual answers"],
  },
  "floorplan-cv": {
    label: "Deep learning · Spatial computer vision",
    headline: "Turn a floor-plan image into structured wall detections.",
    keywords: ["YOLOv8", "PyTorch", "OpenCV", "GPU inference"],
    features: ["Custom floor-plan annotation and augmentation", "GPU training and object detection", "Bounding boxes and annotated floor plans", "Spatial inputs for indoor positioning experiments"],
  },
};

export const engineeringKeywords = ["AI/ML Engineering", "Agentic AI", "Generative AI", "Large language models", "LLM orchestration", "Retrieval-augmented generation", "Tool calling", "Structured outputs", "Context engineering", "Conversation memory", "AI guardrails", "Multimodal AI", "Document intelligence", "Hybrid search", "Vector databases", "Human-in-the-loop", "Machine learning", "Computer vision", "Deep learning", "Object detection", "PyTorch", "YOLOv8", "OpenCV", "Python", "FastAPI", "Pydantic", "Data engineering", "Time-series analytics", "Asynchronous processing", "SQL / NoSQL"];
