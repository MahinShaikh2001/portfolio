type CaseDetails = {
  illustration: string;
  alt: string;
  title: string;
  intro: string;
  examples: { title: string; input: string; behaviour: string; result: string }[];
};

export const caseDetails: Partial<Record<string, CaseDetails>> = {
  "home-service-agents": {
    illustration: "/images/repair-dispatch-illustration.webp",
    alt: "Cutaway model of a home connected to repair vans by illuminated dispatch routes",
    title: "From job post to invoice",
    intro: "A homeowner describes a leaking tap in chat. The system turns that conversation into a verified property job, dispatches it to eligible tradespeople, and tracks each decision through quotes, scheduling, completion and documents.",
    examples: [
      {
        title: "Draft and post a job",
        input: "A homeowner describes a leaking tap and sends a photo.",
        behaviour: "The intake flow collects the scope, property, category and urgency. It can ask for more details and for urgency confirmation. The posting service persists the job and records an event for dispatch.",
        result: "Example job R-104 · Plumbing · Posted",
      },
      {
        title: "Match eligible tradespeople",
        input: "Several local providers can handle plumbing.",
        behaviour: "Dispatch evaluates trade category, service radius, verification, availability and job opt-in. The code includes a preferred-provider path, emergency eligibility checks and expiry handling for unanswered offers.",
        result: "Demo dispatch · Two eligible providers · Two excluded",
      },
      {
        title: "Compare and select a quote",
        input: "Two eligible tradespeople propose different prices and times.",
        behaviour: "Quote submission checks the provider and job, validates figures and tracks the offer. The homeowner reviews the quotes and selects one before confirming a visit.",
        result: "Demo quotes · €85 or €100 · Selection saved",
      },
      {
        title: "Propose, confirm or reschedule",
        input: "The selected tradesperson proposes Thursday at 14:00.",
        behaviour: "Booking resolves the job, actor and current proposal before accepting a response. It supports counterproposals, rescheduling, expiry and stale-confirmation checks.",
        result: "Demo visit · Thursday at 14:00 · Confirmed by homeowner",
      },
      {
        title: "Close the job and record the outcome",
        input: "The repair is done and the homeowner reviews the outcome.",
        behaviour: "Completion has its own confirmation path. The wider workflow also records ratings, handles snag reports and can route a disputed outcome through a dedicated process.",
        result: "Demo job R-104 · Completion confirmed",
      },
      {
        title: "Issue and deliver documents",
        input: "The selected provider needs to issue the agreed invoice.",
        behaviour: "The document path can seed an invoice from an awarded quote, check that the provider can bind it to the job, and associate the issued version with the homeowner. Delivery rechecks the current recipient and document.",
        result: "Demo invoice I-104 · Accepted quote amount · Issued once",
      },
    ],
  },
  "learning-document-pipeline": {
    illustration: "/images/curriculum-illustration.webp",
    alt: "Educational worksheets passing through translucent index layers into a grid of curriculum topics",
    title: "From a lesson file to a coverage review",
    intro: "This fictional maths resource illustrates the editor workflow from file or URL intake through enrichment and curriculum review. The browser exercise lets you try the same stages on sample data.",
    examples: [
      {
        title: "Intake and extraction",
        input: "A lesson about equivalent fractions arrives alongside a spreadsheet of resource URLs.",
        behaviour: "The pipeline keeps the original source, chooses an extractor for the format, and queues lengthy processing. The editor can inspect the background task state.",
        result: "Example resource: maths-fractions-lesson.txt · Extracted text ready",
      },
      {
        title: "Labels and retrieval",
        input: "An editor searches for “denominator” after running document enrichment.",
        behaviour: "The production pipeline supports semantic, keyword, hybrid and metadata search. The browser demo builds its own lexical index and displays the matching excerpt.",
        result: "Example result · Equivalent fractions · Matching sentence and score",
      },
      {
        title: "Curriculum review",
        input: "The lesson mentions fractions, a numerator, a denominator, length and a ruler.",
        behaviour: "Structured curriculum labels make coverage easier to review. The local demo checks a small fictional taxonomy and flags strands that have too few matching cues.",
        result: "Example coverage · Number and fractions covered · Geometry needs review",
      },
    ],
  },
};
