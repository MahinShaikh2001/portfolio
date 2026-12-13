"use client";

import { useState } from "react";
import { profile } from "@/content/profile";
import { cx } from "@/components/ui/controls";

/** Shows the address as a working mailto link plus a copy button with honest feedback. */
export function CopyEmail({ large = false }: { large?: boolean }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setState("copied");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 2400);
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-3">
      <a
        href={`mailto:${profile.email}`}
        className={cx("break-all underline decoration-signal underline-offset-4 hover:text-signal", large ? "text-[clamp(1.2rem,2.9vw,2.8rem)] font-semibold tracking-tight" : "")}
      >
        {profile.email}
      </a>
      <a href={`mailto:${profile.email}`} className="btn btn-solid">Email Mahin</a>
      {large && (
        <a href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(profile.email)}`} target="_blank" rel="noopener noreferrer" className="link">
          Open Gmail
        </a>
      )}
      <button
        type="button"
        onClick={copy}
        className="min-h-10 rounded-full border border-rule-strong px-4 text-[0.95rem] text-ink hover:border-ink"
      >
        {state === "copied" ? "Copied" : state === "failed" ? "Copy failed — select the address" : "Copy email"}
      </button>
      <span className="sr-only" aria-live="polite">
        {state === "copied" ? "Email address copied to clipboard" : state === "failed" ? "Copy failed" : ""}
      </span>
    </span>
  );
}
