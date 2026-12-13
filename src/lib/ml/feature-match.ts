export const enrolled = [0.9, 0.2, 0.9, 0.2, 0.9, 0.2] as const;

export const probes = {
  similar: [0.92, 0.26, 0.83, 0.24, 0.88, 0.23],
  different: [0.2, 0.9, 0.2, 0.9, 0.2, 0.9],
} as const;

export function featureSimilarity(reference: readonly number[], probe: readonly number[]): number {
  const dot = reference.reduce((prior, value, index) => prior + value * probe[index], 0);
  const length = Math.hypot(...reference) * Math.hypot(...probe);
  return length > 0 ? Math.min(1, Math.max(-1, dot / length)) : 0;
}
