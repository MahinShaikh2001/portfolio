"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/lib/prefs";

export type SceneFrame = { ctx: CanvasRenderingContext2D; width: number; height: number; time: number; pointer: { x: number; y: number } };

/** Draw at device resolution, suspend offscreen, and show a stable frame in reduced motion. */
export function useCanvasScene(draw: (frame: SceneFrame) => void, interaction = false) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const elapsed = useRef(2.5);
  const reduced = useReducedMotion();

  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext("2d");
    if (!element || !ctx) return;
    let width = 0, height = 0, ratio = 1, frame = 0, previous = 0;
    let visible = false;
    const target = { x: 0, y: 0 };
    const pointer = { x: 0, y: 0 };

    function paint() {
      if (!ctx || !width || !height) return;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      draw({ ctx, width, height, time: elapsed.current, pointer });
    }
    function tick(now: number) {
      frame = requestAnimationFrame(tick);
      // A lower frame rate for the small previews keeps several visible cards responsive.
      if (previous && now - previous < (interaction ? 32 : 48)) return;
      elapsed.current += previous ? Math.min((now - previous) / 1000, .1) : 0;
      previous = now;
      pointer.x += (target.x - pointer.x) * .045;
      pointer.y += (target.y - pointer.y) * .045;
      paint();
    }
    function update() {
      cancelAnimationFrame(frame);
      previous = 0;
      if (visible && !reduced && !document.hidden) frame = requestAnimationFrame(tick);
      else if (visible) paint();
    }
    function resize() {
      if (!element) return;
      const bounds = element.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      ratio = Math.min(window.devicePixelRatio || 1, interaction ? 1.6 : 1.35);
      element.width = Math.round(width * ratio);
      element.height = Math.round(height * ratio);
      if (visible) paint();
    }
    function move(event: PointerEvent) {
      if (!element || event.pointerType === "touch") return;
      const bounds = element.getBoundingClientRect();
      target.x = Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1));
      target.y = Math.max(-1, Math.min(1, (event.clientY - bounds.top) / bounds.height * 2 - 1));
    }
    function reset() { target.x = 0; target.y = 0; }
    const region = element.closest("figure") ?? element;
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(element);
    observer.observe(element);
    document.addEventListener("visibilitychange", update);
    if (interaction && !reduced) {
      region.addEventListener("pointermove", move as EventListener, { passive: true });
      region.addEventListener("pointerleave", reset);
    }
    resize();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", update);
      region.removeEventListener("pointermove", move as EventListener);
      region.removeEventListener("pointerleave", reset);
    };
  }, [reduced, interaction, draw]);

  return canvas;
}
