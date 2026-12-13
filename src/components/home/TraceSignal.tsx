"use client";

import { useEffect, useRef } from "react";

const TAU = 2 * Math.PI;
const COLS = 36;
const ROWS = 18;
const points = Array.from({ length: ROWS + 1 }, (_, row) =>
  Array.from({ length: COLS + 1 }, (_, column) => {
    const x = column / COLS * 2 - 1;
    const z = row / ROWS * 2 - 1;
    return { x, z, falloff: Math.exp(-1.2 * (x * x + z * z)) };
  }),
);

export function TraceSignal({ animate, stage, blocked }: { animate: boolean; stage: number; blocked: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const trace = useRef({ stage, blocked, changed: 0 });
  const update = useRef<(() => void) | null>(null);

  useEffect(() => {
    trace.current = { stage, blocked, changed: performance.now() };
    update.current?.();
  }, [stage, blocked]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    let frame = 0;
    let lastDraw = 0;
    let visible = false;
    const origin = performance.now();

    function draw(now: number) {
      if (!ctx || width < 1 || height < 1) return;
      const t = animate ? (now - origin) * 0.001 : 0;
      const activeX = -0.83 + Math.max(0, trace.current.stage - 1) * 0.55;
      const elapsed = (now - trace.current.changed) / 1000;
      const burst = trace.current.stage > 0 ? (animate ? Math.exp(-elapsed * 2.5) : 0.65) : 0;
      const glow = trace.current.blocked ? "255, 121, 115" : "255, 207, 175";
      const mesh = points.map((row) => row.map(({ x, z, falloff }) => {
        const ripple = Math.sin(x * 6.4 + z * 3.1 - t * 1.4) * 0.29;
        const core = Math.cos(z * 2.5 + x * 2.6) * 0.22;
        const packet = Math.exp(-12 * (x - activeX) ** 2) * burst * 0.46;
        const y = (ripple + core) * falloff + packet * Math.exp(-2.6 * z * z);
        const depth = 1 + z * 0.14 - x * 0.10;
        return {
          x: width * 0.5 + (x * 0.43 + z * 0.065) * width * depth,
          y: height * 0.53 + (z * 0.28 - x * 0.12 - y * 0.53) * height,
        };
      }));

      ctx.clearRect(0, 0, width, height);
      const tint = ctx.createLinearGradient(0, 0, width, height);
      tint.addColorStop(0, "rgba(174, 124, 108, 0.13)");
      tint.addColorStop(0.42, "rgba(246, 185, 149, 0.72)");
      tint.addColorStop(0.78, "rgba(234, 121, 83, 0.55)");
      tint.addColorStop(1, "rgba(223, 113, 83, 0.13)");
      ctx.strokeStyle = tint;
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      for (const row of mesh) {
        ctx.moveTo(row[0].x, row[0].y);
        for (const point of row.slice(1)) ctx.lineTo(point.x, point.y);
      }
      for (let column = 0; column <= COLS; column += 2) {
        ctx.moveTo(mesh[0][column].x, mesh[0][column].y);
        for (const row of mesh.slice(1)) ctx.lineTo(row[column].x, row[column].y);
      }
      ctx.stroke();

      if (trace.current.stage > 0) {
        const column = Math.round((activeX + 1) / 2 * COLS);
        ctx.strokeStyle = `rgba(${glow}, ${0.36 + burst * 0.58})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(mesh[0][column].x, mesh[0][column].y);
        for (const row of mesh.slice(1)) ctx.lineTo(row[column].x, row[column].y);
        ctx.stroke();

        const crest = mesh[Math.round(ROWS / 2)][column];
        ctx.fillStyle = `rgb(${glow})`;
        ctx.beginPath();
        ctx.arc(crest.x, crest.y, 2.4 + burst * 2.5, 0, TAU);
        ctx.fill();
      }

      for (let index = 0; index < 8; index++) {
        const row = 1 + index * 2;
        const travel = ((t * (0.12 + row * 0.004) + index * 0.37) % 1) * COLS;
        const start = Math.floor(travel);
        const fraction = travel - start;
        const a = mesh[row][start];
        const b = mesh[row][Math.min(COLS, start + 1)];
        ctx.fillStyle = index % 2 ? "#ffc9a1" : "#ffe0cd";
        ctx.beginPath();
        ctx.arc(a.x + (b.x - a.x) * fraction, a.y + (b.y - a.y) * fraction, 1.65, 0, TAU);
        ctx.fill();
      }
    }

    function tick(now: number) {
      if (now - lastDraw >= 32) {
        draw(now);
        lastDraw = now;
      }
      frame = requestAnimationFrame(tick);
    }

    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && animate && !frame) frame = requestAnimationFrame(tick);
      if (!visible) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    });
    const resize = new ResizeObserver(([entry]) => {
      width = entry.contentRect.width;
      height = entry.contentRect.height;
      const scale = Math.min(window.devicePixelRatio, 1.5);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      draw(performance.now());
    });

    update.current = () => draw(performance.now());
    resize.observe(canvas);
    visibility.observe(canvas);
    return () => {
      update.current = null;
      resize.disconnect();
      visibility.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [animate]);

  return <canvas ref={ref} className="trace-signal" />;
}
