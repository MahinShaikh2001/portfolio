"use client";

import { useEffect, useId, useState } from "react";
import { archiveProjects, workbenchSectionId } from "@/content/archive-projects";
import { Button, Slider } from "@/components/ui/controls";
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
  const max = Math.max(1, ...totals.map(([, amount]) => amount));
  return (
    <>
      <label htmlFor={id} className="block text-sm text-ink-2">{label}</label>
      <select id={id} value={selected} onChange={(event) => setSelected(event.target.value)} className="mt-2 min-h-11 w-full rounded-md border border-rule bg-bg px-3">
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
      <dl className="mt-3" aria-live="polite">
        {totals.map(([group, amount]) => <div key={group} className="grid grid-cols-[1fr_auto] items-center gap-2 border-b border-rule py-3 text-sm"><dt>{group}</dt><dd>{amount} {unit}</dd><div className="rollup-track" aria-hidden="true"><span style={{ width: `${100 * amount / max}%` }} /></div></div>)}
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

const supportPages = [
  { id: "position", title: "Position reporting", text: "A position update contains a timestamp, latitude, longitude and satellite status.", path: "/guides/position" },
  { id: "temperature", title: "Temperature alarms", text: "A temperature probe triggers an alarm when a reading crosses the configured threshold.", path: "/guides/temperature" },
  { id: "retry", title: "Delivery retries", text: "A missed acknowledgement starts a retry. The receiver checks the event identifier before accepting it.", path: "/guides/delivery" },
];

function DocumentationIndex() {
  const [index, setIndex] = useState<BM25<(typeof supportPages)[number]> | null>(null);
  const [query, setQuery] = useState("position latitude");
  const results = index && query.trim() ? index.search(query, supportPages.length) : [];
  return (
    <div className="grid gap-3">
      <p className="text-sm text-ink-2">Index three fictional support pages, then search the extracted text.</p>
      <div><Button onClick={() => setIndex(new BM25(supportPages))}>Build sample index</Button></div>
      <p role="status" className="text-sm">{index ? "3 pages indexed" : "3 pages ready to index"}</p>
      <label className="grid gap-2 text-sm">Documentation query
        <input value={query} onChange={(event) => setQuery(event.target.value)} className="min-h-11 w-full rounded-md border border-rule bg-bg px-3" />
      </label>
      {index && (
        <ol aria-label="Ranked support pages" className="grid gap-2">
          {results.map(({ doc, score }) => (
            <li key={doc.id} className="rounded-md border border-rule bg-bg p-3 text-sm">
              <strong>{doc.title}</strong> · <span className="font-mono">{score.toFixed(2)}</span>
              <p className="mt-1 text-ink-2">{doc.text}</p>
              <p className="mt-1 font-mono text-xs text-ink-3">{doc.path}</p>
            </li>
          ))}
          {results.length === 0 && <li className="text-sm text-ink-2">No matching pages.</li>}
        </ol>
      )}
    </div>
  );
}

const devicePartitions = [
  { label: "Latest", ids: ["Device A", "Device A", "Device B", null] },
  { label: "Previous", ids: ["Device A", "Device C", "Device D", null] },
];

function DeviceInventory() {
  const [days, setDays] = useState(2);
  const selected = devicePartitions.slice(0, days);
  const rows = selected.flatMap(({ ids }) => ids);
  const valid = rows.filter((value): value is string => value !== null);
  const identifiers = Array.from(new Set(valid));
  return (
    <div className="grid gap-3">
      <Slider label="Daily partitions" min={1} max={2} value={days} onChange={setDays} />
      <p aria-live="polite" className="text-sm">{identifiers.length} unique devices · {valid.length - identifiers.length} duplicates · {rows.length - valid.length} missing identifiers</p>
      <ul aria-label="Sample CSV rows" className="rounded-md border border-rule bg-bg p-3 font-mono text-sm">
        {identifiers.map((id) => <li key={id}>{id}</li>)}
      </ul>
    </div>
  );
}

const reportPeriods = [
  { name: "April", vehicles: 14, downtime: 95 },
  { name: "May", vehicles: 19, downtime: 64 },
];

function ReportPublishing() {
  const [period, setPeriod] = useState(0);
  const [summary, setSummary] = useState(true);
  const { name, vehicles, downtime } = reportPeriods[period];
  return (
    <div className="grid gap-3">
      <label className="grid gap-2 text-sm">Report period
        <select value={period} onChange={(event) => setPeriod(Number(event.target.value))} className="min-h-11 rounded-md border border-rule bg-bg px-3">
          {reportPeriods.map(({ name }, index) => <option key={name} value={index}>{name}</option>)}
        </select>
      </label>
      <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={summary} onChange={(event) => setSummary(event.target.checked)} /> Show summary</label>
      <article aria-label="Sample rendered report" className="rounded-md border border-rule bg-bg p-4">
        <h4 className="font-semibold">{name} fleet report</h4>
        <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
          <div><dt>Vehicles processed</dt><dd className="font-mono">{vehicles}</dd></div>
          <div><dt>Downtime</dt><dd className="font-mono">{Math.floor(downtime / 60)}h {downtime % 60}m</dd></div>
        </dl>
        {summary && <p className="mt-3 border-t border-rule pt-3 text-sm text-ink-2">Average downtime was {(downtime / vehicles).toFixed(1)} minutes per vehicle.</p>}
      </article>
    </div>
  );
}

const previews = {
  "documentation-indexing": <DocumentationIndex />,
  "device-inventory-export": <DeviceInventory />,
  "report-insight-publishing": <ReportPublishing />,
  "gps-stop-detection": <Stops />,
  "protocol-document-matching": <References />,
  "fleet-billing-exports": <Rollup label="Billing snapshot" options={["April", "May"]} unit="vehicles" rows={(selected) => billing.filter((row) => row.snapshot === selected).map((row) => [row.tier, row.vehicles])} />,
  "repository-migration": <Migration />,
  "issue-worklog-reporting": <Rollup label="Worklog team" options={["Platform", "Data"]} unit="hours" rows={(selected) => worklogs.filter((row) => row.team === selected).map((row) => [row.area, row.hours])} />,
  "developer-activity-exports": <Rollup label="Activity week" options={["Week 1", "Week 2"]} unit="minutes" rows={(selected) => activity.filter((row) => row.week === selected).map((row) => [row.day, row.minutes])} />,
  "repository-structure-inventory": <Structure />,
} as const;

export default function EngineeringWorkbench({ projectSlug }: { projectSlug?: string }) {
  useEffect(() => {
    if (projectSlug) return;
    const section = window.location.hash.slice(1);
    if (archiveProjects.some(({ slug }) => workbenchSectionId(slug) === section)) {
      document.getElementById(section)?.scrollIntoView();
    }
  }, [projectSlug]);

  const projects = projectSlug ? archiveProjects.filter(({ slug }) => slug === projectSlug) : archiveProjects;

  return (
    <>
      {!projectSlug && <nav aria-label="Workbench examples" className="flex flex-wrap gap-x-5 gap-y-2 border-b border-rule pb-5">
        {archiveProjects.map(({ slug, name }) => <a key={slug} className="link py-1 text-sm" href={`#${workbenchSectionId(slug)}`}>{name}</a>)}
      </nav>}
      <div className={projectSlug ? "grid gap-4" : "grid gap-4 pt-5 lg:grid-cols-2"}>
        {projects.map(({ slug, name, tagline }) => (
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
