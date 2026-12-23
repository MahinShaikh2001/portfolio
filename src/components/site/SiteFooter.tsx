import Link from "next/link";
import { profile } from "@/content/profile";
import { allPages } from "./nav";
import { PrefToggles } from "./PrefToggles";
import { FooterPitch } from "./FooterPitch";

export function SiteFooter() {
  return (
    <footer className="border-t border-rule">
      <div className="shell grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr]">
        <FooterPitch />
        <nav aria-label="Footer">
          <h2 className="mb-3 text-sm text-ink-3">Pages</h2>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-[0.95rem]">
            {allPages.map((p) => (
              <li key={p.href}>
                <Link href={p.href} className="text-ink-2 hover:text-ink">
                  {p.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex flex-col gap-4">
          <h2 className="text-sm text-ink-3">Display</h2>
          <PrefToggles />
          <p className="text-sm text-ink-3">
            Press <kbd className="font-mono text-ink-2">Ctrl K</kbd> to search, or <kbd className="font-mono text-ink-2">`</kbd> for the terminal.
          </p>
        </div>
      </div>
      <div className="shell flex flex-col justify-between gap-2 border-t border-rule py-6 text-sm text-ink-3 sm:flex-row">
        <p>© 2026 {profile.name}. Built with Next.js and procedural animation.</p>
        <p>No tracking. No cookies.</p>
      </div>
    </footer>
  );
}
