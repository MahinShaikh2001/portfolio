"use client";

import { openOverlay } from "@/lib/overlays";

export function AskButton({
  label = "Ask Mahin AI", seed, className = "btn btn-line", beforeOpen,
}: { label?: string; seed?: string; className?: string; beforeOpen?: () => void }) {
  return (
    <a
      href="/ask"
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (document.documentElement.dataset.overlays !== "ready") return;
        event.preventDefault();
        beforeOpen?.();
        openOverlay("ask", seed);
      }}
      className={className}
    >
      {label}
    </a>
  );
}
