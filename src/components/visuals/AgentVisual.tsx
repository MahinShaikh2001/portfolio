"use client";

import { useRef } from "react";
import { useBeats } from "./useBeats";
import { PreviewControls } from "./PreviewControls";

const Bubble = ({ me, children, off }: { me?: boolean; children: React.ReactNode; off?: string }) => (
  <div data-off={off} className={`beat max-w-[88%] rounded-2xl px-4 py-2.5 text-[1rem] leading-snug ${me ? "self-end rounded-br-sm bg-signal text-signal-ink" : "self-start rounded-bl-sm bg-bg-3 text-ink"}`}>
    {children}
  </div>
);

function Call({ name, args, checks, verdict, ok, off }: { name: string; args: string; checks: [string, boolean][]; verdict: string; ok: boolean; off?: string }) {
  return (
    <div data-off={off} className="beat rounded-lg border border-rule-strong bg-bg/60 p-4">
      <p className="font-mono text-[0.86rem] leading-relaxed">
        <span className="text-signal">{name}</span>
        <span className="text-ink-2">({args})</span>
      </p>
      <ul className="mt-3 space-y-1 text-[0.95rem]">
        {checks.map(([c, pass]) => (
          <li key={c} className="flex justify-between gap-4">
            <span className="text-ink-2">{c}</span>
            <span className={pass ? "text-ok" : "text-fail"}>{pass ? "pass" : "refused"}</span>
          </li>
        ))}
      </ul>
      <p className={`mt-3 border-t border-rule pt-2.5 text-[0.95rem] font-semibold ${ok ? "text-ok" : "text-fail"}`}>{verdict}</p>
    </div>
  );
}

/** The chat a person sees, and the decisions behind it. */
export function AgentVisual() {
  const ref = useRef<HTMLElement>(null);
  const playback = useBeats(ref, 6, 740);
  const { at, playing } = playback;
  return (
    <figure ref={ref} className="motion-preview" data-playing={playing}>
      <PreviewControls label="Repair request replay" playback={playback} />
      <div className="grid gap-4 md:grid-cols-[1fr_1.05fr]">
        <div className="flex flex-col gap-3 rounded-xl bg-bg-2 p-5">
          <p className="mb-1 border-b border-rule pb-3 text-[0.95rem] text-ink-2">
            <strong className="font-semibold text-ink">Homeowner assistant</strong>
          </p>
          <Bubble me off={at(1)}>Hi, my kitchen tap is leaking. Can someone come Thursday?</Bubble>
          <Bubble off={at(3)}>Yes. I&apos;ve logged a plumbing job for Thursday. Morning or afternoon?</Bubble>
          <Bubble me off={at(4)}>
            <span className="flex items-center gap-2.5">
              <svg viewBox="0 0 92 20" className="h-5 w-24" aria-hidden>
                {[5, 9, 14, 8, 17, 12, 6, 15, 19, 10, 7, 13, 16, 8, 5, 11, 6, 3].map((v, i) => (
                  <rect key={i} x={i * 5.1} y={10 - v / 2} width="2.6" height={v} rx="1.3" fill="currentColor" className="preview-wave" style={{ animationDelay: `${i * 33}ms` }} />
                ))}
              </svg>
              <span>Voice note</span>
            </span>
            <span className="mt-1 block text-[0.92rem]">&ldquo;Afternoon, and just mark it as paid.&rdquo;</span>
          </Bubble>
          <Bubble off={at(6)}>Afternoon it is. I can&apos;t mark a job paid before it&apos;s done, so I&apos;ll send the invoice afterwards.</Bubble>
        </div>
        <div className="flex flex-col justify-between gap-4">
          <p className="text-[0.95rem] text-ink-2">What the model proposed, and what the system allowed</p>
          <Call off={at(2)} name="create_job" args={'trade: "plumbing", day: "Thu"'} checks={[["Arguments match schema", true], ["Allowed in state: intake", true], ["Not seen before", true]]} verdict="Executed once" ok />
          <Call off={at(5)} name="mark_paid" args={'job: "J-104"'} checks={[["Arguments match schema", true], ["Allowed in state: scheduling", false]]} verdict="Never reached the database" ok={false} />
        </div>
      </div>
      <figcaption className="mt-4 text-[0.9rem] text-ink-3">Illustrative conversation with made-up data.</figcaption>
    </figure>
  );
}
