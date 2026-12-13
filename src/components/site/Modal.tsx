"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cx } from "@/components/ui/controls";

/** Native <dialog> modal: focus trapping, Escape handling and inert background for free. */
export function Modal({
  open,
  onClose,
  label,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      // showModal focuses the first focusable element (often a Close button); prefer the panel's
      // input. Panels are code-split, so it may arrive a moment later.
      const target = d.querySelector<HTMLElement>("[data-autofocus]");
      if (target) target.focus();
      else {
        const mo = new MutationObserver(() => {
          const t = d.querySelector<HTMLElement>("[data-autofocus]");
          if (t) {
            t.focus();
            mo.disconnect();
          }
        });
        mo.observe(d, { childList: true, subtree: true });
        return () => mo.disconnect();
      }
    }
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={cx(
        "mx-auto mt-[8vh] w-[min(720px,calc(100vw-1.5rem))] max-w-none rounded-xl border border-rule-strong bg-bg p-0 text-ink shadow-[0_40px_120px_-20px_rgb(0_0_0/0.8)] backdrop:bg-[rgb(2_4_8/0.72)] backdrop:backdrop-blur-sm",
        className,
      )}
    >
      {open && children}
    </dialog>
  );
}
