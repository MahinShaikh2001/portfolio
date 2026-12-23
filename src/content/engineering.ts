export type EngineeringStep = { label: string; detail: string };

type EngineeringNote = {
  title: string;
  summary: string;
  searchTitle: string;
  searchDescription: string;
  pipeline: readonly EngineeringStep[];
  checks: readonly { label: string; detail: string }[];
};

/** Public explanations derived from the case studies. The flows omit internal schemas and services. */
export const engineeringNotes: Record<string, EngineeringNote> = {
  "home-service-agents": {
    title: "Treat a tool call as a state transition",
    summary: "One assistant handles the homeowner’s request and another handles the trade workflow. The shared runtime selects the right conversation and validates each proposed action before a job or document changes state.",
    searchTitle: "WhatsApp AI Agents and Tool Calling",
    searchDescription: "How the system runs two WhatsApp AI assistants with FastAPI, state machines, schema-validated tool calls and idempotent actions.",
    pipeline: [
      { label: "Webhook", detail: "Ingest a WhatsApp text or voice event and identify duplicate deliveries at the boundary." },
      { label: "Resolve assistant", detail: "Select the assistant by the receiving phone-number ID, then load that conversation's persisted state." },
      { label: "Propose action", detail: "Classify the user’s intent from the conversation context and ask the LLM to propose the next response or tool call." },
      { label: "Validate and commit", detail: "Check the proposed tool and its typed arguments against the current state before executing the business action idempotently." },
    ],
    checks: [
      { label: "Authorization", detail: "Resolve the assistant and conversation state before checking the action against that state's registry. Validate the proposed arguments at the execution boundary." },
      { label: "Replay safety", detail: "Deduplicate inbound and outbound messages separately. Make business operations idempotent so a repeated webhook cannot book the same operation twice." },
      { label: "Workflow continuity", detail: "Structured confirmations and saved job state let users resume a handoff or document workflow after later messages." },
      { label: "Outbound delivery", detail: "The outbox separates business state changes from message delivery. Repeating delivery can retry a notification independently of the job or document action." },
    ],
  },
  "learning-document-pipeline": {
    title: "From resource intake to curriculum coverage",
    summary: "The editor workspace lets editors queue resources, inspect enrichment, track jobs and review curriculum coverage. The FastAPI backend separates extraction, provider recovery and retrieval.",
    searchTitle: "Curriculum Mapping and Document AI",
    searchDescription: "A FastAPI educational document pipeline with file and URL intake, chapter and page labels, curriculum gap analysis, Celery task monitoring and LLM fallback.",
    pipeline: [
      { label: "Queue resources", detail: "Accept a document, media file or URL. Spreadsheet inputs can supply a list of resources and curriculum metadata in bulk." },
      { label: "Extract content", detail: "Use a format-specific extraction path, including transcription or OCR when the source needs it." },
      { label: "Route LLM calls", detail: "Use the client template for enrichment and classify provider errors before deciding whether to retry or fail over." },
      { label: "Index and review", detail: "Index enriched resources for retrieval. Chapter and page labels help editors compare coverage by curriculum strand." },
    ],
    checks: [
      { label: "Provider errors", detail: "Classify rate limits, quota errors and model-specific failures before choosing a retry or fallback. A single retry rule would treat different recovery paths as equivalent." },
      { label: "Client behavior", detail: "Prompt templates control client-specific classification and summaries while the extraction, queue and search paths stay shared." },
      { label: "Task recovery", detail: "Expose task state and progress separately from the upload response so editors can see whether a job is queued, running or needs attention." },
      { label: "Traceable curriculum metadata", detail: "Chapter labels and page-level strand grouping preserve the part of a resource behind the label. Spreadsheet mappings can supply an explicit strand when available." },
    ],
  },
  "analytics-report-engine": {
    title: "Run formulas before asking a model to explain them",
    summary: "A typed JSON DSL drives the calculation. The language model receives computed evidence for the report narrative.",
    searchTitle: "No-Code Analytics, Python and Report DSL",
    searchDescription: "A typed JSON formula engine for analytics and geospatial data, with LLM-generated reports grounded in computed results.",
    pipeline: [
      { label: "Detect field types", detail: "Identify which fields hold numbers, durations, coordinates, booleans or text before choosing an operation." },
      { label: "Validate formula", detail: "Interpret the typed JSON report definition and match its fields to the operation’s expected inputs." },
      { label: "Compute result", detail: "Evaluate the selected statistical, geospatial or time-window formula in the Python engine." },
      { label: "Explain results", detail: "Pass the computed values to the language model as evidence for the report narrative." },
    ],
    checks: [
      { label: "Types", detail: "Distinguish numeric values, durations, coordinates, booleans and text before selecting the applicable formula operation." },
      { label: "Reproducibility", detail: "Keep the report calculation on a testable execution path. The same inputs and formula yield the same evidence for the generated explanation." },
    ],
  },
  "telematics-rag": {
    title: "Ground vehicle support in two kinds of evidence",
    summary: "The assistant combines retrieved documentation with the telemetry for the vehicle in context.",
    searchTitle: "Retrieval-Augmented Generation and Vehicle Telemetry",
    searchDescription: "A RAG assistant that combines cosine-similarity document retrieval with Cassandra vehicle telemetry and bounded per-user memory.",
    pipeline: [
      { label: "Resolve context", detail: "Recover the vehicle and error referenced in the conversation, or fuzzy-match the incoming vehicle reference to a tracked device." },
      { label: "Retrieve documents", detail: "Embed the question and retrieve matching chunks of documentation using cosine similarity." },
      { label: "Decode telemetry", detail: "Read the device’s rolling seven-day Cassandra data and parse diagnostic codes, coordinates and device fields." },
      { label: "Ground the answer", detail: "Combine the retrieved documentation and the parsed vehicle evidence in the response context." },
    ],
    checks: [
      { label: "Entity resolution", detail: "Map the user's vehicle reference to the tracked device before retrieving its recent records. Follow-up questions can reuse the vehicle and error already established in context." },
      { label: "Memory budget", detail: "Constrain conversation history by age and token count. Skip document retrieval for small talk and use both manuals and vehicle data when a diagnostic question needs them." },
    ],
  },
  "floorplan-cv": {
    title: "Evaluate missed walls and false detections separately",
    summary: "A wall detector supports indoor positioning by turning annotated floor-plan images into wall detections.",
    searchTitle: "YOLOv8x Floor-Plan Wall Detection",
    searchDescription: "A PyTorch and YOLOv8x computer vision case study covering annotated floor plans, data augmentation, precision, recall and mAP@50.",
    pipeline: [
      { label: "Label wall images", detail: "Annotate walls in floor-plan images to define the detection target and prepare the training input." },
      { label: "Augment data", detail: "Use Mosaic, MixUp and HSV variation to expose the model to more layouts and differences in image appearance." },
      { label: "Train YOLOv8x", detail: "Fine-tune the detector on CUDA GPUs with AdamW and automatic mixed precision." },
      { label: "Evaluate and serve", detail: "Compare precision, recall and mAP@50, then expose detections through a FastAPI inference interface." },
    ],
    checks: [
      { label: "Training", detail: "Use custom annotations, AdamW and mixed precision. Mosaic, MixUp and HSV changes vary examples during training." },
      { label: "Evaluation", detail: "Read mAP@50 alongside precision and recall. Missed walls and false positives have different consequences for downstream positioning." },
    ],
  },
};
