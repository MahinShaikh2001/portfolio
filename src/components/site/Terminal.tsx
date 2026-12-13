"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { runCommand, COMMANDS, type TermLine } from "@/lib/terminal";
import { closeOverlay, openOverlay } from "@/lib/overlays";
import { setTheme } from "@/lib/prefs";
import { cx } from "@/components/ui/controls";

const BANNER: TermLine[] = [
  { text: "mahin@lab:~ — portfolio terminal", tone: "signal" },
  { text: "Type `help` for commands. Tab completes. ↑/↓ for history.", tone: "dim" },
];

export function Terminal() {
  const router = useRouter();
  const [lines, setLines] = useState<(TermLine & { cmd?: boolean })[]>(BANNER);
  const [value, setValue] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [hIndex, setHIndex] = useState(-1);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = endRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  function submit() {
    const input = value;
    setValue("");
    setHIndex(-1);
    if (input.trim()) setHistory((h) => [input, ...h].slice(0, 50));
    const res = runCommand(input);
    if (res.clear) {
      setLines([]);
      return;
    }
    setLines((l) => [...l, { text: `$ ${input}`, cmd: true }, ...res.lines]);
    if (res.action === "theme-dark") setTheme("dark");
    if (res.action === "theme-light") setTheme("light");
    if (res.action === "ask") setTimeout(() => openOverlay("ask", res.askSeed), 250);
    if (res.navigate) {
      const href = res.navigate;
      setTimeout(() => {
        closeOverlay();
        if (href.endsWith(".pdf")) window.location.href = href;
        else router.push(href);
      }, 350);
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") submit();
    else if (e.key === "ArrowUp") {
      e.preventDefault();
      const i = Math.min(hIndex + 1, history.length - 1);
      if (history[i] !== undefined) {
        setHIndex(i);
        setValue(history[i]);
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const i = hIndex - 1;
      setHIndex(Math.max(i, -1));
      setValue(i >= 0 ? history[i] : "");
    } else if (e.key === "Tab") {
      const match = COMMANDS.filter((c) => c.startsWith(value.trim().toLowerCase()));
      if (value.trim() && match.length === 1) {
        e.preventDefault();
        setValue(match[0] + " ");
      }
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setLines([]);
    }
  }

  return (
    <div className="flex h-[min(70vh,560px)] flex-col font-mono text-[0.84rem]" onClick={() => inputRef.current?.focus()}>
      <div className="flex items-center justify-between border-b border-rule px-4 py-2.5 font-sans text-sm text-ink-2">
        <span>Terminal · read-only content commands</span>
        <button type="button" onClick={closeOverlay} className="rounded-full border border-rule px-3 py-1 hover:text-ink">
          Close
        </button>
      </div>
      <div ref={endRef} className="flex-1 overflow-y-auto px-4 py-3" role="log" aria-live="polite" aria-label="Terminal output">
        {lines.map((l, i) => (
          <div
            key={i}
            className={cx(
              "whitespace-pre-wrap break-words leading-relaxed",
              l.cmd && "mt-2 text-ink",
              l.tone === "signal" && "text-signal",
              l.tone === "ok" && "text-ok",
              l.tone === "warn" && "text-warn",
              l.tone === "fail" && "text-fail",
              l.tone === "dim" && "text-ink-3",
              !l.tone && !l.cmd && "text-ink-2",
            )}
          >
            {l.href ? (
              <a
                href={l.href}
                className="hover:text-signal hover:underline"
                onClick={(e) => {
                  if (l.href!.startsWith("/") && !l.href!.endsWith(".pdf")) {
                    e.preventDefault();
                    closeOverlay();
                    router.push(l.href!);
                  }
                }}
              >
                {l.text}
              </a>
            ) : (
              l.text
            )}
          </div>
        ))}
      </div>
      <label className="flex items-center gap-2 border-t border-rule px-4 py-3 transition-colors focus-within:border-t-signal focus-within:bg-bg-2/60">
        <span className="text-signal" aria-hidden>
          $
        </span>
        <span className="sr-only">Command</span>
        <input
          ref={inputRef}
          data-autofocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          className="flex-1 bg-transparent text-ink outline-none"
          aria-label="Terminal command"
        />
      </label>
    </div>
  );
}
