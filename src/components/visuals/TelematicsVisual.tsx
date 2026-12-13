const ROUTE = "M-20 470 C 120 450, 150 380, 250 372 S 400 400, 470 330 S 560 190, 690 200 S 850 290, 960 240 S 1110 90, 1240 70";
const roads = [
  "M-20 120 C 200 160, 330 90, 520 130 S 900 60, 1240 190",
  "M180 -20 C 200 160, 130 300, 260 560",
  "M520 -20 C 480 140, 590 300, 540 560",
  "M860 -20 C 900 160, 800 330, 880 560",
  "M-20 300 C 240 250, 480 250, 700 330 S 1050 430, 1240 400",
  "M1090 -20 C 1050 200, 1160 380, 1100 560",
];

/** The road the truck drove. Days are marked along it because the telemetry window is seven days. */
export function TelematicsMap({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1200 540" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      {roads.map((d) => (
        <path key={d} d={d} fill="none" stroke="var(--rule)" strokeWidth="9" />
      ))}
      <path d={ROUTE} fill="none" stroke="var(--bg-3)" strokeWidth="12" strokeLinecap="round" />
      <path d={ROUTE} fill="none" stroke="var(--signal)" strokeWidth="3" strokeLinecap="round" className="flow-line" style={{ strokeDasharray: "14 10", animationName: "flow-road", animationDuration: "1.4s" }} />
      {[[250, 372], [470, 330], [690, 200], [960, 240]].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="7" fill="var(--bg)" stroke="var(--signal)" strokeWidth="2.5" />
        </g>
      ))}
      <circle cx="960" cy="240" r="26" fill="var(--warn)" opacity="0.18" />
      <circle cx="960" cy="240" r="9" fill="var(--warn)" />
    </svg>
  );
}

const steps: [string, string, string][] = [
  ["Find the vehicle", "“truck 4512” is matched to TRK-4521", "Fuzzy matching absorbs the typo, then maps to the device"],
  ["Read the last 7 days", "Coolant 112 °C, speed 64 km/h, ignition on", "Device strings and IO fields parsed from Cassandra"],
  ["Look up the code", "P0217: engine over-temperature condition", "Closest passage in the documentation, by cosine similarity"],
];

export function TelematicsVisual() {
  return (
    <figure className="self-start rounded-xl border border-rule-strong bg-bg/90 p-5 md:p-7">
      <p className="text-[clamp(1.2rem,1.8vw,1.55rem)] font-semibold leading-snug tracking-tight">&ldquo;Why is truck 4512 showing P0217?&rdquo;</p>
      <ol className="mt-5">
        {steps.map(([a, b, c]) => (
          <li key={a} className="grid gap-1 border-t border-rule py-3.5 sm:grid-cols-[9.5rem_1fr]">
            <span className="text-ink-2">{a}</span>
            <span>
              <span className="block font-semibold leading-snug">{b}</span>
              <span className="text-[0.95rem] text-ink-2">{c}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="border-t-2 border-signal pt-4">The engine is running too hot. Coolant is at 112 °C while the truck is moving, so ask the driver to stop safely and check the coolant level.</p>
      <figcaption className="mt-4 text-[0.9rem] text-ink-3">Made-up vehicle and readings.</figcaption>
    </figure>
  );
}
