export const HOG_SIZE = 64;
export const HOG_CELL = 8;
export const HOG_BINS = 9;
export const HOG_SIDE = HOG_SIZE / HOG_CELL;
export const HOG_BIN_ANGLE = 180 / HOG_BINS;

export type HogPattern = "edge" | "stripes" | "corner";

export function makeHogImage(angle: number, pattern: HogPattern, contrast: number) {
  const radians = angle * Math.PI / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const image = new Float32Array(HOG_SIZE * HOG_SIZE);

  for (let y = 0; y < HOG_SIZE; y++) {
    for (let x = 0; x < HOG_SIZE; x++) {
      const dx = x - (HOG_SIZE - 1) / 2;
      const dy = y - (HOG_SIZE - 1) / 2;
      const along = dx * cos + dy * sin;
      const across = dy * cos - dx * sin;
      const light = pattern === "stripes"
        ? Math.cos(along * Math.PI / 8)
        : Math.tanh((pattern === "corner" ? Math.min(along + 6, across + 6) : along) / 1.25);
      image[y * HOG_SIZE + x] = 0.5 + light * contrast / 2;
    }
  }
  return image;
}

export function extractHog(image: Float32Array) {
  if (image.length !== HOG_SIZE * HOG_SIZE) throw new RangeError("Expected a 64 by 64 grayscale image");
  const cells = Array.from({ length: HOG_SIDE * HOG_SIDE }, () => new Float32Array(HOG_BINS));
  const totals = new Float64Array(HOG_BINS);

  for (let y = 1; y < HOG_SIZE - 1; y++) {
    for (let x = 1; x < HOG_SIZE - 1; x++) {
      const at = y * HOG_SIZE + x;
      const gx = image[at + 1] - image[at - 1];
      const gy = image[at + HOG_SIZE] - image[at - HOG_SIZE];
      const magnitude = Math.hypot(gx, gy);
      const degrees = (Math.atan2(gy, gx) * 180 / Math.PI + 180) % 180;
      const bin = degrees / HOG_BIN_ANGLE;
      const lower = Math.floor(bin);
      const upper = (lower + 1) % HOG_BINS;
      const fraction = bin - lower;
      const cell = cells[Math.floor(y / HOG_CELL) * HOG_SIDE + Math.floor(x / HOG_CELL)];
      cell[lower] += magnitude * (1 - fraction);
      cell[upper] += magnitude * fraction;
      totals[lower] += magnitude * (1 - fraction);
      totals[upper] += magnitude * fraction;
    }
  }

  // Adjacent 2 by 2 blocks overlap. Each block gets its own L2-Hys normalisation.
  const descriptor = new Float32Array((HOG_SIDE - 1) ** 2 * 4 * HOG_BINS);
  let offset = 0;
  for (let y = 0; y < HOG_SIDE - 1; y++) {
    for (let x = 0; x < HOG_SIDE - 1; x++) {
      const start = y * HOG_SIDE + x;
      const block = [...cells[start], ...cells[start + 1], ...cells[start + HOG_SIDE], ...cells[start + HOG_SIDE + 1]];
      const norm = Math.hypot(...block, 1e-6);
      const clipped = block.map((value) => Math.min(value / norm, 0.2));
      const clippedNorm = Math.hypot(...clipped, 1e-6);
      for (const value of clipped) descriptor[offset++] = value / clippedNorm;
    }
  }
  return { cells, totals, descriptor };
}
