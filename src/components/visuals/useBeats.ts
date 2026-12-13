"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { useReducedMotion } from "@/lib/prefs";

/** Render the final frame on the server, then offer automatic, timed, or manual playback. */
export function useBeats(ref: RefObject<HTMLElement | null>, count: number, ms: number) {
  const started = useRef(false);
  const reduced = useReducedMotion();
  const [beat, setBeat] = useState(count);
  const [run, setRun] = useState(0);
  const [mode, setMode] = useState<"idle" | "timed" | "manual">("idle");
  const playing = mode === "timed" && !reduced && beat < count;
  const manual = mode === "manual" && reduced;
  const current = playing || manual ? beat : count;

  const stop = useCallback(() => {
    setMode("idle");
    setBeat(count);
  }, [count]);

  const play = useCallback(() => {
    started.current = true;
    if (reduced) {
      setMode("manual");
      if (count === 1 && manual) stop();
      else setBeat(current >= count ? 1 : current + 1);
      return;
    }
    setMode("timed");
    setBeat(0);
    setRun((value) => value + 1);
  }, [count, current, manual, reduced, stop]);

  useEffect(() => {
    const target = ref.current;
    if (!target || reduced || started.current || !("IntersectionObserver" in window)) return;
    const ratio = Math.min(0.35, 170 / Math.max(170, target.getBoundingClientRect().height));
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || entry.intersectionRatio < ratio) return;
      observer.disconnect();
      if (!started.current) play();
    }, { threshold: ratio });
    observer.observe(target);
    return () => observer.disconnect();
  }, [play, reduced, ref]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setBeat((frame) => Math.min(count, frame + 1)), ms);
    return () => window.clearInterval(timer);
  }, [count, ms, playing, run]);

  return {
    playing,
    manual,
    reduced,
    frame: current,
    count,
    duration: count * ms,
    run,
    at: (step: number) => current < step ? "" : undefined,
    play,
    stop,
  };
}
