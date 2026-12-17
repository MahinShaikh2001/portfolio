import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const routes = ["/", "/projects", "/projects/home-service-agents", "/lab", "/lab/kmeans", "/lab/rag-playground", "/skills", "/architecture", "/articles/context-is-a-budget", "/about", "/contact", "/resume", "/experience"];

for (const r of routes) {
  test(`axe: ${r}`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("mahin-theme", "dark"));
    await page.goto(r);
    await page.waitForTimeout(2500);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    if (serious.length) console.log(r, JSON.stringify(serious.map((v) => ({ id: v.id, n: v.nodes.length, sample: v.nodes[0]?.target, msg: v.nodes[0]?.failureSummary?.slice(0, 160) })), null, 1));
    expect(serious).toEqual([]);
  });
}

// The light theme uses separate tokens, so check its contrast too.
const lightRoutes = ["/", "/projects/home-service-agents", "/lab/kmeans", "/lab/agentic-simulator", "/skills", "/architecture", "/contact"];
for (const r of lightRoutes) {
  test(`axe (light theme): ${r}`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("mahin-theme", "light"));
    await page.goto(r);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.waitForTimeout(2500);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    if (serious.length) console.log(r, JSON.stringify(serious.map((v) => ({ id: v.id, n: v.nodes.length, sample: v.nodes[0]?.target, msg: v.nodes[0]?.failureSummary?.slice(0, 200) })), null, 1));
    expect(serious).toEqual([]);
  });
}
