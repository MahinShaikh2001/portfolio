import { test, expect } from "@playwright/test";

const widths = [360, 768, 1024, 1920];
const routes = ["/", "/projects/learning-document-pipeline", "/lab/indoor-positioning", "/skills"];

for (const w of widths) {
  for (const r of routes) {
    test(`no horizontal overflow at ${w}px: ${r}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 900 });
      await page.goto(r);
      await page.waitForTimeout(1500);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
}
