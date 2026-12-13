// Light-theme screenshots: node scripts/shot-light.mjs <out> <base> <route> <w> <h> <scrollY...>
import { chromium } from "@playwright/test";
const [out, base, route, w, h, ...ys] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
await p.addInitScript(() => localStorage.setItem("mahin-theme", "light"));
await p.goto(base + route);
await p.waitForTimeout(2500);
for (const y of ys) { await p.evaluate((v) => window.scrollTo(0, v), +y); await p.waitForTimeout(900); await p.screenshot({ path: `${out}-${y}.jpg`, type: "jpeg", quality: 75 }); }
await b.close();
