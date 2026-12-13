"use client";

import { useEffect, useRef, useState } from "react";
import { Button, LogPanel, Panel, Stat, cx } from "@/components/ui/controls";
import { useReducedMotion } from "@/lib/prefs";
import { mulberry32 } from "@/lib/ml/prng";
import { encodeFrame, parseFrame, type Frame } from "@/lib/ml/telemetry";

/* ───────────── Synthetic route: a ~3 km loop, deterministic ───────────── */

const ROUTE: [number, number][] = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2;
  const wobble = 1 + 0.12 * Math.sin(i * 2.3);
  return [51.504 + 0.0042 * Math.sin(a) * wobble, -0.129 + 0.0082 * Math.cos(a) * wobble];
});
const R_LAT = 111_320;
const segLen = (a: [number, number], b: [number, number]) =>
  Math.hypot((b[0] - a[0]) * R_LAT, (b[1] - a[1]) * R_LAT * Math.cos((a[0] * Math.PI) / 180));
const SEGS = ROUTE.map((p, i) => segLen(p, ROUTE[(i + 1) % ROUTE.length]));
const LOOP = SEGS.reduce((s, v) => s + v, 0);

function positionAt(dist: number): { lat: number; lon: number } {
  let d = ((dist % LOOP) + LOOP) % LOOP;
  for (let i = 0; i < ROUTE.length; i++) {
    if (d <= SEGS[i]) {
      const t = d / SEGS[i];
      const a = ROUTE[i];
      const b = ROUTE[(i + 1) % ROUTE.length];
      return { lat: a[0] + (b[0] - a[0]) * t, lon: a[1] + (b[1] - a[1]) * t };
    }
    d -= SEGS[i];
  }
  return { lat: ROUTE[0][0], lon: ROUTE[0][1] };
}

/* ───────────── Simulation ───────────── */

type Code = "P0217" | "P0562" | "EVT-HB" | "EVT-FD";
type Sim = {
  t: number;
  dist: number;
  speed: number;
  target: number;
  nextTarget: number;
  rpm: number;
  gear: number;
  coolant: number;
  fuel: number;
  vbat: number;
  overheatUntil: number;
  alternatorFault: boolean;
  pendingBrake: boolean;
  pendingFuelDrop: boolean;
  decel: number;
  active: Code[];
  log: { text: string; tone?: "ok" | "warn" | "fail" | "signal" | "dim" }[];
};

const START_TS = Date.UTC(2026, 2, 2, 8, 0, 0) / 1000;
const IMEI = "356938035643809";
const RATIO = [0, 110, 65, 45, 35, 28];

const INITIAL: Sim = {
  t: 0,
  dist: 0,
  speed: 0,
  target: 40,
  nextTarget: 20,
  rpm: 780,
  gear: 1,
  coolant: 84,
  fuel: 64,
  vbat: 13.9,
  overheatUntil: -1,
  alternatorFault: false,
  pendingBrake: false,
  pendingFuelDrop: false,
  decel: 0,
  active: [],
  log: [{ text: "00:00:00  ignition on, telemetry stream started", tone: "dim" }],
};

const EXPLAIN: Record<Code, { title: string; body: string }> = {
  P0217: {
    title: "P0217 · Engine coolant over-temperature",
    body: "Coolant is above 110 °C. Continued high load risks head-gasket damage. Reduce load, then check coolant level, fan and thermostat.",
  },
  P0562: {
    title: "P0562 · System voltage low",
    body: "Battery voltage is below 11.8 V while the engine runs, so the alternator is probably not charging. The vehicle may not restart once switched off.",
  },
  "EVT-HB": {
    title: "EVT-HB · Harsh braking",
    body: "Speed fell faster than 15 km/h per second (about 0.42 g). Logged for driver-behaviour scoring; repeated events usually mean following too closely.",
  },
  "EVT-FD": {
    title: "EVT-FD · Sudden fuel drop",
    body: "Fuel level fell far faster than consumption can explain. Possible siphoning or a failing level sender; compare with the next refuel receipt.",
  },
};

const clock = (t: number) => new Date((START_TS + t) * 1000).toISOString().slice(11, 19);

function tick(s: Sim, rand: () => number): Sim {
  const dt = 1;
  const t = s.t + dt;
  const n = () => rand() - 0.5;
  let { target, nextTarget } = s;
  if (t >= nextTarget) {
    target = [0, 30, 45, 50, 60, 70, 90][Math.floor(rand() * 7)];
    nextTarget = t + 15 + Math.floor(rand() * 20);
  }
  let speed = s.speed + Math.max(-6, Math.min(4, (target - s.speed) * 0.25)) + n() * 0.8;
  if (s.pendingBrake) speed = s.speed - 34;
  speed = Math.max(0, speed);
  const decel = (s.speed - speed) / dt;
  const gear = speed < 15 ? 1 : speed < 30 ? 2 : speed < 50 ? 3 : speed < 70 ? 4 : 5;
  const rpm = Math.max(760, speed * RATIO[gear]) + n() * 40;
  const overheating = t < s.overheatUntil;
  const coolTarget = overheating ? 126 : 86 + (rpm / 3000) * 8;
  const coolant = s.coolant + (coolTarget - s.coolant) * (overheating ? 0.12 : 0.06) + n() * 0.3;
  let fuel = s.fuel - (0.012 + speed * 0.0007) * dt;
  if (s.pendingFuelDrop) fuel -= 12;
  fuel = Math.max(0, fuel);
  const vTarget = s.alternatorFault ? 11.2 : 13.9;
  const vbat = s.vbat + (vTarget - s.vbat) * (s.alternatorFault ? 0.18 : 0.3) + n() * 0.04;

  // Rule-based diagnostics on the readings themselves, not on which button was pressed.
  const raised: Code[] = [];
  const cleared: Code[] = [];
  const has = (c: Code) => s.active.includes(c);
  let active = [...s.active];
  const raise = (c: Code) => {
    if (!active.includes(c)) {
      active.push(c);
      raised.push(c);
    }
  };
  const clear = (c: Code) => {
    if (active.includes(c)) {
      active = active.filter((x) => x !== c);
      cleared.push(c);
    }
  };
  if (coolant >= 110) raise("P0217");
  else if (has("P0217") && coolant < 100) clear("P0217");
  if (vbat < 11.8) raise("P0562");
  else if (has("P0562") && vbat > 12.6) clear("P0562");
  if (decel > 15) raise("EVT-HB");
  const fuelDrop = s.fuel - fuel;
  if (fuelDrop > 4) raise("EVT-FD");

  const log = [...s.log];
  const ts = clock(t);
  for (const c of raised) {
    const detail =
      c === "P0217"
        ? `coolant ${coolant.toFixed(0)} °C`
        : c === "P0562"
          ? `battery ${vbat.toFixed(2)} V`
          : c === "EVT-HB"
            ? `−${decel.toFixed(0)} km/h in 1 s ≈ ${(decel / 3.6 / 9.81).toFixed(2)} g`
            : `fuel −${fuelDrop.toFixed(1)}% in 1 s`;
    log.push({ text: `${ts}  ${c}  ${detail}`, tone: c.startsWith("P") ? "fail" : "warn" });
  }
  for (const c of cleared) log.push({ text: `${ts}  ${c} cleared (reading back in range)`, tone: "ok" });

  return {
    ...s,
    t,
    dist: s.dist + (speed / 3.6) * dt,
    speed,
    target: s.pendingBrake ? Math.min(target, 20) : target,
    nextTarget,
    rpm,
    gear,
    coolant,
    fuel,
    vbat,
    pendingBrake: false,
    pendingFuelDrop: false,
    decel,
    active,
    log: log.slice(-40),
  };
}

function toFrame(s: Sim): Frame {
  const p = positionAt(s.dist);
  return {
    imei: IMEI,
    ts: START_TS + s.t,
    lat: p.lat,
    lon: p.lon,
    speed: s.speed,
    rpm: s.rpm,
    coolant: s.coolant,
    fuel: s.fuel,
    vbat: s.vbat,
    io: { ignition: true, engine: s.rpm > 300, seatbelt: true, door: false },
  };
}

/* ───────────── Component ───────────── */

export default function VehicleTwinExperiment() {
  const reduced = useReducedMotion();
  const [sim, setSim] = useState<Sim>(INITIAL);
  const simRef = useRef<Sim>(INITIAL);
  const randRef = useRef<(() => number) | null>(null);
  const [userRunning, setUserRunning] = useState<boolean | null>(null);
  const [hidden, setHidden] = useState(false);
  const [corrupt, setCorrupt] = useState(false);

  const running = userRunning ?? !reduced;
  const ticking = running && !hidden;

  const advance = (mutate?: (s: Sim) => Sim) => {
    randRef.current ??= mulberry32(2026);
    const base = mutate ? mutate(simRef.current) : simRef.current;
    simRef.current = tick(base, randRef.current);
    setSim(simRef.current);
  };
  const advanceRef = useRef(advance);
  useEffect(() => {
    advanceRef.current = advance;
  });

  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    if (!ticking) return;
    const id = window.setInterval(() => advanceRef.current(), 800);
    return () => window.clearInterval(id);
  }, [ticking]);

  const inject = (label: string, m: (s: Sim) => Sim) => () =>
    advance((s) => ({ ...m(s), log: [...s.log, { text: `${clock(s.t)}  injected: ${label}`, tone: "signal" as const }] }));

  const frame = encodeFrame(toFrame(sim));
  const shown = corrupt ? frame.replace(/SPD=(\d)/, (_, d: string) => `SPD=${(Number(d) + 1) % 10}`) : frame;
  const parsed = parseFrame(shown);
  const pos = positionAt(sim.dist);

  const status = `${ticking ? "Streaming" : hidden ? "Paused while tab hidden" : "Paused"}. ${sim.active.length ? `Active: ${sim.active.join(", ")}.` : "No active diagnostics."}`;

  return (
    <div className="flex flex-col gap-5">
      <p className="text-ink-2">
        A synthetic vehicle streams telemetry once per simulated second. Inject a fault and watch the raw frame, the parsed fields and the diagnostic rules react.
      </p>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Panel className="flex flex-col gap-4">
          <VanSvg sim={sim} />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <Stat label="Speed" value={`${sim.speed.toFixed(0)} km/h`} hint={`gear ${sim.gear}`} />
            <Stat label="Engine" value={`${Math.round(sim.rpm)} rpm`} />
            <Stat label="Coolant" value={<span className={sim.coolant >= 110 ? "text-fail" : sim.coolant >= 100 ? "text-warn" : undefined}>{sim.coolant.toFixed(0)} °C</span>} />
            <Stat label="Fuel" value={`${sim.fuel.toFixed(1)} %`} />
            <Stat label="Battery" value={<span className={sim.vbat < 11.8 ? "text-fail" : undefined}>{sim.vbat.toFixed(2)} V</span>} />
            <Stat label="Odometer (trip)" value={`${(sim.dist / 1000).toFixed(2)} km`} />
          </div>
        </Panel>
        <Panel className="flex flex-col gap-3">
          <h3 className="text-sm text-ink-2">Position along synthetic route</h3>
          <RouteMap dist={sim.dist} />
          <p className="font-mono text-sm text-ink-2 tabular-nums">
            {pos.lat.toFixed(5)}, {pos.lon.toFixed(5)}
          </p>
        </Panel>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary" onClick={() => setUserRunning(!running)} aria-pressed={running}>
          {running ? "Pause" : "Resume"}
        </Button>
        <Button onClick={() => advance()} disabled={ticking}>
          Advance 1 s
        </Button>
        <span className="text-sm text-ink-3" aria-live="polite">
          {status}
          {reduced && userRunning === null ? " Auto-play is off because reduced motion is on." : ""}
        </span>
      </div>

      <section aria-label="Inject diagnostic events" className="flex flex-col gap-2">
        <h3 className="text-sm text-ink-2">Inject an event</h3>
        <div className="flex flex-wrap gap-2">
          <Button onClick={inject("cooling fan failure", (s) => ({ ...s, overheatUntil: s.t + 45 }))}>Overheat</Button>
          <Button onClick={inject("alternator failure", (s) => ({ ...s, alternatorFault: true }))} disabled={sim.alternatorFault}>
            Low battery
          </Button>
          <Button onClick={inject("emergency stop", (s) => ({ ...s, pendingBrake: true }))} disabled={sim.speed < 20}>
            Harsh braking
          </Button>
          <Button onClick={inject("fuel siphoned", (s) => ({ ...s, pendingFuelDrop: true }))} disabled={sim.fuel < 15}>
            Sudden fuel drop
          </Button>
          <Button
            variant="quiet"
            onClick={inject("faults repaired", (s) => ({ ...s, overheatUntil: -1, alternatorFault: false, active: s.active.filter((c) => c.startsWith("P")) }))}
          >
            Repair faults &amp; acknowledge events
          </Button>
        </div>
        {sim.speed < 20 && <p className="text-xs text-ink-3">Harsh braking needs the van moving above 20 km/h.</p>}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section aria-label="Raw device frame" className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm text-ink-2">Raw device string</h3>
            <label className="flex items-center gap-2 text-sm text-ink-2">
              <input type="checkbox" checked={corrupt} onChange={(e) => setCorrupt(e.target.checked)} className="h-4 w-4 accent-[var(--signal)]" />
              Simulate a transmission error
            </label>
          </div>
          <pre tabIndex={0} className="rounded-md border border-rule bg-bg p-3 font-mono text-[0.8rem] leading-relaxed break-all whitespace-pre-wrap text-ink">{shown}</pre>
          <p className={cx("font-mono text-sm", parsed.checksumOk ? "text-ok" : "text-fail")}>
            checksum {parsed.received} {parsed.checksumOk ? "= computed, frame accepted" : `≠ computed ${parsed.expected}, frame rejected`}
          </p>
        </section>
        <section aria-label="Parsed fields" className="min-w-0">
          <h3 className="mb-2 text-sm text-ink-2">Parsed fields</h3>
          <div className="overflow-x-auto rounded-md border border-rule" tabIndex={0}>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-rule text-left text-ink-3">
                  <th className="px-3 py-1.5 font-normal">Key</th>
                  <th className="px-3 py-1.5 font-normal">Raw</th>
                  <th className="px-3 py-1.5 font-normal">Decoded</th>
                </tr>
              </thead>
              <tbody className="font-mono text-[0.78rem]">
                {parsed.fields.map((f) => (
                  <tr key={f.key} className={cx("border-b border-rule last:border-0", !parsed.checksumOk && "opacity-50")}>
                    <td className="px-3 py-1 text-ink-2">{f.key}</td>
                    <td className="px-3 py-1 break-all text-ink">{f.raw}</td>
                    <td className={cx("px-3 py-1", f.ok ? "text-ink-2" : "text-fail")}>{f.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section aria-label="Active diagnostics" className="flex flex-col gap-2">
          <h3 className="text-sm text-ink-2">Active diagnostics</h3>
          {sim.active.length === 0 && <p className="text-sm text-ink-3">None. All readings are within their rule thresholds.</p>}
          <ul className="flex flex-col gap-2" aria-live="polite">
            {sim.active.map((c) => (
              <li key={c} className={cx("rounded-md border p-3", c.startsWith("P") ? "border-fail/50" : "border-warn/50")}>
                <p className={cx("font-mono text-sm", c.startsWith("P") ? "text-fail" : "text-warn")}>{EXPLAIN[c].title}</p>
                <p className="mt-1 text-sm text-ink-2">{EXPLAIN[c].body}</p>
              </li>
            ))}
          </ul>
        </section>
        <LogPanel title="Event log" lines={sim.log} live={false} className="max-h-64" />
      </div>
    </div>
  );
}

function VanSvg({ sim }: { sim: Sim }) {
  const wheelDeg = ((sim.dist / 0.35) * (180 / Math.PI)) % 360;
  const braking = sim.decel > 3;
  const hot = sim.coolant >= 110;
  const wheel = (cx: number) => (
    <g transform={`translate(${cx} 118)`}>
      <circle r={17} fill="var(--bg)" stroke="var(--ink-2)" strokeWidth={3} />
      <g transform={`rotate(${wheelDeg})`}>
        {[0, 72, 144, 216, 288].map((a) => (
          <line key={a} x1={0} y1={0} x2={0} y2={-11} stroke="var(--ink-3)" strokeWidth={2} transform={`rotate(${a})`} />
        ))}
      </g>
      <circle r={3} fill="var(--ink-2)" />
    </g>
  );
  return (
    <svg viewBox="0 0 320 145" className="h-auto w-full" role="img" aria-label={`Side view of the synthetic van at ${sim.speed.toFixed(0)} km/h${braking ? ", braking" : ""}${hot ? ", engine overheating" : ""}.`}>
      <line x1={0} y1={136} x2={320} y2={136} stroke="var(--rule-strong)" />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const x = (((i * 64 - sim.dist * 6) % 384) + 384) % 384 - 32;
        return <line key={i} x1={x} y1={140} x2={x + 24} y2={140} stroke="var(--rule-strong)" strokeWidth={2} />;
      })}
      <path
        d="M40 118 V62 Q40 46 56 46 H196 L236 70 L270 80 Q282 84 282 96 V118 Z"
        fill="var(--bg-3)"
        stroke="var(--ink-2)"
        strokeWidth={2}
      />
      <path d="M200 52 L230 72 H200 Z" fill="var(--bg-2)" stroke="var(--ink-3)" />
      <line x1={196} y1={50} x2={196} y2={118} stroke="var(--rule-strong)" />
      <rect x={276} y={88} width={6} height={8} rx={1} fill="var(--metal)" />
      <rect x={36} y={92} width={6} height={12} rx={1} fill={braking ? "var(--fail)" : "var(--bg-2)"} stroke="var(--ink-3)" />
      {hot && (
        <g aria-hidden="true">
          <path d="M252 72 q4 -8 0 -16 q-4 -8 0 -16" fill="none" stroke="var(--fail)" strokeWidth={2} />
          <path d="M262 74 q4 -8 0 -16 q-4 -8 0 -16" fill="none" stroke="var(--fail)" strokeWidth={2} />
        </g>
      )}
      <text x={60} y={80} className="fill-ink-3 font-mono text-[10px]">
        UNIT 07 · SYNTHETIC
      </text>
      {wheel(84)}
      {wheel(240)}
    </svg>
  );
}

function RouteMap({ dist }: { dist: number }) {
  const lats = ROUTE.map((p) => p[0]);
  const lons = ROUTE.map((p) => p[1]);
  const [la0, la1, lo0, lo1] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)];
  const w = 240;
  const h = 150;
  const x = (lon: number) => 12 + ((lon - lo0) / (lo1 - lo0)) * (w - 24);
  const y = (lat: number) => 12 + (1 - (lat - la0) / (la1 - la0)) * (h - 24);
  const p = positionAt(dist);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full max-w-md" role="img" aria-label="Map of the synthetic route loop with the vehicle's current position">
      <polygon points={ROUTE.map((q) => `${x(q[1])},${y(q[0])}`).join(" ")} fill="none" stroke="var(--rule-strong)" strokeWidth={4} strokeLinejoin="round" />
      <circle cx={x(p.lon)} cy={y(p.lat)} r={5} fill="var(--signal)" />
    </svg>
  );
}
