"use client";

import { useId, type ButtonHTMLAttributes, type ReactNode } from "react";

function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}
export { cx };

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "quiet" | "danger" };
export function Button({ variant = "quiet", className, ...rest }: BtnProps) {
  return (
    <button
      type="button"
      {...rest}
      className={cx(
        "inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-4 text-[0.92rem] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40",
        variant === "primary" && "bg-signal text-signal-ink hover:brightness-110",
        variant === "quiet" && "border border-rule-strong text-ink hover:border-signal hover:text-signal",
        variant === "danger" && "border border-fail/50 text-fail hover:bg-fail/10",
        className,
      )}
    />
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <label htmlFor={id} className="text-ink-2">
          {label}
        </label>
        <output htmlFor={id} className="font-mono text-ink tabular-nums">
          {format ? format(value) : value}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-6 w-full cursor-pointer accent-[var(--signal)]"
      />
    </div>
  );
}

export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm text-ink-2">{label}</legend>
      <div className="flex flex-wrap gap-1 rounded-full border border-rule p-1">
        {options.map((o) => (
          <label
            key={o.value}
            className={cx(
              "cursor-pointer rounded-full px-3 py-1.5 text-sm transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-signal",
              value === o.value ? "bg-ink text-bg" : "text-ink-2 hover:text-ink",
            )}
          >
            <input
              type="radio"
              className="sr-only"
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              name={label}
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Machine output: the one place monospace is used. */
export function LogPanel({
  title,
  lines,
  className,
  live = true,
}: {
  title: string;
  lines: { text: string; tone?: "ok" | "warn" | "fail" | "signal" | "dim" }[];
  className?: string;
  live?: boolean;
}) {
  return (
    <section aria-label={title} className={cx("flex min-h-0 flex-col rounded-md border border-rule bg-bg", className)}>
      <h3 className="border-b border-rule px-3 py-2 text-sm text-ink-2">{title}</h3>
      <ol
        aria-live={live ? "polite" : undefined}
        className="min-h-24 flex-1 overflow-auto px-3 py-2 font-mono text-[0.8rem] leading-relaxed"
      >
        {lines.length === 0 && <li className="text-ink-3">Waiting for input.</li>}
        {lines.map((l, i) => (
          <li
            key={i}
            className={cx(
              "whitespace-pre-wrap break-words",
              l.tone === "ok" && "text-ok",
              l.tone === "warn" && "text-warn",
              l.tone === "fail" && "text-fail",
              l.tone === "signal" && "text-signal",
              l.tone === "dim" && "text-ink-3",
              !l.tone && "text-ink-2",
            )}
          >
            {l.text}
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="flex flex-col">
      <span className="text-sm text-ink-2">{label}</span>
      <span className="font-mono text-xl text-ink tabular-nums">{value}</span>
      {hint && <span className="text-xs text-ink-3">{hint}</span>}
    </div>
  );
}

export function Panel({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <div aria-label={label} className={cx("rounded-md border border-rule bg-bg-2/40 p-4", className)}>
      {children}
    </div>
  );
}
