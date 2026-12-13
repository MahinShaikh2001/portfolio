/**
 * Object-detection metrics: IoU, greedy matching at an IoU threshold,
 * precision/recall at a confidence threshold, PR curve and AP (all-point interpolation).
 */

export type Box = { x: number; y: number; w: number; h: number };
export type Detection = Box & { id: string; score: number };
export type GroundTruth = Box & { id: string };

export function iou(a: Box, b: Box): number {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.w, b.x + b.w);
  const y2 = Math.min(a.y + a.h, b.y + b.h);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  const union = a.w * a.h + b.w * b.h - inter;
  return union > 0 ? inter / union : 0;
}

export type MatchResult = {
  /** detection id → matched ground-truth id (TP) or null (FP). Only detections ≥ threshold. */
  assignment: Map<string, { gt: string | null; iou: number }>;
  tp: number;
  fp: number;
  fn: number;
  precision: number;
  recall: number;
  missed: string[];
};

/**
 * Greedy matching, highest score first: each detection takes the unmatched
 * ground truth with the highest IoU; it is a TP if that IoU ≥ iouThr.
 * Duplicates of an already-matched object are FPs (standard VOC/COCO rule).
 */
export function matchAt(dets: Detection[], gts: GroundTruth[], confThr: number, iouThr = 0.5): MatchResult {
  const kept = dets.filter((d) => d.score >= confThr).sort((a, b) => b.score - a.score);
  const used = new Set<string>();
  const assignment = new Map<string, { gt: string | null; iou: number }>();
  let tp = 0;
  for (const d of kept) {
    let best: GroundTruth | null = null;
    let bestIou = 0;
    for (const g of gts) {
      if (used.has(g.id)) continue;
      const v = iou(d, g);
      if (v > bestIou) {
        bestIou = v;
        best = g;
      }
    }
    if (best && bestIou >= iouThr) {
      used.add(best.id);
      tp++;
      assignment.set(d.id, { gt: best.id, iou: bestIou });
    } else {
      assignment.set(d.id, { gt: null, iou: bestIou });
    }
  }
  const fp = kept.length - tp;
  const fn = gts.length - tp;
  return {
    assignment,
    tp,
    fp,
    fn,
    precision: kept.length ? tp / kept.length : 1,
    recall: gts.length ? tp / gts.length : 1,
    missed: gts.filter((g) => !used.has(g.id)).map((g) => g.id),
  };
}

export type PRPoint = { score: number; precision: number; recall: number };

/** Precision/recall after admitting each detection in descending score order. */
export function prCurve(dets: Detection[], gts: GroundTruth[], iouThr = 0.5): PRPoint[] {
  const sorted = [...dets].sort((a, b) => b.score - a.score);
  const used = new Set<string>();
  let tp = 0;
  const pts: PRPoint[] = [];
  sorted.forEach((d, i) => {
    let best: GroundTruth | null = null;
    let bestIou = 0;
    for (const g of gts) {
      if (used.has(g.id)) continue;
      const v = iou(d, g);
      if (v > bestIou) {
        bestIou = v;
        best = g;
      }
    }
    if (best && bestIou >= iouThr) {
      used.add(best.id);
      tp++;
    }
    pts.push({ score: d.score, precision: tp / (i + 1), recall: gts.length ? tp / gts.length : 0 });
  });
  return pts;
}

/**
 * Average precision with all-point interpolation (VOC 2010+ style): area under
 * the precision envelope (max precision at recall ≥ r) as a step function of recall.
 */
export function averagePrecision(curve: PRPoint[]): number {
  if (!curve.length) return 0;
  const r = [0, ...curve.map((p) => p.recall), 1];
  const p = [0, ...curve.map((q) => q.precision), 0];
  for (let i = p.length - 2; i >= 0; i--) p[i] = Math.max(p[i], p[i + 1]);
  let ap = 0;
  for (let i = 1; i < r.length; i++) if (r[i] !== r[i - 1]) ap += (r[i] - r[i - 1]) * p[i];
  return ap;
}
