"use client";

import { usePathname } from "next/navigation";
import { profile } from "@/content/profile";
import { CopyEmail } from "./CopyEmail";

/** Pages that already end with a full contact section get a quiet identity line instead of a repeat. */
const HAS_CONTACT_SECTION = new Set(["/", "/contact"]);

export function FooterPitch() {
  const pathname = usePathname();
  if (HAS_CONTACT_SECTION.has(pathname)) {
    return (
      <div className="flex flex-col gap-2">
        <p className="h3">{profile.name}</p>
        <p className="text-ink-2">{profile.title}</p>
        <p className="text-sm text-ink-3">{profile.availabilityLong}</p>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-5">
      <p className="h3 max-w-[22ch]">Building something that needs to think reliably?</p>
      <div className="flex flex-wrap items-center gap-3">
        <CopyEmail />
        <a href={profile.linkedin} className="text-ink-2 underline decoration-rule-strong underline-offset-4 hover:text-ink" rel="me noopener" target="_blank">
          LinkedIn
        </a>
        <a href={profile.resumePath} className="text-ink-2 underline decoration-rule-strong underline-offset-4 hover:text-ink" download>
          Download résumé (PDF)
        </a>
      </div>
      <p className="text-sm text-ink-3">{profile.availabilityLong}</p>
    </div>
  );
}
