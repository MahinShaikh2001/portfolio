export type Road = { id: string; a: string; b: string; km: number; minutes: number };
export type RouteMetric = "km" | "minutes";

/** Dijkstra's algorithm over a small, bidirectional graph with positive edge weights. */
export function shortestRoute(roads: readonly Road[], from: string, to: string, metric: RouteMetric) {
  const unsettled = new Set([from, to, ...roads.flatMap(({ a, b }) => [a, b])]);
  const costs = new Map<string, number>([[from, 0]]);
  const previous = new Map<string, { node: string; road: Road }>();
  const cost = (node: string) => costs.get(node) ?? Infinity;

  while (unsettled.size) {
    const node = Array.from(unsettled).reduce((best, candidate) => cost(candidate) < cost(best) ? candidate : best);
    if (!Number.isFinite(cost(node))) return null;
    if (node === to) break;
    unsettled.delete(node);
    for (const road of roads) {
      const neighbour = road.a === node ? road.b : road.b === node ? road.a : null;
      if (neighbour === null || !unsettled.has(neighbour)) continue;
      const total = cost(node) + road[metric];
      if (total >= cost(neighbour)) continue;
      costs.set(neighbour, total);
      previous.set(neighbour, { node, road });
    }
  }

  const path = [to];
  const links: Road[] = [];
  for (let step = previous.get(path[0]); step; step = previous.get(step.node)) {
    path.unshift(step.node);
    links.unshift(step.road);
  }
  return {
    path,
    roadIds: links.map(({ id }) => id),
    km: links.reduce((sum, road) => sum + road.km, 0),
    minutes: links.reduce((sum, road) => sum + road.minutes, 0),
  };
}
