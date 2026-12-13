// Scroll through a route and capture viewport slices, as a visitor sees it (real GPU).
// Usage: node scripts/slices.mjs <outDir> <base> <route> <width> <height> [stepFraction] [max]
import { chromium } from "@playwright/test";
import fs from "node:fs";
const [out, base, route, w, h, step = "0.9", max = "30"] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
const errs = [];
p.on("console", (m) => m.type() === "error" && errs.push(m.text().slice(0, 200)));
p.on("pageerror", (e) => errs.push(e.message.slice(0, 200)));
await p.goto(base + route, { waitUntil: "load" });
await p.waitForTimeout(4500);
const H = await p.evaluate(() => document.documentElement.scrollHeight);
const slug = route === "/" ? "home" : route.slice(1).replace(/[^a-z0-9-]+/gi, "_");
let i = 0;
for (let y = 0; y < H && i < +max; y += Math.round(+h * +step), i++) {
  await p.mouse.wheel(0, i ? Math.round(+h * +step) : 0);
  await p.waitForTimeout(1100);
  await p.screenshot({ path: `${out}/${slug}-${w}-${String(i).padStart(2, "0")}.jpg`, type: "jpeg", quality: 80 });
}
console.log(route, "height", H, "slices", i, "errors", errs);
await b.close();
