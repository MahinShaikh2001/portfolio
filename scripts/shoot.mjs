// Visual review: screenshots + console errors + horizontal overflow for key routes.
// Usage: node scripts/shoot.mjs <outDir> [baseUrl] [routes,comma,separated]
import { chromium } from "@playwright/test";
import fs from "node:fs";

const out = process.argv[2] ?? "screenshots";
const base = process.argv[3] ?? "http://localhost:3100";
const routes = (process.argv[4] ?? "/,/projects,/projects/homesorted,/lab,/lab/agentic-simulator,/skills,/architecture,/about,/contact,/articles/agents-propose-systems-dispose").split(",");
const viewports = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const report = [];
for (const vp of viewports) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1 });
  for (const r of routes) {
    const page = await ctx.newPage();
    const errors = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 300)));
    page.on("pageerror", (e) => errors.push("pageerror: " + e.message.slice(0, 300)));
    await page.goto(base + r, { waitUntil: "networkidle", timeout: 120000 });
    await page.waitForTimeout(Number(process.env.WAIT ?? 3500));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const slug = (r === "/" ? "home" : r.slice(1).replace(/[^a-z0-9=-]+/gi, "_")) + "-" + vp.name;
    await page.screenshot({ path: `${out}/${slug}.png`, fullPage: process.env.FULL === "1" });
    report.push({ route: r, vp: vp.name, overflow, errors });
    await page.close();
  }
  await ctx.close();
}
await browser.close();
fs.writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2));
for (const x of report) console.log(`${x.vp.padEnd(8)} ${x.route.padEnd(42)} overflow=${x.overflow} errors=${x.errors.length}${x.errors.length ? " :: " + x.errors[0] : ""}`);
