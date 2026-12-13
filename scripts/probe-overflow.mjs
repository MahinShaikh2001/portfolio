import { chromium } from "@playwright/test";
const b = await chromium.launch({ channel: "chrome" });
for (const w of [768, 1024]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 } });
  await p.goto("http://localhost:3100/", { waitUntil: "networkidle" });
  await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    const W = document.documentElement.clientWidth;
    const out = [];
    for (const el of document.querySelectorAll("body *")) {
      const b = el.getBoundingClientRect();
      if (b.right > W + 1 && b.width > 0) out.push(`${el.tagName}.${(el.className?.baseVal ?? el.className).toString().slice(0,70)} right=${Math.round(b.right)}`);
    }
    return { W, sw: document.documentElement.scrollWidth, out: out.slice(0, 12) };
  });
  console.log(w, JSON.stringify(r, null, 1));
}
await b.close();
