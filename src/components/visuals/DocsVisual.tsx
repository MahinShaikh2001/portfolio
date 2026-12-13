import { AnimatedPlot } from "./AnimatedPlot";

const formats = ["PDF", "Word", "PowerPoint", "Excel", "Audio", "Video", "Images"];
const search = ["Semantic", "Keyword", "Hybrid", "Metadata"];

/** Curves from n evenly spaced rows to m evenly spaced rows. Stretches with its column. */
function Wires({ from, to, live }: { from: number; to: number; live?: number }) {
  const y = (i: number, n: number) => ((i + 0.5) / n) * 100;
  const paths: { d: string; hot: boolean }[] = [];
  for (let i = 0; i < Math.max(from, to); i++) {
    const a = y(Math.min(i, from - 1), from);
    const b = y(Math.min(i, to - 1), to);
    paths.push({ d: `M0 ${a} C 50 ${a}, 50 ${b}, 100 ${b}`, hot: live === undefined || live === i });
  }
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="hidden h-full w-full lg:block" aria-hidden>
      {paths.map((p) => (
        <path key={p.d} d={p.d} pathLength="1" fill="none" vectorEffect="non-scaling-stroke" stroke={p.hot ? "var(--signal)" : "var(--rule-strong)"} strokeWidth={p.hot ? 1.8 : 1.2} className={p.hot ? "plot-line" : undefined} />
      ))}
    </svg>
  );
}

/** Seven formats converge, one provider fails, the job still finishes. */
export function DocsVisual() {
  return (
    <AnimatedPlot label="Document ingestion and provider failover">
      <div className="grid gap-y-6 lg:h-[25rem] lg:grid-cols-[auto_1fr_auto_0.8fr_auto_0.8fr_auto] lg:items-stretch">
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[clamp(1.35rem,2vw,1.9rem)] font-semibold tracking-tight [font-stretch:108%] lg:flex-col lg:gap-0">
          {formats.map((f) => (
            <li key={f} className="flex items-center lg:flex-1 lg:pr-5">
              {f}
            </li>
          ))}
        </ul>
        <Wires from={7} to={1} />
        <div className="flex items-center">
          <div className="plot-mark w-full rounded-lg bg-bg-3 px-5 py-5 lg:w-52">
            <p className="font-semibold">One shared record</p>
            <p className="mt-1 text-[0.95rem] leading-snug text-ink-2">Text, OCR and media extraction end in the same structure</p>
          </div>
        </div>
        <Wires from={1} to={3} live={1} />
        <ul className="flex flex-col gap-2 lg:gap-0">
          {[
            ["OpenAI", "Rate limited, backing off", "text-warn"],
            ["Anthropic Claude", "Took over this request", "text-ok"],
            ["Google Gemini", "Ready as next fallback", "text-ink-2"],
          ].map(([n, st, c]) => (
            <li key={n} className="flex flex-1 items-center">
              <div className="plot-mark w-full border-l-2 border-rule-strong py-1 pl-4 lg:w-56" style={{ animationDelay: n === "OpenAI" ? "900ms" : "1350ms" }}>
                <p className="font-semibold">{n}</p>
                <p className={`text-[0.95rem] ${c}`}>{st}</p>
              </div>
            </li>
          ))}
        </ul>
        <Wires from={1} to={4} />
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[clamp(1.2rem,1.6vw,1.55rem)] font-semibold tracking-tight lg:flex-col lg:gap-0">
          {search.map((f) => (
            <li key={f} className="flex flex-col justify-center lg:flex-1 lg:pl-5">
              {f}
            </li>
          ))}
        </ul>
      </div>
      <figcaption className="mt-5 text-[0.9rem] text-ink-3">How a job survives a provider failure. States shown are an example, not live status.</figcaption>
    </AnimatedPlot>
  );
}
