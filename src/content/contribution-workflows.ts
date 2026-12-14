type Workflow = {
  input: string;
  steps: readonly string[];
  output: string;
  demo: string;
};

export const contributionWorkflows: Readonly<Record<string, Workflow>> = {
  "documentation-indexing": {
    input: "A sitemap and documentation pages associated with the fleet-support knowledge base.",
    steps: ["Discover the page URLs and fetch the pages in parallel.", "Extract meaningful page text and save a structured corpus with its source URLs.", "Encode the collected content offline so retrieval can rank documents without crawling during a question."],
    output: "A local dataset for retrieval with stored text, source metadata and embeddings.",
    demo: "Build a browser index over fictional pages, then search it to see ranked passages and their sources.",
  },
  "device-inventory-export": {
    input: "Recent daily telemetry partitions with device identifiers, duplicate readings and missing identifiers.",
    steps: ["Visit the two most recent dated telemetry partitions.", "Extract distinct device identifiers, skip missing values and track identifiers already written.", "Write the resulting inventory to CSV for downstream review."],
    output: "One row for each unique nonempty device identifier observed in the processed partitions.",
    demo: "Change the sample window to see how repeated and missing identifiers affect the exported rows.",
  },
  "report-insight-publishing": {
    input: "A saved report definition and the output returned by the analytics runner.",
    steps: ["Fetch the selected report definition and request computed rows.", "Format headings, units and durations and request a structured narrative for the result.", "Render tables and formatted insight sections into an HTML report."],
    output: "A readable report with metric tables and structured commentary.",
    demo: "Switch between sample periods and show or hide the generated summary. Figures come from the same displayed inputs.",
  },
  "engine-health": {
    input: "Vehicle telemetry that describes how the engine is operating.",
    steps: ["Represent readings as numeric observations.", "Group similar operating patterns with KMeans, where each cluster has a centroid.", "Inspect observations that sit away from the normal operating groups."],
    output: "Groups of similar engine behaviour and unusual readings for follow-up. The clustering result is a signal for review.",
    demo: "Change the number of clusters or starting centroids and step through KMeans on synthetic engine readings.",
  },
  "driver-id": {
    input: "The project used facial recognition for driver identification. The public exercise starts with generated feature vectors.",
    steps: ["The example compares a sample vector against a reference vector.", "Compute cosine similarity between the vectors.", "Apply a configurable threshold to turn similarity into a match decision."],
    output: "A similarity score and a match decision in the public exercise.",
    demo: "Switch between similar and different probes, then move the threshold and watch when the decision changes.",
  },
  "indoor-positioning": {
    input: "A floor-plan image and router settings in the archive prototype. The browser exercise also uses wall geometry.",
    steps: ["Decode the uploaded image and collect router settings.", "The archived service requests placement guidance and generates placeholder points within the image.", "The browser exercise models distance and wall loss, then estimates position from three simulated readings."],
    output: "Placement suggestions and candidate coordinates in the archived prototype. The browser exercise shows a heatmap, probe readings and position error.",
    demo: "Switch between reference and detected walls, move a router, and compare the estimated point with your selected location.",
  },
  "fuel-anomaly": {
    input: "A time series of fuel-level readings from vehicle telemetry.",
    steps: ["Look for abrupt changes in the fuel level, including sudden drops.", "The public example scores a reading against recent behaviour using a rolling z-score.", "Apply a threshold to flag candidate events for inspection."],
    output: "A timeline of flagged readings. A real investigation also needs context about the vehicle and sensor.",
    demo: "Adjust the threshold on a trace with consumption, refuels and sudden drops and compare which points are flagged.",
  },
  "fuel-sensor-calibration": {
    input: "The browser example uses fictional pairs of raw sensor readings and known fuel volumes.",
    steps: ["Look up the two consecutive reference points surrounding a reading.", "Interpolate between them and clamp values outside the table.", "Compare the calibrated estimate with a straight-line approximation."],
    output: "Estimated litres and the difference between the two curves. The table and method shown are for the browser example.",
    demo: "Switch between sample tank profiles and move the raw-reading slider to see the volume update.",
  },
  "shortest-route-planning": {
    input: "The browser example uses a fictional road network with distance and travel-time weights on each segment.",
    steps: ["Select an origin, destination and route metric.", "Find the minimum-cost path on the remaining roads using Dijkstra’s algorithm.", "Recompute when a road is closed or the selected metric changes."],
    output: "An ordered route and its total distance and travel time, or a message when the destination is unreachable.",
    demo: "Switch between fastest and shortest, close a road, and replay the resulting route.",
  },
  "gps-stop-detection": {
    input: "Timestamped GPS points, including fixed-point coordinates.",
    steps: ["Normalize coordinates and filter readings to the selected time window.", "Run DBSCAN to find dense groups of nearby points and mark noise.", "Return a centroid for each candidate group."],
    output: "Candidate stop locations based on sample density. A production stop rule can also require dwell time or speed evidence.",
    demo: "Change the neighbourhood radius and observe how the number of clusters and noise points responds.",
  },
  "protocol-document-matching": {
    input: "An uploaded technical PDF and an offline collection of protocol references.",
    steps: ["Extract PDF text and divide it into chunks.", "Normalize text embeddings and retrieve similar chunks using inner-product search.", "Combine chunk hits into document candidates and use a lookup table for reference information."],
    output: "A ranked list of matching protocol documents.",
    demo: "Search the fictional reference library and inspect the ranked results. The browser uses lexical BM25 scoring.",
  },
  "fleet-billing-exports": {
    input: "Vehicle inventory from multiple sources and companion lookup records.",
    steps: ["Read source records and map them into a common export shape.", "Join lookup information to make records comparable across sources.", "Write delimited output or use the batch-insert variant."],
    output: "Structured fleet inventory for billing reconciliation.",
    demo: "Choose an inventory snapshot and review per-tier vehicle totals and the aggregate count.",
  },
  "repository-migration": {
    input: "Source repositories and a mapping to their destination namespaces.",
    steps: ["Resolve the destination namespace for each project.", "Use the appropriate mirroring or export/import workflow.", "Record migration outcomes and review incomplete transfers."],
    output: "A per-repository migration report for operator review.",
    demo: "Compare complete and incomplete fictional destination inventories to see missing refs and large-file objects.",
  },
  "issue-worklog-reporting": {
    input: "Issue records, tracker fields and worklogs.",
    steps: ["Fetch issue data and handle missing fields in the exports.", "Group related records by epic and summarize work by project or assignee.", "Join exported tables for reporting and visual comparisons."],
    output: "CSV summaries and comparison charts.",
    demo: "Filter fictional worklogs by team and inspect the hours grouped by work area.",
  },
  "developer-activity-exports": {
    input: "Daily activity summaries for a selected date range.",
    steps: ["Retrieve the daily summaries for the period.", "Keep dates visible so gaps can be reviewed.", "Write the activity durations to a CSV for review."],
    output: "A date-based activity report with durations.",
    demo: "Pick a fictional week and inspect daily minutes and the weekly total.",
  },
  "repository-structure-inventory": {
    input: "A local source directory.",
    steps: ["Traverse the directory tree.", "Sort the displayed paths for a readable snapshot.", "Write the tree as shareable text."],
    output: "A source-tree inventory for onboarding or repository review.",
    demo: "Change the depth of a fictional tree and inspect the paths surfaced at each level.",
  },
};
