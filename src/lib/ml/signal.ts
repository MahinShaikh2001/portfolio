/**
 * Illustrative indoor Wi-Fi coverage: log-distance path loss plus a fixed
 * attenuation for every wall the straight line from router to point crosses.
 * Deliberately simple — no reflection, diffraction, materials or multipath.
 */

export type Vec = { x: number; y: number };
export type Wall = { a: Vec; b: Vec };

export type RadioParams = {
  /** Received power at 1 m from the router, dBm. */
  p0: number;
  /** Path-loss exponent (2 = free space, 3–4 = cluttered indoor). */
  n: number;
  /** Loss per wall crossed, dB. */
  wallLoss: number;
};

export const DEFAULT_RADIO: RadioParams = { p0: -32, n: 2.6, wallLoss: 6 };
export const GOOD_DBM = -67;

const cross = (o: Vec, a: Vec, b: Vec) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

/** Proper or touching intersection of segments p1p2 and p3p4. */
export function segmentsIntersect(p1: Vec, p2: Vec, p3: Vec, p4: Vec): boolean {
  const d1 = cross(p3, p4, p1);
  const d2 = cross(p3, p4, p2);
  const d3 = cross(p1, p2, p3);
  const d4 = cross(p1, p2, p4);
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true;
  const on = (p: Vec, q: Vec, r: Vec) =>
    Math.min(p.x, q.x) - 1e-9 <= r.x && r.x <= Math.max(p.x, q.x) + 1e-9 && Math.min(p.y, q.y) - 1e-9 <= r.y && r.y <= Math.max(p.y, q.y) + 1e-9;
  if (d1 === 0 && on(p3, p4, p1)) return true;
  if (d2 === 0 && on(p3, p4, p2)) return true;
  if (d3 === 0 && on(p1, p2, p3)) return true;
  if (d4 === 0 && on(p1, p2, p4)) return true;
  return false;
}

export function wallsCrossed(from: Vec, to: Vec, walls: Wall[]): number {
  let c = 0;
  for (const w of walls) if (segmentsIntersect(from, to, w.a, w.b)) c++;
  return c;
}

export function rssi(router: Vec, p: Vec, walls: Wall[], radio: RadioParams = DEFAULT_RADIO): number {
  const d = Math.max(0.5, Math.hypot(p.x - router.x, p.y - router.y));
  return radio.p0 - 10 * radio.n * Math.log10(d) - radio.wallLoss * wallsCrossed(router, p, walls);
}

export type Grid = { cols: number; rows: number; cell: number; values: Float32Array };

/** Best RSSI from any router at the centre of every grid cell. */
export function coverageGrid(width: number, height: number, cell: number, routers: Vec[], walls: Wall[], radio: RadioParams = DEFAULT_RADIO): Grid {
  const cols = Math.round(width / cell);
  const rows = Math.round(height / cell);
  const values = new Float32Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const p = { x: (c + 0.5) * cell, y: (r + 0.5) * cell };
      let best = -Infinity;
      for (const rt of routers) best = Math.max(best, rssi(rt, p, walls, radio));
      values[r * cols + c] = best;
    }
  }
  return { cols, rows, cell, values };
}

export function fractionAbove(grid: Grid, dbm = GOOD_DBM): number {
  if (!grid.values.length) return 0;
  let n = 0;
  for (const v of grid.values) if (v >= dbm) n++;
  return n / grid.values.length;
}

/** Estimate a position by minimizing the squared RSSI residual against the observed anchors. */
export function estimatePosition(
  width: number, height: number, measurements: { router: Vec; power: number }[],
  walls: Wall[], radio: RadioParams, step = 0.25,
): Vec {
  let best = { x: step / 2, y: step / 2 };
  let error = Infinity;
  for (let y = step / 2; y < height; y += step) {
    for (let x = step / 2; x < width; x += step) {
      const candidate = { x, y };
      const residual = measurements.reduce((sum, { router, power }) => sum + (rssi(router, candidate, walls, radio) - power) ** 2, 0);
      if (residual < error) {
        best = candidate;
        error = residual;
      }
    }
  }
  return best;
}

/**
 * Grid search for the position of router `index` (others fixed) that maximises
 * the fraction of area ≥ GOOD_DBM, tie-broken by mean RSSI. Coarser evaluation grid for speed.
 */
export function suggestPlacement(
  width: number,
  height: number,
  routers: Vec[],
  index: number,
  walls: Wall[],
  radio: RadioParams = DEFAULT_RADIO,
  step = 0.5,
  evalCell = 0.5,
): { pos: Vec; coverage: number } {
  let best = { pos: routers[index], coverage: -1, mean: -Infinity };
  for (let y = step; y < height; y += step) {
    for (let x = step; x < width; x += step) {
      const cand = routers.map((r, i) => (i === index ? { x, y } : r));
      const g = coverageGrid(width, height, evalCell, cand, walls, radio);
      const cov = fractionAbove(g);
      let mean = 0;
      for (const v of g.values) mean += v;
      mean /= g.values.length;
      if (cov > best.coverage + 1e-9 || (Math.abs(cov - best.coverage) <= 1e-9 && mean > best.mean)) best = { pos: { x, y }, coverage: cov, mean };
    }
  }
  return { pos: best.pos, coverage: best.coverage };
}
