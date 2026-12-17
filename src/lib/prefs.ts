"use client";

import { useSyncExternalStore } from "react";

/**
 * Theme and motion preferences live on <html> as data attributes, set before
 * first paint by an inline script (see PREFS_SCRIPT) to avoid a flash.
 */
export type Theme = "dark" | "light";
export type MotionPref = "full" | "reduced";

export const PREFS_SCRIPT = `(function(){var d=document.documentElement;d.dataset.theme='light';d.dataset.motion=matchMedia('(prefers-reduced-motion: reduce)').matches?'reduced':'full';try{var t=localStorage.getItem('mahin-theme');if(t==='light'||t==='dark') d.dataset.theme=t;var m=localStorage.getItem('mahin-motion');if(m==='full'||m==='reduced') d.dataset.motion=m}catch(e){}})();`;

const listeners = new Set<() => void>();
function emit() {
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function setTheme(t: Theme) {
  document.documentElement.dataset.theme = t;
  try {
    localStorage.setItem("mahin-theme", t);
  } catch {}
  emit();
}
export function setMotion(m: MotionPref) {
  document.documentElement.dataset.motion = m;
  try {
    localStorage.setItem("mahin-motion", m);
  } catch {}
  emit();
}

export function useTheme(): Theme {
  return useSyncExternalStore(
    subscribe,
    () => (document.documentElement.dataset.theme === "light" ? "light" : "dark"),
    () => "light",
  );
}

/** True when animation should be minimised (user toggle wins over OS setting). */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.motion === "reduced",
    () => false,
  );
}

export function isReducedMotion(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.dataset.motion === "reduced";
}
