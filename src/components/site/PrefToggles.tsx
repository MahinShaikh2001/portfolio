"use client";

import { setMotion, setTheme, useReducedMotion, useTheme } from "@/lib/prefs";
import { cx } from "@/components/ui/controls";

export function PrefToggles({ compact = false }: { compact?: boolean }) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const pill = (active: boolean) =>
    cx(
      "min-h-10 rounded-full px-3.5 text-sm transition-colors",
      active ? "bg-ink text-bg" : "text-ink-2 hover:text-ink",
    );
  return (
    <div className={cx("flex flex-wrap gap-3", compact && "gap-2")}>
      <div role="group" aria-label="Theme" className="flex rounded-full border border-rule p-0.5">
        <button type="button" className={pill(theme === "dark")} aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}>
          Dark
        </button>
        <button type="button" className={pill(theme === "light")} aria-pressed={theme === "light"} onClick={() => setTheme("light")}>
          Light
        </button>
      </div>
      <div role="group" aria-label="Motion" className="flex rounded-full border border-rule p-0.5">
        <button type="button" className={pill(!reduced)} aria-pressed={!reduced} onClick={() => setMotion("full")}>
          Full motion
        </button>
        <button type="button" className={pill(reduced)} aria-pressed={reduced} onClick={() => setMotion("reduced")}>
          Reduced
        </button>
      </div>
    </div>
  );
}
