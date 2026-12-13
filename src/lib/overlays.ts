"use client";

import { useSyncExternalStore } from "react";

/** Tiny global store for the three site-wide overlays. Only one is open at a time. */
export type Overlay = "palette" | "terminal" | "ask" | null;

let current: Overlay = null;
let askSeed: string | null = null;
const listeners = new Set<() => void>();

export function openOverlay(o: Overlay, seed?: string) {
  current = o;
  askSeed = seed ?? null;
  listeners.forEach((l) => l());
}
export function closeOverlay() {
  openOverlay(null);
}
/** The question passed with the last openOverlay("ask", seed) call; reset on every open. */
export function peekAskSeed() {
  return askSeed;
}
export function useOverlay(): Overlay {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => null,
  );
}
