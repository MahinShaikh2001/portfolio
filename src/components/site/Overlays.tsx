"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { closeOverlay, openOverlay, useOverlay } from "@/lib/overlays";
import { Modal } from "./Modal";

// Overlays are code-split: none of this ships until first opened.
const CommandPalette = dynamic(() => import("./CommandPalette").then((m) => m.CommandPalette));
const Terminal = dynamic(() => import("./Terminal").then((m) => m.Terminal));
const AskMahin = dynamic(() => import("./AskMahin").then((m) => m.AskMahin), {
  loading: ({ error }) => (
    <div className="p-5">
      <p role="status">{error ? "The panel could not load." : "Opening Ask Mahin…"}</p>
      <a href="/ask" className="link mt-4 inline-block">Open the full Ask Mahin page</a>
    </div>
  ),
});

function isTyping(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable || el.tagName === "SELECT");
}

export function Overlays() {
  const overlay = useOverlay();

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openOverlay(overlay === "palette" ? null : "palette");
        return;
      }
      if (e.key === "`" && !isTyping(e.target) && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        openOverlay(overlay === "terminal" ? null : "terminal");
      }
    }
    window.addEventListener("keydown", onKey);
    document.documentElement.dataset.overlays = "ready";
    return () => window.removeEventListener("keydown", onKey);
  }, [overlay]);

  return (
    <>
      <Modal open={overlay === "palette"} onClose={closeOverlay} label="Command palette">
        <CommandPalette />
      </Modal>
      <Modal open={overlay === "terminal"} onClose={closeOverlay} label="Developer terminal" className="w-[min(860px,calc(100vw-1.5rem))]">
        <Terminal />
      </Modal>
      <Modal open={overlay === "ask"} onClose={closeOverlay} label="Ask Mahin AI" className="w-[min(760px,calc(100vw-1.5rem))]">
        <AskMahin />
      </Modal>
    </>
  );
}
