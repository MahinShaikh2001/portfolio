import { chromium } from "@playwright/test";
const [url, js, w = "1440", h = "900"] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
await p.goto(url, { waitUntil: "networkidle" });
await p.waitForTimeout(3000);
console.log(JSON.stringify(await p.evaluate(js), null, 1));
await b.close();
