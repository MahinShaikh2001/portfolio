"use client";

import { useCallback } from "react";
import { useCanvasScene, type SceneFrame } from "@/components/visuals/useCanvasScene";

type Point = { x: number; y: number; z: number };
type ScreenPoint = Point & { scale: number };
type Mode = "network" | "inference";
const TAU = Math.PI * 2;
const count = 460;

const sphere = Array.from({ length: count }, (_, index): Point => {
  const y = 1 - 2 * (index + .5) / count;
  const radius = Math.sqrt(1 - y * y);
  const angle = index * Math.PI * (3 - Math.sqrt(5));
  return { x: Math.cos(angle) * radius, y, z: Math.sin(angle) * radius };
});
const links = sphere.flatMap((point, i) =>
  sphere.map((other, j) => ({ j, distance: Math.hypot(point.x - other.x, point.y - other.y, point.z - other.z) }))
    .filter(({ j, distance }) => j > i && distance < .225)
    .map(({ j }) => [i, j] as const),
);
const layerSizes = [5, 9, 11, 9, 5];
const layers = layerSizes.map((size, layer) => Array.from({ length: size }, (_, index): Point => ({
  x: (layer - 2) * .65,
  y: (index - (size - 1) / 2) * .19,
  z: .15 * Math.sin(index * 1.7 + layer),
})));
const inferencePoints = layers.flat();
const inferenceLinks = layers.slice(0, -1).flatMap((layer, index) => {
  const offset = layerSizes.slice(0, index).reduce((sum, size) => sum + size, 0);
  return layer.flatMap((_, i) => layers[index + 1].map((_, j) => [offset + i, offset + layer.length + j] as const));
});
const interior = Array.from({ length: 280 }, (_, i): Point => {
  const y = 1 - 2 * (i + .5) / 280;
  const angle = i * Math.PI * (3 - Math.sqrt(5));
  const radius = .18 + .49 * Math.sqrt((i * .61803398875) % 1);
  const cross = Math.sqrt(1 - y * y);
  return { x: radius * cross * Math.cos(angle), y: radius * y, z: radius * cross * Math.sin(angle) };
});

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  ctx.beginPath();
  ctx.fillStyle = color;
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
}

function renderCore({ ctx, width, height, time, pointer }: SceneFrame, mode: Mode) {
  const infer = mode === "inference";
  const unit = Math.min(width * .30, height * .36);
  const cx = width * .51, cy = height * .50;
  const rotation = time * .17 + pointer.x * .44;
  const tilt = -.23 + pointer.y * .25;
  const project = ({ x, y, z }: Point): ScreenPoint => {
    const rx = x * Math.cos(rotation) - z * Math.sin(rotation);
    const rz = x * Math.sin(rotation) + z * Math.cos(rotation);
    const ry = y * Math.cos(tilt) - rz * Math.sin(tilt);
    const depth = y * Math.sin(tilt) + rz * Math.cos(tilt);
    const scale = 3.7 / (3.7 - depth);
    return { x: cx + rx * unit * scale, y: cy + ry * unit * scale, z: depth, scale };
  };
  const inferenceProject = ({ x, y, z }: Point): ScreenPoint => ({
    x: cx + x * unit * .95 + z * pointer.x * 18, y: cy + y * unit + x * pointer.y * 6, z, scale: 1,
  });

  // An optical halo behind the structure gives the moving geometry depth.
  const halo = ctx.createRadialGradient(cx, cy, unit * .16, cx, cy, unit * 1.7);
  halo.addColorStop(0, "#2465ce35");
  halo.addColorStop(.46, "#1048ad19");
  halo.addColorStop(1, "#1048ad00");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, width, height);

  // A static coordinate grid and moving data packets are built from the same 3D camera.
  ctx.lineWidth = .7;
  for (let i = 0; i < 4; i++) {
    ctx.strokeStyle = "rgba(107,153,217,.12)";
    ctx.beginPath();
    ctx.arc(cx, cy, unit * (1.26 + i * .15), 0, TAU);
    ctx.stroke();
  }
  for (let i = 0; i < 96; i++) {
    const a = i * TAU / 96;
    const inner = unit * (i % 8 === 0 ? 1.63 : 1.69);
    const outer = unit * 1.73;
    ctx.strokeStyle = i % 8 === 0 ? "#90baff65" : "#45658c4a";
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
    ctx.stroke();
  }

  if (!infer) {
    const core = ctx.createRadialGradient(cx - unit * .17, cy - unit * .24, 1, cx, cy, unit * .87);
    core.addColorStop(0, "#8cceff62");
    core.addColorStop(.22, "#1c5eae70");
    core.addColorStop(.76, "#091522c9");
    core.addColorStop(1, "#0b142800");
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, unit * .93, 0, TAU);
    ctx.fill();

    // An illuminated interior connects to the outer graph. Depth, rotation and
    // traveling activations are calculated for each point, independently of the shell.
    const innerPoints = interior.map(project);
    const outerPoints = sphere.map(project);
    for (let i = 0; i < innerPoints.length; i++) {
      const p = innerPoints[i];
      const q = innerPoints[(i + 34) % innerPoints.length];
      const activation = Math.pow(Math.max(0, Math.sin(time * 2.3 - i * .073)), 8);
      ctx.strokeStyle = `rgba(72,153,255,${.035 + activation * .36})`;
      ctx.lineWidth = .6 + activation * .65;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
      if (i % 9 === 0) {
        const outer = outerPoints[(i * 7) % count];
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(outer.x, outer.y);
        ctx.stroke();
        const phase = (time * .44 + i * .117) % 1;
        const x = p.x + (outer.x - p.x) * phase;
        const y = p.y + (outer.y - p.y) * phase;
        dot(ctx, x, y, 6, "#4c9fff22");
        dot(ctx, x, y, 1.9, "#a7dcff");
      }
      if (activation > .6) dot(ctx, p.x, p.y, 4 + activation * 2, "#4b9fff25");
      dot(ctx, p.x, p.y, (.7 + activation * 1.6) * p.scale, `rgba(148,207,255,${.22 + activation * .72})`);
    }

    for (let ring = 0; ring < 3; ring++) {
      const inclination = .4 + ring * 1.03;
      const orbit = (angle: number) => project({
        x: Math.cos(angle) * (1.31 + ring * .09),
        y: Math.sin(angle) * Math.cos(inclination) * (1.31 + ring * .09),
        z: Math.sin(angle) * Math.sin(inclination) * (1.31 + ring * .09),
      });
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const p = orbit(i / 100 * TAU);
        if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = "rgba(120,181,255,.28)";
      ctx.lineWidth = 1;
      ctx.stroke();
      const comet = time * (.8 - ring * .16) + ring * 2.1;
      for (let i = 0; i < 44; i++) {
        const p = orbit(comet - i * .025);
        dot(ctx, p.x, p.y, (1 - i / 44) * 2.8 * p.scale, `rgba(140,204,255,${.9 * (1 - i / 44)})`);
      }
      const head = orbit(comet);
      dot(ctx, head.x, head.y, 3.2, "#e5f6ff");
    }
  }

  const points = (infer ? inferencePoints : sphere).map(infer ? inferenceProject : project);
  const edges = infer ? inferenceLinks : links;
  edges.forEach(([a, b], i) => {
    const p = points[a], q = points[b];
    const front = infer ? .5 : Math.max(.07, (.95 + (p.z + q.z) * .5) / 2);
    const active = Math.pow(Math.max(0, Math.cos(time * 1.3 - a * .079)), 9);
    ctx.strokeStyle = `rgba(108,174,255,${front * (infer ? .24 : .54) + active * .26})`;
    ctx.lineWidth = .45 + front * .7;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(q.x, q.y);
    ctx.stroke();
    if (i % (infer ? 9 : 8) !== 0) return;
    const phase = (time * .56 + i * .137) % 1;
    const x = p.x + (q.x - p.x) * phase;
    const y = p.y + (q.y - p.y) * phase;
    dot(ctx, x, y, 1.4 + front * 1.1, `rgba(149,217,255,${.45 + front * .55})`);
  });

  points.map((p, i) => ({ p, i })).sort((a, b) => a.p.z - b.p.z).forEach(({ p, i }) => {
    const front = infer ? .85 : Math.max(.15, (p.z + 1) * .5);
    const wave = Math.pow(Math.max(0, Math.cos(time * 2.1 - i * .13)), 8);
    const radius = (infer ? 3.5 : .85 + (i % 9 === 0 ? 1.6 : 0)) * p.scale;
    if (wave > .35 || i % 17 === 0) {
      dot(ctx, p.x, p.y, radius * 3.2, `rgba(65,151,255,${.09 + wave * .12})`);
    }
    dot(ctx, p.x, p.y, radius, `rgba(183,219,255,${.28 + front * .55 + wave * .15})`);
    if (i % 17 === 0) {
      ctx.shadowColor = "#65b5ff";
      ctx.shadowBlur = 12;
      dot(ctx, p.x, p.y, radius * .85, "#f5fbff");
      ctx.shadowBlur = 0;
    }
  });

  // Data trails pass beyond the neural object into the surrounding coordinate field.
  for (let i = 0; i < 16; i++) {
    const a = i * TAU / 16 + .15;
    const start = unit * 1.36;
    const end = unit * (1.82 + (i % 3) * .16);
    const pos = start + (end - start) * ((time * .23 + i * .21) % 1);
    ctx.strokeStyle = "#78adfc25";
    ctx.lineWidth = .7;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * start, cy + Math.sin(a) * start);
    ctx.lineTo(cx + Math.cos(a) * end, cy + Math.sin(a) * end);
    ctx.stroke();
    dot(ctx, cx + Math.cos(a) * pos, cy + Math.sin(a) * pos, 1.5, "#81baff");
  }
}

export function NeuralCore({ mode }: { mode: Mode }) {
  const draw = useCallback((frame: SceneFrame) => renderCore(frame, mode), [mode]);
  const canvas = useCanvasScene(draw, true);
  return <canvas ref={canvas} className="neural-canvas" aria-hidden="true" />;
}
