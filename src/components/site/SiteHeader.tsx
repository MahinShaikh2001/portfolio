"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { primaryNav } from "./nav";
import { openOverlay, type Overlay } from "@/lib/overlays";
import { cx } from "@/components/ui/controls";
import { AskButton } from "@/components/home/AskButton";
import { setTheme, useTheme } from "@/lib/prefs";

export function SiteHeader() {
  const pathname = usePathname();
  const theme = useTheme();
  const nextTheme = theme === "light" ? "dark" : "light";
  // The menu remembers the path it was opened on, so navigating closes it without an effect.
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const menuOpen = menuPath === pathname;
  const setMenuOpen = (open: boolean) => setMenuPath(open ? pathname : null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (menuOpen && !d.open) d.showModal();
    if (!menuOpen && d.open) d.close();
  }, [menuOpen]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  function closeMenu() {
    // Close the native dialog before mounting the next one so its focus is restored first.
    dialogRef.current?.close();
    setMenuOpen(false);
  }
  function openMenuAction(action: NonNullable<Overlay>) {
    closeMenu();
    openOverlay(action);
  }

  return (
    <header className="site-nav fixed inset-x-0 top-0 z-50 border-b border-rule text-ink">
      <div className="shell flex h-16 items-center justify-between gap-6">
        <Link href="/" className="site-wordmark group flex items-center gap-2.5 text-[1.05rem] font-medium tracking-tight">
          <span className="font-semibold">Mahin<span className="text-signal">.</span></span>
          <span className="sr-only">, home</span>
        </Link>

        <nav aria-label="Primary" className="hidden min-[1150px]:block">
          <ul className="flex items-center gap-1">
            {primaryNav.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={isActive(n.href) ? "page" : undefined}
                  className={cx(
                    "rounded-full px-3 py-2 text-[0.95rem] transition-colors",
                    isActive(n.href) ? "text-ink" : "text-ink-2 hover:text-ink",
                  )}
                >
                  {n.label}
                  {isActive(n.href) && <span className="ml-1.5 inline-block h-1 w-1 rounded-full bg-signal align-middle" aria-hidden />}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openOverlay("palette")}
            className="hidden min-h-10 items-center gap-3 rounded-full border border-rule px-3.5 text-sm text-ink-2 transition-colors hover:border-rule-strong hover:text-ink sm:inline-flex"
            aria-keyshortcuts="Control+K Meta+K"
          >
            Search
            <kbd className="font-mono text-[0.75rem] text-ink-3">Ctrl K</kbd>
          </button>
          <button type="button" className="nav-theme-button hidden sm:inline-grid" aria-label={`Switch to ${nextTheme} theme`} onClick={() => setTheme(nextTheme)}>
            <span aria-hidden>{theme === "light" ? "☾" : "☀"}</span>
          </button>
          <AskButton className="inline-flex min-h-10 items-center whitespace-nowrap rounded-full bg-signal px-3 text-sm font-semibold text-signal-ink transition-opacity hover:opacity-85 sm:px-4" />
          <button
            type="button"
            className="inline-flex min-h-10 items-center rounded-full border border-rule px-4 text-sm min-[1150px]:hidden"
            onClick={() => setMenuOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
          >
            Menu
          </button>
        </div>
      </div>

      <div aria-hidden className="reading-progress" />
      <dialog
        ref={dialogRef}
        onCancel={(event) => {
          event.preventDefault();
          setMenuOpen(false);
        }}
        aria-label="Site menu"
        className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-bg p-0 text-ink backdrop:bg-black/60"
      >
        <div className="shell flex h-16 items-center justify-between">
          <span className="font-medium">Mahin</span>
          <button type="button" className="min-h-10 rounded-full border border-rule px-4 text-sm" onClick={() => setMenuOpen(false)}>
            Close
          </button>
        </div>
        <nav aria-label="Mobile" className="shell pb-8 pt-4">
          <div className="flex flex-wrap gap-2 pb-5">
            <AskButton beforeOpen={closeMenu} className="inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-bg" />
            <button type="button" className="min-h-11 rounded-full border border-rule px-5" onClick={() => openMenuAction("palette")}>
              Search
            </button>
            <button type="button" className="min-h-11 rounded-full border border-rule px-5" onClick={() => openMenuAction("terminal")}>
              Terminal
            </button>
            <button type="button" className="min-h-11 rounded-full border border-rule px-5" onClick={() => setTheme(nextTheme)}>
              {nextTheme === "dark" ? "Dark theme" : "Light theme"}
            </button>
          </div>
          <ul className="flex flex-col">
            {[{ href: "/", label: "Home" }, ...primaryNav, { href: "/experience", label: "Experience" }, { href: "/resume", label: "Résumé" }].map(
              (n) => (
                <li key={n.href} className="border-b border-rule">
                  <Link href={n.href} className="flex items-center justify-between py-4 text-[1.9rem] tracking-tight" onClick={() => setMenuOpen(false)}>
                    {n.label}
                    {isActive(n.href) && n.href !== "/" && <span className="h-2 w-2 rounded-full bg-signal" aria-hidden />}
                  </Link>
                </li>
              ),
            )}
          </ul>
        </nav>
      </dialog>
    </header>
  );
}
