export type Position = { x: number; y: number };

/** Density clustering over a small, planar teaching trace. Coordinates are in metres. */
export function clusterStops(points: readonly Position[], radius: number, minSamples: number) {
  const noise = -1;
  const clusters: Position[][] = [];
  const labels: (number | undefined)[] = Array.from({ length: points.length });
  const neighbours = points.map((a) => points.flatMap((b, index) =>
    Math.hypot(a.x - b.x, a.y - b.y) <= radius ? [index] : [],
  ));

  for (let seed = 0; seed < points.length; seed++) {
    if (labels[seed] !== undefined) continue;
    const nearby = neighbours[seed];
    if (nearby.length < minSamples) {
      labels[seed] = noise;
      continue;
    }
    const cluster = clusters.length;
    clusters.push([points[seed]]);
    labels[seed] = cluster;
    const pending = new Set(nearby);
    for (const index of pending) {
      const prior = labels[index];
      if (prior !== undefined && prior !== noise) continue;
      labels[index] = cluster;
      clusters[cluster].push(points[index]);
      if (prior === undefined && neighbours[index].length >= minSamples) {
        neighbours[index].forEach((neighbour) => pending.add(neighbour));
      }
    }
  }

  return {
    labels,
    stops: clusters.map((cluster) => ({
      count: cluster.length,
      x: cluster.reduce((sum, point) => sum + point.x, 0) / cluster.length,
      y: cluster.reduce((sum, point) => sum + point.y, 0) / cluster.length,
    })),
  };
}
