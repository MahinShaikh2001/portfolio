"use client";

import { useRef, useState } from "react";
import { Segmented, Stat } from "@/components/ui/controls";
import { PreviewControls } from "@/components/visuals/PreviewControls";
import { useBeats } from "@/components/visuals/useBeats";
import { shortestRoute, type Road, type RouteMetric } from "@/lib/ml/shortest-route";

const nodes = {
  Depot: { x: 58, y: 156 }, Market: { x: 166, y: 115 }, Station: { x: 283, y: 88 },
  Canal: { x: 241, y: 191 }, Park: { x: 149, y: 48 }, Office: { x: 384, y: 144 },
} as const;
type Node = keyof typeof nodes;
const choices = Object.keys(nodes) as Node[];
const roads = [
  { id: "dm", a: "Depot", b: "Market", km: 3, minutes: 8 },
  { id: "ms", a: "Market", b: "Station", km: 3, minutes: 9 },
  { id: "so", a: "Station", b: "Office", km: 3, minutes: 5 },
  { id: "dc", a: "Depot", b: "Canal", km: 6, minutes: 5 },
  { id: "co", a: "Canal", b: "Office", km: 5, minutes: 6 },
  { id: "dp", a: "Depot", b: "Park", km: 4, minutes: 7 },
  { id: "ps", a: "Park", b: "Station", km: 5, minutes: 7 },
  { id: "mc", a: "Market", b: "Canal", km: 3, minutes: 5 },
] satisfies (Road & { a: Node; b: Node })[];

export default function ShortestRoute() {
  const [from, setFrom] = useState<Node>("Depot");
  const [to, setTo] = useState<Node>("Office");
  const [metric, setMetric] = useState<RouteMetric>("km");
  const [blocked, setBlocked] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const playback = useBeats(ref, 1, 2400);
  const route = shortestRoute(roads.filter(({ id }) => !blocked || id !== "co"), from, to, metric);
  const path = route?.path.map((id) => { const node = nodes[id as Node]; return `${node.x},${node.y}`; }).join(" ") ?? "";

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <figure ref={ref} data-playing={playback.playing} data-highlighted={playback.manual} className="motion-preview live-chart">
        <PreviewControls label="Computed route" playback={playback} />
        <svg key={playback.run} viewBox="0 0 450 237" role="img" aria-label={route ? `Route: ${route.path.join(", ")}. ${route.km} kilometres, ${route.minutes} minutes.` : "No route found"}>
          {roads.map(({ id, a, b, km, minutes }) => {
            const closed = blocked && id === "co";
            return (
              <g key={id}>
                <path d={`M${nodes[a].x} ${nodes[a].y} L${nodes[b].x} ${nodes[b].y}`} stroke={closed ? "var(--fail)" : "var(--rule-strong)"} strokeDasharray={closed ? "5 5" : undefined} strokeWidth={3} />
                <text x={(nodes[a].x + nodes[b].x) / 2} y={(nodes[a].y + nodes[b].y) / 2 - 8} textAnchor="middle" fill={closed ? "var(--fail)" : "var(--ink-2)"} fontSize={11}>{closed ? "Closed" : metric === "km" ? `${km} km` : `${minutes} min`}</text>
              </g>
            );
          })}
          <polyline key={path} className="plot-line lab-trace-path" pathLength="1" points={path} stroke="var(--signal)" strokeWidth={playback.manual ? 6 : 4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {choices.map((node) => (
            <g key={node}>
              <circle cx={nodes[node].x} cy={nodes[node].y} r={7} fill="var(--bg)" stroke={route?.path.includes(node) ? "var(--signal)" : "var(--ink-2)"} strokeWidth={2} />
              <text x={nodes[node].x} y={nodes[node].y + 22} textAnchor="middle" fill="var(--ink)" fontSize={13}>{node}</text>
            </g>
          ))}
        </svg>
        <figcaption className="text-sm text-ink-2">A fictional road network. The browser uses Dijkstra’s algorithm to compute the selected route.</figcaption>
      </figure>
      <div className="grid content-start gap-4">
        <label className="grid gap-1 text-sm text-ink-2">Start<select className="min-h-11 rounded-md border border-rule bg-bg px-3 text-ink" value={from} onChange={(event) => setFrom(event.target.value as Node)}>{choices.map((node) => <option key={node}>{node}</option>)}</select></label>
        <label className="grid gap-1 text-sm text-ink-2">Destination<select className="min-h-11 rounded-md border border-rule bg-bg px-3 text-ink" value={to} onChange={(event) => setTo(event.target.value as Node)}>{choices.map((node) => <option key={node}>{node}</option>)}</select></label>
        <Segmented label="Optimize for" value={metric} onChange={setMetric} options={[{ value: "km", label: "Shortest distance" }, { value: "minutes", label: "Fastest time" }]} />
        <label className="flex items-center gap-2"><input type="checkbox" checked={blocked} onChange={(event) => setBlocked(event.target.checked)} /> Close Canal–Office road</label>
        <div role="status" className="grid grid-cols-2 gap-4 rounded-lg border border-rule bg-bg-2 p-4">
          {route ? <><Stat label="Distance" value={`${route.km} km`} /><Stat label="Travel time" value={`${route.minutes} min`} /></> : <p>No route available.</p>}
        </div>
      </div>
    </div>
  );
}
