"use client";

import { useCallback } from "react";
import { PLAN_A, DETECTIONS } from "@/lib/ml/plans";
import { shortestRoute, type Road } from "@/lib/ml/shortest-route";
import { assign, engineReadings, run } from "@/lib/ml/kmeans";
import { calibratedLitres } from "@/lib/ml/fuel-calibration";
import { detectAnomalies, generateFuel } from "@/lib/ml/anomaly";
import { featureSimilarity, enrolled, probes } from "@/lib/ml/feature-match";
import { coverageGrid, DEFAULT_RADIO, estimatePosition, rssi } from "@/lib/ml/signal";
import { clusterStops } from "@/lib/ml/stop-clusters";
import { useCanvasScene, type SceneFrame } from "./useCanvasScene";

type Context = CanvasRenderingContext2D;
const blue = "#72b5ff";
const silver = "#e4edf9";
const muted = "#93a7bf";
const grid = "#344659";

function line(ctx: Context, x1: number, y1: number, x2: number, y2: number, color = grid, width = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}
function circle(ctx: Context, x: number, y: number, radius: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}
function label(ctx: Context, text: string, x: number, y: number, color = muted, size = 13) {
  ctx.font = `500 ${size}px "Segoe UI", sans-serif`;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}
function panel(ctx: Context, x: number, y: number, w: number, h: number, active = false) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 7);
  ctx.fillStyle = active ? "#173558" : "#111d2a";
  ctx.fill();
  ctx.strokeStyle = active ? blue : grid;
  ctx.lineWidth = active ? 1.5 : 1;
  ctx.stroke();
}
function beam(ctx: Context, x1: number, y1: number, x2: number, y2: number, phase: number) {
  line(ctx, x1, y1, x2, y2, "#42658b", 1.4);
  const x = x1 + (x2 - x1) * phase, y = y1 + (y2 - y1) * phase;
  circle(ctx, x, y, 9, "#4c9eff24");
  circle(ctx, x, y, 3.6, "#b9e4ff");
}

function agent(ctx: Context, t: number) {
  const stages = ["Request", "Intent", "Dispatch", "Booking"];
  const current = Math.floor(t * .78) % stages.length;
  const phase = (t * .78) % 1;
  panel(ctx, 34, 80, 146, 194);
  label(ctx, "Sample conversation", 48, 106, silver, 14);
  panel(ctx, 47, 124, 114, 37);
  label(ctx, "Kitchen leak", 58, 147, silver);
  panel(ctx, 61, 176, 105, 42, true);
  label(ctx, "Find a plumber", 68, 194, silver, 12);
  label(ctx, "nearby", 68, 209, silver, 12);
  beam(ctx, 181, 177, 226, 177, phase);
  stages.forEach((stage, i) => {
    const y = 50 + i * 72;
    panel(ctx, 226, y, 154, 48, current === i);
    circle(ctx, 244, y + 24, 4, current >= i ? blue : grid);
    label(ctx, stage, 256, y + 29, current === i ? silver : muted, 15);
    if (i < stages.length - 1) beam(ctx, 303, y + 48, 303, y + 72, phase);
  });
  beam(ctx, 381, 177, 425, 177, phase);
  panel(ctx, 425, 102, 181, 150, current === 3);
  label(ctx, "Workflow output", 442, 130, silver, 15);
  ["Provider matched", "Quote compared", "Visit scheduled"].forEach((s, i) => {
    circle(ctx, 446, 160 + i * 26, 3.5, current >= i + 1 ? blue : grid);
    label(ctx, s, 458, 164 + i * 26, current >= i + 1 ? silver : muted, 12);
  });
}

function documents(ctx: Context, t: number) {
  const phase = (t * .55) % 1;
  ["PDF", "DOCX", "MEDIA"].forEach((s, i) => {
    const y = 62 + i * 83;
    panel(ctx, 40, y, 103, 57);
    label(ctx, s, 56, y + 34, silver, 15);
    beam(ctx, 144, y + 29, 239, 174, (phase + i / 3) % 1);
  });
  panel(ctx, 239, 118, 155, 112, true);
  label(ctx, "Extract & index", 254, 146, silver, 16);
  for (let i = 0; i < 5; i++) {
    const width = 55 + (i * 31) % 73;
    line(ctx, 255, 163 + i * 11, 255 + width, 163 + i * 11, i === Math.floor(t * 3) % 5 ? silver : "#477caa", 3);
  }
  beam(ctx, 394, 174, 456, 174, phase);
  panel(ctx, 456, 99, 145, 151);
  label(ctx, "Hybrid retrieval", 469, 125, silver, 14);
  for (let row = 0; row < 5; row++) for (let col = 0; col < 7; col++) {
    const lit = Math.sin(row * 2 + col * .9 + t * 2) > .25;
    ctx.fillStyle = lit ? "#77b9ff" : "#25415e";
    ctx.fillRect(473 + col * 16, 141 + row * 16, 11, 11);
  }
}

function analytics(ctx: Context, t: number) {
  const values = Array.from({ length: 22 }, (_, index) => 66 + index * 4.2 + Math.sin(index * .8 + t * .9) * 28 + Math.cos(index * .31) * 15);
  for (let j = 0; j < 5; j++) {
    const y = 64 + j * 48;
    line(ctx, 63, y, 591, y, "#23364a");
    label(ctx, String(100 - j * 25), 25, y + 4, muted, 11);
  }
  const base = 271;
  const points = values.map((v, i) => ({ x: 74 + i * 23.4, y: base - v }));
  points.forEach((p, i) => {
    const gradient = ctx.createLinearGradient(0, p.y, 0, base);
    gradient.addColorStop(0, i === Math.floor(t * 2) % 22 ? "#86c5ff" : "#3a74bd");
    gradient.addColorStop(1, "#14283c");
    ctx.fillStyle = gradient;
    ctx.fillRect(p.x - 6, p.y, 13, base - p.y);
    if (i > 0) line(ctx, points[i - 1].x, points[i - 1].y - 13, p.x, p.y - 13, "#d7ecff", 2);
    circle(ctx, p.x, p.y - 13, 2.2, blue);
  });
  label(ctx, "Sample time-series aggregation", 64, 309, silver, 14);
  label(ctx, "Report engine", 478, 309, muted, 12);
}

const mapNodes = [
  [59, 78], [173, 55], [290, 88], [444, 61], [580, 98],
  [92, 175], [217, 191], [352, 160], [485, 204], [575, 258],
  [60, 275], [235, 288], [387, 276],
] as const;
const mapEdges = [[0,1],[1,2],[2,3],[3,4],[0,5],[1,6],[2,7],[3,8],[4,8],[5,6],[6,7],[7,8],[8,9],[5,10],[6,11],[7,12],[10,11],[11,12],[12,9]];
const roads: Road[] = mapEdges.map(([a, b], index) => {
  const length = Math.hypot(mapNodes[a][0] - mapNodes[b][0], mapNodes[a][1] - mapNodes[b][1]);
  return { id: String(index), a: String(a), b: String(b), km: length, minutes: length };
});
const route = shortestRoute(roads, "0", "9", "km")?.path.map(Number) ?? [0, 5, 6, 7, 8, 9];

function tracking(ctx: Context, t: number, telemetry: boolean) {
  mapEdges.forEach(([a, b]) => line(ctx, mapNodes[a][0], mapNodes[a][1], mapNodes[b][0], mapNodes[b][1], "#263b51", 5));
  route.slice(1).forEach((node, i) => {
    const [x1, y1] = mapNodes[route[i]], [x2, y2] = mapNodes[node];
    line(ctx, x1, y1, x2, y2, "#5da9ff", 3);
  });
  mapNodes.forEach(([x, y]) => circle(ctx, x, y, 4, "#6786a7"));
  const progress = (t * .40) % (route.length - 1);
  const index = Math.floor(progress);
  const [x1, y1] = mapNodes[route[index]], [x2, y2] = mapNodes[route[index + 1]];
  const x = x1 + (x2 - x1) * (progress % 1), y = y1 + (y2 - y1) * (progress % 1);
  circle(ctx, x, y, 13, "#7cb9ff32");
  circle(ctx, x, y, 6, "#d5edff");
  circle(ctx, ...mapNodes[0], 7, blue);
  circle(ctx, ...mapNodes[9], 7, silver);
  if (telemetry) {
    panel(ctx, 385, 26, 221, 48);
    label(ctx, "Telemetry checkpoint", 399, 45, silver, 13);
    label(ctx, "Sample vehicle route", 399, 62, muted, 12);
  } else {
    label(ctx, "Dijkstra route · sample graph", 58, 323, silver, 14);
  }
}

function floorplan(ctx: Context, t: number) {
  const x = 102, y = 35, scale = 4.25;
  ctx.fillStyle = "#132233";
  ctx.fillRect(x, y, 100 * scale, 64 * scale);
  PLAN_A.furniture.forEach(([a, b, w, h]) => {
    ctx.strokeStyle = "#425970";
    ctx.strokeRect(x + a * scale, y + b * scale, w * scale, h * scale);
  });
  PLAN_A.walls.forEach(wall => {
    ctx.fillStyle = "#b3c5d9";
    ctx.fillRect(x + wall.x * scale, y + wall.y * scale, wall.w * scale, wall.h * scale);
  });
  const scan = (t * 20) % 112 - 6;
  DETECTIONS.filter(detection => detection.x < scan).forEach(detection => {
    ctx.strokeStyle = blue;
    ctx.fillStyle = "#449cff21";
    const a = x + detection.x * scale - 2, b = y + detection.y * scale - 2;
    ctx.fillRect(a, b, detection.w * scale + 4, detection.h * scale + 4);
    ctx.strokeRect(a, b, detection.w * scale + 4, detection.h * scale + 4);
  });
  const beamX = x + scan * scale;
  const gradient = ctx.createLinearGradient(beamX - 52, 0, beamX, 0);
  gradient.addColorStop(0, "#4ca3ff00");
  gradient.addColorStop(1, "#4ca3ff45");
  ctx.fillStyle = gradient;
  ctx.fillRect(Math.max(x, beamX - 52), y, Math.max(0, Math.min(52, beamX - x, x + 100 * scale - beamX + 52)), 64 * scale);
  if (scan >= 0 && scan <= 100) line(ctx, beamX, y, beamX, y + 64 * scale, "#b8e5ff", 2);
}

const readings = engineReadings(8, 1, 25);
const clustering = run(readings, 5, "random", 9);
const colors = ["#a2d1ff", "#437fda", "#f2d69a", "#a0a7ba", "#6be0ed"];
function engine(ctx: Context, t: number) {
  const iteration = Math.floor(t * 1.1) % clustering.history.length;
  const centroids = clustering.history[iteration];
  const labels = assign(readings, centroids);
  readings.forEach((point, i) => circle(ctx, 65 + point.x * 510, 300 - point.y * 252, 3.6, colors[labels[i]]));
  centroids.forEach((point, i) => {
    const x = 65 + point.x * 510, y = 300 - point.y * 252;
    circle(ctx, x, y, 13, colors[i] + "30");
    line(ctx, x - 8, y, x + 8, y, silver, 2);
    line(ctx, x, y - 8, x, y + 8, silver, 2);
  });
  label(ctx, "Coolant temperature", 25, 31, muted, 13);
  label(ctx, "Engine RPM", 482, 327, muted, 13);
  label(ctx, `KMeans iteration ${iteration}`, 28, 327, silver, 14);
}

const calibration = [{ reading: 0, litres: 0 }, { reading: 25, litres: 15 }, { reading: 50, litres: 46 }, { reading: 75, litres: 88 }, { reading: 100, litres: 120 }];
function fuelCalibration(ctx: Context, t: number) {
  const x = (reading: number) => 60 + reading * 5.1;
  const y = (litres: number) => 292 - litres * 2.05;
  line(ctx, x(0), y(0), x(100), y(120), "#8293a6", 1.5);
  calibration.slice(1).forEach((point, i) => line(ctx, x(calibration[i].reading), y(calibration[i].litres), x(point.reading), y(point.litres), blue, 3));
  calibration.forEach(point => circle(ctx, x(point.reading), y(point.litres), 5, silver));
  const reading = (1 - Math.cos(t * .68)) * 50;
  const litres = calibratedLitres(reading, calibration);
  line(ctx, x(reading), y(0), x(reading), y(litres), "#79b5ff70");
  circle(ctx, x(reading), y(litres), 10, "#79b5ff33");
  circle(ctx, x(reading), y(litres), 5, "#d9efff");
  label(ctx, "Calibrated volume (L)", 24, 28, silver, 14);
  label(ctx, `${reading.toFixed(0)}% sensor reading → ${litres.toFixed(1)} L`, 60, 330, silver, 14);
}

const fuel = generateFuel({ seed: 14, noise: .35, thefts: 2, samples: 144 }).level;
const fuelFlags = detectAnomalies(fuel, 12, 4).flags;
function fuelAnomaly(ctx: Context, t: number) {
  const x = (index: number) => 52 + index / (fuel.length - 1) * 538;
  const y = (level: number) => 292 - level * 2.35;
  const last = Math.max(2, Math.floor((t * 23) % fuel.length));
  fuel.slice(1, last + 1).forEach((value, index) => line(ctx, x(index), y(fuel[index]), x(index + 1), y(value), blue, 2));
  fuelFlags.filter(flag => flag.index < last).forEach(flag => {
    const px = x(flag.index), py = y(fuel[flag.index]);
    circle(ctx, px, py, 10, "#e9b87830");
    circle(ctx, px, py, 4, "#f0c98e");
  });
  label(ctx, "Fuel level · rolling z-score", 25, 30, silver, 14);
  label(ctx, "Flagged changes", 460, 326, "#f0c98e", 12);
}

const walls = PLAN_A.walls.map(({ x, y, w, h }) => w >= h
  ? { a: { x: x / 5, y: (y + h / 2) * 12 / 64 }, b: { x: (x + w) / 5, y: (y + h / 2) * 12 / 64 } }
  : { a: { x: (x + w / 2) / 5, y: y * 12 / 64 }, b: { x: (x + w / 2) / 5, y: (y + h) * 12 / 64 } });
const routers = [{ x: 3, y: 3 }, { x: 11, y: 4 }, { x: 17, y: 9 }];

const location = { x: 8.5, y: 8 };
function buildIndoorSample() {
  const coverage = coverageGrid(20, 12, .5, routers, walls);
  const estimated = estimatePosition(20, 12, routers.map(router => ({ router, power: rssi(router, location, walls) })), walls, DEFAULT_RADIO, .5);
  return { coverage, estimated };
}
let indoorSample: ReturnType<typeof buildIndoorSample> | undefined;

function indoor(ctx: Context, t: number) {
  const { coverage, estimated } = indoorSample ??= buildIndoorSample();
  const x = (value: number) => 90 + value * 23;
  const y = (value: number) => 32 + value * 23;
  coverage.values.forEach((power, i) => {
    const opacity = Math.max(.02, Math.min(.65, (power + 92) / 55));
    ctx.fillStyle = `rgba(63,151,255,${opacity})`;
    ctx.fillRect(x(i % coverage.cols * .5), y(Math.floor(i / coverage.cols) * .5), 11.6, 11.6);
  });
  walls.forEach(wall => line(ctx, x(wall.a.x), y(wall.a.y), x(wall.b.x), y(wall.b.y), silver, 2));
  routers.forEach((router, i) => {
    const r = (t * 23 + i * 36) % 80;
    ctx.strokeStyle = `rgba(144,204,255,${1 - r / 80})`;
    ctx.beginPath();
    ctx.arc(x(router.x), y(router.y), r, 0, Math.PI * 2);
    ctx.stroke();
    circle(ctx, x(router.x), y(router.y), 6, silver);
    beam(ctx, x(router.x), y(router.y), x(estimated.x), y(estimated.y), (t * .8 + i / 3) % 1);
  });
  circle(ctx, x(estimated.x), y(estimated.y), 7, "#b7e6ff");
  label(ctx, "RSSI coverage / estimated position", 90, 332, silver, 14);
}

function driver(ctx: Context, t: number) {
  const probe = Math.floor(t / 3) % 2 === 0 ? probes.similar : probes.different;
  [enrolled, probe].forEach((vector, row) => {
    label(ctx, row === 0 ? "Reference embedding" : "Sample probe", 32, 59 + row * 140, silver, 14);
    vector.forEach((value, i) => {
      panel(ctx, 34 + i * 65, 76 + row * 140, 51, 81);
      ctx.fillStyle = "#589dff";
      ctx.fillRect(42 + i * 65, 149 + row * 140 - value * 65, 35, value * 65);
    });
  });
  panel(ctx, 432, 118, 173, 124, true);
  label(ctx, "Cosine similarity", 449, 151, silver, 14);
  label(ctx, featureSimilarity(enrolled, probe).toFixed(3), 449, 198, silver, 31);
}

const gpsPoints = [{ x: 165, y: 115 }, { x: 350, y: 230 }, { x: 481, y: 108 }].flatMap((center, k) =>
  Array.from({ length: 18 }, (_, i) => ({ x: center.x + Math.cos(i * 2.4) * (4 + i * 1.7), y: center.y + Math.sin(i * 2.4 + k) * (5 + i * 1.65) })),
).concat([{ x: 85, y: 234 }, { x: 270, y: 74 }, { x: 589, y: 265 }]);
const gps = clusterStops(gpsPoints, 32, 4);
function stops(ctx: Context, t: number) {
  const count = Math.min(gpsPoints.length, Math.floor((t * 15) % (gpsPoints.length + 25)));
  gpsPoints.slice(0, count).forEach((point, i) => {
    const group = gps.labels[i] ?? -1;
    circle(ctx, point.x, point.y, 4, group < 0 ? muted : colors[group % colors.length]);
  });
  if (count >= gpsPoints.length) gps.stops.forEach((stop, i) => {
    circle(ctx, stop.x, stop.y, 42, colors[i] + "20");
    circle(ctx, stop.x, stop.y, 7, colors[i]);
  });
  label(ctx, "DBSCAN · candidate stop locations", 36, 324, silver, 14);
}

export const sceneNames: Record<string, string> = {
  "home-service-agents": "Agent orchestration",
  "learning-document-pipeline": "Document to vector index",
  "analytics-report-engine": "Time-series reporting",
  "telematics-rag": "Connected vehicle telemetry",
  "floorplan-cv": "Floor-plan wall scan",
  "shortest-route-planning": "Shortest-path graph",
  "engine-health": "Engine regime clustering",
  "driver-id": "Feature vector comparison",
  "indoor-positioning": "Indoor signal coverage",
  "fuel-anomaly": "Fuel-level event detection",
  "fuel-sensor-calibration": "Sensor calibration curve",
  "gps-stop-detection": "GPS stop clustering",
};

function render({ ctx, width, height, time }: SceneFrame, slug: string) {
  ctx.fillStyle = "#0b111a";
  ctx.fillRect(0, 0, width, height);
  const scale = Math.min(width / 640, height / 360);
  ctx.save();
  ctx.translate((width - 640 * scale) / 2, (height - 360 * scale) / 2);
  ctx.scale(scale, scale);
  for (let x = 0; x <= 640; x += 24) line(ctx, x, 0, x, 360, "#1b2a3b", .5);
  for (let y = 0; y <= 360; y += 24) line(ctx, 0, y, 640, y, "#1b2a3b", .5);
  switch (slug) {
    case "home-service-agents": agent(ctx, time); break;
    case "learning-document-pipeline": documents(ctx, time); break;
    case "analytics-report-engine": analytics(ctx, time); break;
    case "telematics-rag": tracking(ctx, time, true); break;
    case "shortest-route-planning": tracking(ctx, time, false); break;
    case "floorplan-cv": floorplan(ctx, time); break;
    case "engine-health": engine(ctx, time); break;
    case "driver-id": driver(ctx, time); break;
    case "indoor-positioning": indoor(ctx, time); break;
    case "fuel-anomaly": fuelAnomaly(ctx, time); break;
    case "fuel-sensor-calibration": fuelCalibration(ctx, time); break;
    case "gps-stop-detection": stops(ctx, time); break;
  }
  ctx.restore();
}

export function ProjectScene({ slug }: { slug: string }) {
  const draw = useCallback((frame: SceneFrame) => render(frame, slug), [slug]);
  const canvas = useCanvasScene(draw);
  return (
    <div className="project-scene">
      <canvas ref={canvas} aria-hidden="true" />
      <div className="project-scene-label"><span className="scene-pulse" aria-hidden="true" />{sceneNames[slug]} <span className="project-scene-note">Sample data</span></div>
    </div>
  );
}
