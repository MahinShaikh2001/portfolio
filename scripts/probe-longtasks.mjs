// Measures long tasks on a route under 4x CPU throttling (mobile-ish), optionally with reduced motion.
// Usage: node scripts/probe-longtasks.mjs /architecture [reduce]
import { chromium } from "@playwright/test";
const [route = "/", reduce] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" });
const ctx = await b.newContext({ viewport: { width: 412, height: 823 }, reducedMotion: reduce ? "reduce" : "no-preference" });
const p = await ctx.newPage();
const cdp = await ctx.newCDPSession(p);
await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
await p.addInitScript(() => {
  window.__lt = [];
  new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: "longtask", buffered: true });
});
await p.goto(`http://localhost:3200${route}`, { waitUntil: "load" });
await p.waitForTimeout(5000);
const lt = await p.evaluate(() => window.__lt);
const tbt = lt.reduce((s, [, d]) => s + Math.max(0, d - 50), 0);
console.log(route, reduce ? "reduced" : "full", "longtasks", JSON.stringify(lt), "TBT~", tbt);
await b.close();
