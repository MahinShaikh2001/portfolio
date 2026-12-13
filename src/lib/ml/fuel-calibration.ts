export type CalibrationPoint = { reading: number; litres: number };

/** Interpolate between measured reference points. Values outside the table clamp to its endpoints. */
export function calibratedLitres(reading: number, points: readonly CalibrationPoint[]): number {
  const first = points[0];
  if (!first) return 0;
  if (reading <= first.reading) return first.litres;
  for (let i = 1; i < points.length; i++) {
    const end = points[i];
    if (reading <= end.reading) {
      const start = points[i - 1];
      const fraction = (reading - start.reading) / (end.reading - start.reading);
      return start.litres + fraction * (end.litres - start.litres);
    }
  }
  return points[points.length - 1].litres;
}
