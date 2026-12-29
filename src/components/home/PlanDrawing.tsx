"use client";

import { useCallback, useRef } from "react";
import { PLAN_A } from "@/lib/ml/plans";
import { useCanvasScene, type SceneFrame } from "@/components/visuals/useCanvasScene";

type Pen = CanvasRenderingContext2D;
type Point = [number, number];

/** Axonometric projection of the same sample used in the floor-plan lab. */
function project(x: number, y: number, z: number): Point {
  return [(x - 50) * .86 - (y - 32), (x - 50) * .44 + (y - 32) * .52 - z];
}

function line(c: Pen, a: Point, b: Point, stroke: string, weight = .17) {
  c.strokeStyle = stroke;
  c.lineWidth = weight;
  c.beginPath();
  c.moveTo(...a);
  c.lineTo(...b);
  c.stroke();
}

function plane(c: Pen, z: number) {
  c.save();
  c.transform(.86, .44, -1, .52, -11, -38.64 - z);
}

function blueprint(c: Pen) {
  // The lower drawing retains the furniture and drafting grid.
  for (const z of [-21, -19, -16]) {
    plane(c, z);
    c.fillStyle = z === -16 ? "#0b2950" : "#0c1e39";
    c.fillRect(0, 0, 100, 64);
    c.strokeStyle = z === -16 ? "#80bdff" : "#3477c5";
    c.lineWidth = .22;
    c.strokeRect(0, 0, 100, 64);
    c.restore();
  }
  plane(c, -16);
  c.lineWidth = .09;
  for (let i = 0; i <= 100; i += 2) {
    c.strokeStyle = i % 10 ? "#2563a5" : "#3a80cc";
    c.strokeRect(i, 0, 0, 64);
    if (i < 64) c.strokeRect(0, i, 100, 0);
  }
  for (const { x, y, w, h } of PLAN_A.walls) {
    c.fillStyle = "#2564c7";
    c.fillRect(x, y, w, h);
    c.strokeStyle = "#87d1ff";
    c.lineWidth = .19;
    c.strokeRect(x, y, w, h);
  }
  for (const [x, y, w, h] of PLAN_A.furniture) {
    c.strokeStyle = "#6898d8";
    c.strokeRect(x, y, w, h);
    c.strokeRect(x + .8, y + .8, w - 1.6, h - 1.6);
  }
  for (const room of PLAN_A.rooms) {
    c.font = "1.95px monospace";
    c.textAlign = "center";
    c.fillStyle = "#b8daff";
    c.fillText(room.name, room.x, room.y);
  }
  c.restore();

  // Fine extension lines project the corners between drawing and extracted walls.
  c.setLineDash([.48, .8]);
  for (const { x, y, w, h } of PLAN_A.walls) {
    for (const [a, b] of [[x, y], [x + w, y + h]]) {
      line(c, project(a, b, -16), project(a, b, 19), "#6cb5ff9c", .13);
    }
  }
  c.setLineDash([]);
  // The lifted sheet shows the top face and two visible faces of each wall.
  plane(c, 4);
  c.fillStyle = "#0a2a507a";
  c.fillRect(0, 0, 100, 64);
  c.lineWidth = .12;
  c.strokeStyle = "#4187c5";
  for (let x = 0; x <= 100; x += 5) c.strokeRect(x, 0, 0, 64);
  for (let y = 0; y <= 64; y += 4) c.strokeRect(0, y, 100, 0);
  c.restore();

  const sorted = [...PLAN_A.walls].sort((a, b) => a.x + a.y - b.x - b.y);
  for (const { x, y, w, h } of sorted) {
    for (const [a, b, u, v] of [[x + w, y, x + w, y + h], [x, y + h, x + w, y + h]]) {
      const [left, bottom] = project(a, b, 4);
      const [right, end] = project(u, v, 4);
      const fill = c.createLinearGradient(left, bottom - 15, left, bottom);
      fill.addColorStop(0, a === u ? "#62bcffde" : "#176cffef");
      fill.addColorStop(.34, a === u ? "#2284ecbe" : "#1051dbda");
      fill.addColorStop(1, "#0925646e");
      c.beginPath();
      c.moveTo(left, bottom);
      c.lineTo(right, end);
      c.lineTo(right, end - 15);
      c.lineTo(left, bottom - 15);
      c.closePath();
      c.fillStyle = fill;
      c.fill();
      c.lineWidth = .15;
      c.strokeStyle = "#81ceff";
      c.stroke();
      // Section hatching, in drawing units.
      const steps = Math.floor(Math.hypot(u - a, v - b) * 1.35);
      c.beginPath();
      for (let i = 1; i < steps; i++) {
        const dx = left + (right - left) * i / steps;
        const dy = bottom + (end - bottom) * i / steps;
        c.moveTo(dx, dy - 15);
        c.lineTo(dx, dy);
      }
      c.strokeStyle = "#84d4ff65";
      c.lineWidth = .075;
      c.stroke();
    }
    plane(c, 19);
    c.strokeStyle = "#91d9ff";
    c.shadowColor = "#289cff";
    c.shadowBlur = 9;
    c.lineWidth = .28;
    c.fillStyle = "#b4e3ff";
    c.fillRect(x, y, w, h);
    c.strokeRect(x, y, w, h);
    c.restore();
  }

  // Dimension marks refer to the sample's coordinate space, not physical measurements.
  for (const [x, y] of [[0, 0], [0, 64], [100, 0], [100, 64]]) {
    const [a, b] = project(x, y, 19);
    line(c, [a - 1.4, b], [a + 1.4, b], "white", .32);
    line(c, [a, b - 1.4], [a, b + 1.4], "white", .32);
  }
  plane(c, 19);
  c.strokeStyle = "#6093ce";
  c.lineWidth = .16;
  for (const y of [0, 64]) {
    const offset = y ? 5 : -5;
    c.strokeRect(-3, y + offset, 106, 0);
    for (let x = 0; x <= 100; x += 2) {
      c.strokeRect(x, y + offset, 0, x % 10 === 0 ? 1.9 : .65);
    }
  }
  for (const x of [0, 100]) {
    const offset = x ? 5 : -5;
    c.strokeRect(x + offset, -3, 0, 70);
    for (let y = 0; y <= 64; y += 2) c.strokeRect(x + offset, y, y % 8 === 0 ? 1.9 : .65, 0);
  }
  c.restore();
}

function drawScan(c: Pen, scan: number) {
  const [x, y] = project(scan, 0, 20);
  const [u, v] = project(scan, 64, 20);
  const coverage = c.createLinearGradient(x, y, x, y + 38);
  coverage.addColorStop(0, "#65e1ff77");
  coverage.addColorStop(1, "#1b84ff14");
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.lineTo(u, v + 36);
  c.lineTo(x, y + 36);
  c.closePath();
  c.fillStyle = coverage;
  c.fill();
  line(c, [x, y], [u, v], "#eaffff", .45);
  line(c, [x, y + 36], [u, v + 36], "#6beaff", .33);
  for (const wall of PLAN_A.walls) {
    if (scan < wall.x || scan > wall.x + wall.w) continue;
    const [a, b] = project(scan, wall.y, 19);
    c.beginPath();
    c.arc(a, b, .82, 0, Math.PI * 2);
    c.fillStyle = "white";
    c.fill();
  }
}

export function PlanDrawing() {
  const cached = useRef<HTMLCanvasElement | null>(null);
  const draw = useCallback(({ ctx, width, height, time, pointer }: SceneFrame) => {
    const layer = cached.current ??= document.createElement("canvas");
    // Rasterise geometry only when the view changes size. The scan is the only animated plane.
    if (layer.width !== ctx.canvas.width || layer.height !== ctx.canvas.height) {
      layer.width = ctx.canvas.width;
      layer.height = ctx.canvas.height;
      const pen = layer.getContext("2d");
      if (!pen) return;
      pen.setTransform(ctx.getTransform());
      pen.translate(width / 2, height / 2);
      const unit = Math.min(width / 168, height / 128);
      pen.scale(unit, unit);
      blueprint(pen);
    }
    ctx.save();
    ctx.translate(pointer.x * width * .022, pointer.y * height * .024);
    ctx.drawImage(layer, 0, 0, width, height);
    ctx.translate(width / 2, height / 2);
    const unit = Math.min(width / 168, height / 128);
    ctx.scale(unit, unit);
    drawScan(ctx, 50 + 49 * Math.sin(time * .47 - 1.1));
    ctx.restore();
  }, []);
  const canvas = useCanvasScene(draw, true);
  return <canvas ref={canvas} aria-hidden="true" />;
}
