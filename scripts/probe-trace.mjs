// Records a Chrome trace for a route under 4x CPU throttling and prints the heaviest top-level events.
import { chromium } from "@playwright/test";
const route = process.argv[2] ?? "/";
const b = await chromium.launch({ channel: "chrome" });
const ctx = await b.newContext({ viewport: { width: 412, height: 823 } });
const p = await ctx.newPage();
const cdp = await ctx.newCDPSession(p);
await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
await b.startTracing(p, { categories: ["devtools.timeline", "disabled-by-default-devtools.timeline"] });
await p.goto(`http://localhost:3200${route}`, { waitUntil: "load" });
await p.waitForTimeout(3000);
const buf = await b.stopTracing();
const ev = JSON.parse(buf.toString()).traceEvents.filter((e) => e.ph === "X" && e.dur > 15000);
const agg = {};
for (const e of ev) {
  const k = e.name + (e.args?.data?.url ? " " + e.args.data.url.slice(-40) : "") + (e.args?.data?.functionName ? " fn:" + e.args.data.functionName : "");
  agg[k] = (agg[k] ?? 0) + e.dur / 1000;
}
Object.entries(agg).sort((a, b) => b[1] - a[1]).slice(0, 18).forEach(([k, v]) => console.log(Math.round(v).toString().padStart(6), k));
await b.close();
