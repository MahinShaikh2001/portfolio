import type { Box } from "./detection";
import { PH, PLAN_A, PW } from "./plans";

const scale = 2;
const width = PW * scale;
const height = PH * scale;
const pixels = new Uint8Array(width * height).fill(246);

function paint({ x, y, w, h }: Box, tone: number) {
  for (let row = Math.round(y * scale); row < Math.min(height, Math.round((y + h) * scale)); row++) {
    for (let column = Math.round(x * scale); column < Math.min(width, Math.round((x + w) * scale)); column++) {
      pixels[row * width + column] = tone;
    }
  }
}

for (const [x, y, w, h] of PLAN_A.furniture) {
  paint({ x, y, w, h: 0.5 }, 156);
  paint({ x, y: y + h, w, h: 0.5 }, 156);
  paint({ x, y, w: 0.5, h }, 156);
  paint({ x: x + w, y, w: 0.5, h }, 156);
}
PLAN_A.walls.forEach((wall) => paint(wall, 38));

/** Find contiguous dark runs in both orientations and join parallel rows into wall boxes. */
export function scanWalls(cutoff: number, minimum: number): Box[] {
  function scan(vertical: boolean) {
    const rows = vertical ? width : height;
    const columns = vertical ? height : width;
    const boxes: { start: number; end: number; first: number; last: number }[] = [];
    let active: typeof boxes = [];

    for (let row = 0; row < rows; row++) {
      const next: typeof boxes = [];
      let start = -1;
      for (let column = 0; column <= columns; column++) {
        const ink = column < columns && pixels[vertical ? column * width + row : row * width + column] <= cutoff;
        if (ink && start < 0) start = column;
        if (ink || start < 0) continue;
        if (column - start >= minimum * scale) {
          const adjacent = active.find((box) => Math.abs(box.start - start) <= 2 && Math.abs(box.end - column) <= 2);
          if (adjacent) {
            adjacent.last = row;
            next.push(adjacent);
          } else {
            const box = { start, end: column, first: row, last: row };
            next.push(box);
            boxes.push(box);
          }
        }
        start = -1;
      }
      active = next;
    }

    return boxes.filter((box) => box.last > box.first).map(({ start, end, first, last }) => vertical
      ? { x: first / scale, y: start / scale, w: (last - first + 1) / scale, h: (end - start) / scale }
      : { x: start / scale, y: first / scale, w: (end - start) / scale, h: (last - first + 1) / scale });
  }
  return [...scan(false), ...scan(true)];
}
