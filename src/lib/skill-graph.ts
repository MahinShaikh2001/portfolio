import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY, type SimulationNodeDatum } from "d3-force";
import { skills } from "@/content/skills";
import { allProjects } from "@/content/projects";

/**
 * Skill ↔ project graph layout. Runs on the server (the /skills page is static), so the client
 * receives plain coordinates and never ships d3-force or runs the simulation during hydration.
 */
export const SKILL_GRAPH_W = 1000;
export const SKILL_GRAPH_H = 760;

export type GraphNode = { id: string; label: string; type: "project" | "skill"; category?: string; x: number; y: number };
/** Links reference nodes by index into `nodes`. */
export type SkillGraph = { nodes: GraphNode[]; links: { s: number; t: number }[] };

type SimNode = SimulationNodeDatum & Omit<GraphNode, "x" | "y">;
type SimLink = { source: string | SimNode; target: string | SimNode };

export function layoutSkillGraph(): SkillGraph {
  const nodes: SimNode[] = [
    ...allProjects.map((p) => ({ id: `p:${p.slug}`, label: p.name, type: "project" as const })),
    ...skills.filter((s) => s.projects.length).map((s) => ({ id: `s:${s.name}`, label: s.name, type: "skill" as const, category: s.category })),
  ];
  const links: SimLink[] = skills.flatMap((s) => s.projects.map((p) => ({ source: `s:${s.name}`, target: `p:${p}` })));
  // d3-force "jiggles" overlapping nodes with Math.random; a seeded source keeps the layout reproducible.
  let seed = 1234567;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const sim = forceSimulation(nodes)
    .randomSource(rand)
    .force("link", forceLink<SimNode, SimLink>(links).id((d) => d.id).distance(70).strength(0.5))
    .force("charge", forceManyBody().strength(-220))
    .force("collide", forceCollide<SimNode>((d) => (d.type === "project" ? 46 : 10 + d.label.length * 2.6)).iterations(3))
    .force("x", forceX(0).strength(0.06))
    .force("y", forceY(0).strength(0.09))
    .stop();
  for (let i = 0; i < 320; i++) sim.tick();
  const xs = nodes.map((n) => n.x ?? 0);
  const ys = nodes.map((n) => n.y ?? 0);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const sx = (SKILL_GRAPH_W - 140) / (maxX - minX || 1);
  const sy = (SKILL_GRAPH_H - 80) / (maxY - minY || 1);
  const round = (v: number) => Math.round(v * 100) / 100;
  const out: GraphNode[] = nodes.map(({ id, label, type, category, x, y }) => ({
    id,
    label,
    type,
    ...(category ? { category } : {}),
    x: round(70 + ((x ?? 0) - minX) * sx),
    y: round(40 + ((y ?? 0) - minY) * sy),
  }));
  const index = new Map(out.map((n, i) => [n.id, i]));
  return {
    nodes: out,
    links: (links as { source: SimNode; target: SimNode }[]).map((l) => ({ s: index.get(l.source.id)!, t: index.get(l.target.id)! })),
  };
}
