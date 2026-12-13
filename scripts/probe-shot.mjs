import { chromium } from "@playwright/test";
const [url, out, js = "0", wait = "6000"] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto(url, { waitUntil: "networkidle" });
await p.evaluate(js);
await p.waitForTimeout(+wait);
await p.screenshot({ path: out });
await b.close();
