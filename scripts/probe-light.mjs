// Light-theme and reduced-motion screenshots for a set of routes.
import { chromium } from "@playwright/test";
const out = process.argv[2], base = process.argv[3] ?? "http://localhost:3200";
const routes = (process.argv[4] ?? "/").split(",");
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
for (const vp of [{ n: "desktop", w: 1440, h: 900 }, { n: "mobile", w: 390, h: 844 }]) {
  const ctx = await b.newContext({ viewport: { width: vp.w, height: vp.h } });
  await ctx.addInitScript(() => { localStorage.setItem("mahin-theme", "light"); });
  for (const r of routes) {
    const p = await ctx.newPage();
    await p.goto(base + r, { waitUntil: "networkidle" });
    await p.waitForTimeout(4500);
    const slug = (r === "/" ? "home" : r.slice(1).replace(/[^a-z0-9-]+/gi, "_"));
    await p.screenshot({ path: `${out}/light-${slug}-${vp.n}.png` });
    await p.close();
  }
}
await b.close();
