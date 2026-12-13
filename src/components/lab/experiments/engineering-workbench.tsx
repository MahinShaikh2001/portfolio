"use client";

import { useEffect, useId, useState } from "react";
import { archiveProjects, workbenchSectionId } from "@/content/archive-projects";
import { Slider } from "@/components/ui/controls";
import { BM25 } from "@/lib/retrieval";
import { clusterStops } from "@/lib/ml/stop-clusters";

const trace = [
  { x: 40, y: 104 }, { x: 45, y: 99 }, { x: 50, y: 102 }, { x: 47, y: 110 }, { x: 53, y: 106 },
  { x: 72, y: 93 }, { x: 109, y: 75 }, { x: 138, y: 80 }, { x: 171, y: 54 },
  { x: 211, y: 45 }, { x: 218, y: 42 }, { x: 224, y: 46 }, { x: 219, y: 50 }, { x: 226, y: 52 },
  { x: 254, y: 32 }, { x: 279, y: 37 },
];
const palette = ["var(--signal)", "#5b8def", "var(--ok)"];

function Stops() {
  const [radius, setRadius] = useState(14);
  const { labels, stops } = clusterStops(trace, radius, 4);
  return (
    <>
      <Slider label="Neighbourhood radius" value={radius} min={4} max={80} onChange={setRadius} format={(value) => `${value} m`} />
      <svg viewBox="0 0 320 145" className="mt-4 w-full rounded-md border border-rule bg-bg-2" role="img" aria-label="Synthetic GPS samples colored by their assigned cluster">
        <polyline points={trace.map(({ x, y }) => `${x},${y}`).join(" ")} fill="none" stroke="var(--rule-strong)" />
        {trace.map(({ x, y }, index) => <circle key={index} cx={x} cy={y} r={3} fill={palette[(labels[index] ?? -1) % palette.length] ?? "var(--ink-2)"} />)}
        {stops.map(({ x, y }, index) => <circle key={index} cx={x} cy={y} r={7} fill="none" stroke={palette[index % palette.length]} />)}
      </svg>
      <p aria-live="polite" className="mt-3 text-sm">{stops.length} candidate stops · {labels.filter((label) => label === -1).length} noise samples</p>
      <p className="mt-2 text-sm text-ink-2">The browser clusters a fictional trace in metres. A cluster needs at least four nearby samples.</p>
    </>
  );
}

const referenceIndex = new BM25([
  { id: "frames", title: "Position frame reference", text: "timestamp coordinate latitude longitude ignition frame position payload satellite speed" },
  { id: "temp", title: "Temperature sensor reference", text: "temperature sensor sample ambient reading calibration degrees probe alarm" },
  { id: "events", title: "Event acknowledgement reference", text: "event acknowledgement sequence retry confirmation duplicate packet interval" },
]);

function References() {
  const id = useId();
  const [query, setQuery] = useState("latitude longitude ignition");
  const results = query.trim() ? referenceIndex.search(query, 3) : [];
  return (
    <>
      <label htmlFor={id} className="block text-sm text-ink-2">Search synthetic protocol references</label>
      <input id={id} value={query} onChange={(event) => setQuery(event.target.value)} className="mt-2 min-h-11 w-full rounded-md border border-rule bg-bg px-3" />
      <ol className="mt-4" aria-live="polite">
        {results.map(({ doc, score }) => <li key={doc.id} className="flex flex-wrap justify-between gap-2 border-b border-rule py-2 text-sm"><span>{doc.title}</span><span className="font-mono">{score.toFixed(2)}</span></li>)}
        {results.length === 0 && <li className="text-sm text-ink-2">Enter matching terms to see ranked references.</li>}
      </ol>
      <p className="mt-2 text-sm text-ink-2">This browser exercise ranks words with BM25. The archive prototype uses normalized embeddings and a vector index.</p>
    </>
  );
}

const billing = [
  { snapshot: "April", tier: "Standard", vehicles: 18 }, { snapshot: "April", tier: "Extended", vehicles: 7 },
  { snapshot: "April", tier: "Standard", vehicles: 9 }, { snapshot: "May", tier: "Standard", vehicles: 22 },
  { snapshot: "May", tier: "Extended", vehicles: 11 }, { snapshot: "May", tier: "Standard", vehicles: 10 },
];
const worklogs = [
  { team: "Platform", area: "Integrations", hours: 5 }, { team: "Platform", area: "Reliability", hours: 3 },
  { team: "Data", area: "Integrations", hours: 2 }, { team: "Data", area: "Reporting", hours: 6 },
  { team: "Data", area: "Reporting", hours: 1 },
];
const activity = [
  { week: "Week 1", day: "Monday", minutes: 95 }, { week: "Week 1", day: "Wednesday", minutes: 55 },
  { week: "Week 1", day: "Friday", minutes: 70 }, { week: "Week 2", day: "Tuesday", minutes: 125 },
  { week: "Week 2", day: "Thursday", minutes: 60 }, { week: "Week 2", day: "Friday", minutes: 80 },
];

function aggregate(rows: readonly (readonly [string, number])[]) {
  const totals = new Map<string, number>();
  for (const [key, amount] of rows) totals.set(key, (totals.get(key) ?? 0) + amount);
  return Array.from(totals);
}

function Rollup({ label, options, unit, rows }: {
  label: string; options: readonly string[]; unit: string;
  rows: (selected: string) => readonly (readonly [string, number])[];
}) {
  const id = useId();
  const [selected, setSelected] = useState(options[0]);
  const totals = aggregate(rows(selected));
  return (
    <>
      <label htmlFor={id} className="block text-sm text-ink-2">{label}</label>
      <select id={id} value={selected} onChange={(event) => setSelected(event.target.value)} className="mt-2 min-h-11 w-full rounded-md border border-rule bg-bg px-3">
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
      <dl className="mt-3" aria-live="polite">
        {totals.map(([group, amount]) => <div key={group} className="flex justify-between gap-2 border-b border-rule py-2 text-sm"><dt>{group}</dt><dd>{amount} {unit}</dd></div>)}
        <div className="flex justify-between gap-2 pt-3 font-semibold"><dt>Total</dt><dd>{totals.reduce((total, [, amount]) => total + amount, 0)} {unit}</dd></div>
      </dl>
    </>
  );
}

const inventories = {
  complete: ["default branch", "release tag", "large-file objects"],
  incomplete: ["default branch"],
} as const;

function Migration() {
  const [scenario, setScenario] = useState<keyof typeof inventories>("incomplete");
  const found = new Set<string>(inventories[scenario]);
  return (
    <>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Destination inventory">
        <button type="button" className="btn btn-line" aria-pressed={scenario === "incomplete"} onClick={() => setScenario("incomplete")}>Partial inventory</button>
        <button type="button" className="btn btn-line" aria-pressed={scenario === "complete"} onClick={() => setScenario("complete")}>Complete inventory</button>
      </div>
      <ul className="mt-3" aria-live="polite">
        {inventories.complete.map((item) => <li key={item} className="border-b border-rule py-2 text-sm">{item} · <strong>{found.has(item) ? "Present" : "Needs review"}</strong></li>)}
      </ul>
    </>
  );
}

const paths = [
  ["docs", "architecture.md"], ["src", "api", "handlers.py"], ["src", "domain", "models.py"], ["tests", "smoke", "test_routes.py"],
];

function Structure() {
  const [depth, setDepth] = useState(2);
  const entries = [...new Set(paths.map((entry) => entry.slice(0, depth).join("/")))].sort();
  return (
    <>
      <Slider label="Directory depth" min={1} max={3} value={depth} onChange={setDepth} />
      <ul className="mt-3 space-y-1 rounded-md border border-rule bg-bg-2 p-3 font-mono text-sm" aria-live="polite">
        {entries.map((entry) => <li key={entry}>{entry}</li>)}
      </ul>
    </>
  );
}

const previews = {
  "gps-stop-detection": <Stops />,
  "protocol-document-matching": <References />,
  "fleet-billing-exports": <Rollup label="Billing snapshot" options={["April", "May"]} unit="vehicles" rows={(selected) => billing.filter((row) => row.snapshot === selected).map((row) => [row.tier, row.vehicles])} />,
  "repository-migration": <Migration />,
  "issue-worklog-reporting": <Rollup label="Worklog team" options={["Platform", "Data"]} unit="hours" rows={(selected) => worklogs.filter((row) => row.team === selected).map((row) => [row.area, row.hours])} />,
  "developer-activity-exports": <Rollup label="Activity week" options={["Week 1", "Week 2"]} unit="minutes" rows={(selected) => activity.filter((row) => row.week === selected).map((row) => [row.day, row.minutes])} />,
  "repository-structure-inventory": <Structure />,
} as const;

export default function EngineeringWorkbench() {
  useEffect(() => {
    const section = window.location.hash.slice(1);
    if (archiveProjects.some(({ slug }) => workbenchSectionId(slug) === section)) {
      document.getElementById(section)?.scrollIntoView();
    }
  }, []);

  return (
    <>
      <nav aria-label="Workbench examples" className="flex flex-wrap gap-x-5 gap-y-2 border-b border-rule pb-5">
        {archiveProjects.map(({ slug, name }) => <a key={slug} className="link py-1 text-sm" href={`#${workbenchSectionId(slug)}`}>{name}</a>)}
      </nav>
      <div className="grid gap-4 pt-5 lg:grid-cols-2">
        {archiveProjects.map(({ slug, name, tagline }) => (
          <section key={slug} id={workbenchSectionId(slug)} aria-labelledby={`${slug}-title`} className="min-w-0 rounded-lg border border-rule bg-bg-2 p-5">
            <h3 id={`${slug}-title`} className="text-xl font-semibold">{name}</h3>
            <p className="mb-5 mt-2 text-sm text-ink-2">{tagline}</p>
            {previews[slug]}
          </section>
        ))}
      </div>
    </>
  );
}
