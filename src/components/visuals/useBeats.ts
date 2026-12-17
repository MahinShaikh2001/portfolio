"use client";

import { useCallback, useEffect, useState, type RefObject } from "react";
import { useReducedMotion } from "@/lib/prefs";

/** Loop in view. Keep the result visible offscreen, while paused, or with reduced motion. */
export function useBeats(ref: RefObject<HTMLElement | null>, count: number, ms: number) {
  const reduced = useReducedMotion();
  const [beat, setBeat] = useState(count);
  const [run, setRun] = useState(0);
  const [inView, setInView] = useState(false);
  const [paused, setPaused] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const looping = inView && !reduced && !paused;
  const playing = looping && beat < count;
  const manual = manualMode && reduced;
  const current = playing || manual ? beat : count;

  const stop = useCallback(() => {
    setPaused(true);
    setManualMode(false);
    setBeat(count);
  }, [count]);

  const play = useCallback(() => {
    if (reduced) {
      if (count === 1 && manual) stop();
      else {
        setManualMode(true);
        setBeat(current >= count ? 1 : current + 1);
      }
      return;
    }
    setPaused(false);
    setBeat(0);
    setRun((value) => value + 1);
  }, [count, current, manual, reduced, stop]);

  useEffect(() => {
    const target = ref.current;
    if (!target || reduced) return;
    if (typeof IntersectionObserver === "undefined") {
      const timer = window.setTimeout(() => setInView(true), 0);
      return () => window.clearTimeout(timer);
    }
    const ratio = Math.min(0.35, 170 / Math.max(170, target.getBoundingClientRect().height));
    const observer = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting && entry.intersectionRatio >= ratio);
    }, { threshold: ratio });
    observer.observe(target);
    return () => observer.disconnect();
  }, [reduced, ref]);

  useEffect(() => {
    if (!looping) return;
    const timer = window.setTimeout(() => {
      if (beat >= count) {
        setBeat(0);
        setRun((value) => value + 1);
      } else {
        setBeat(beat + 1);
      }
    }, beat >= count ? 1000 : ms);
    return () => window.clearTimeout(timer);
  }, [beat, count, looping, ms]);

  return {
    playing,
    paused,
    looping,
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
