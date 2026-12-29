import { test, expect, type Page } from "@playwright/test";
import { allProjects } from "../../src/content/projects";
import { skills } from "../../src/content/skills";

function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  return errors;
}

test("home renders hero, project sections and career without errors", async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /Mohamad\s+Mahin Shaikh/ })).toBeVisible();
  await page.getByRole("link", { name: "Explore skills", exact: true }).click();
  await expect(page).toHaveURL(/#skill-showcase$/);
  const showcase = page.getByRole("region", { name: "Skills in practice" });
  await expect(showcase.getByRole("heading", { level: 3 })).toHaveCount(6);
  await expect(showcase.getByRole("link", { name: "Try the browser wall scan" })).toHaveAttribute("href", "/projects/floorplan-cv#wall-scan");
  await page.getByRole("link", { name: "View case studies" }).click();
  await expect(page).toHaveURL(/#work$/);
  await expect(page.getByRole("heading", { name: "Messaging Agents for Home Services", level: 3 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Where I've worked" })).toBeVisible();
  const moreCases = page.getByRole("navigation", { name: "More case studies" });
  await expect(moreCases.getByRole("link")).toHaveCount(4);
  await moreCases.getByRole("link", { name: /Fleet Diagnostics with Retrieval/ }).click();
  await expect(page).toHaveURL(/\/projects\/telematics-rag$/);
  await page.waitForTimeout(1500);
  expect(errors).toEqual([]);
});

test("illustration reacts to input, supports both networks and holds still when paused", async ({ page }) => {
  await page.goto("/");
  const art = page.locator(".drawing");
  const canvas = art.locator("canvas");
  const sample = () => canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL());
  await expect(art.getByRole("button", { name: "Wall scan" })).toHaveAttribute("aria-pressed", "true");
  await expect(art.getByRole("link", { name: /Try the wall scan/ })).toHaveAttribute("href", "/projects/floorplan-cv#wall-scan");
  const initial = await sample();
  await art.hover({ position: { x: 90, y: 180 } });
  await expect.poll(async () => (await sample()) !== initial).toBe(true);
  for (const name of ["Neural network", "Inference flow", "Wall scan"]) {
    const previous = await sample();
    const action = art.getByRole("button", { name, exact: true });
    await action.click();
    await expect(action).toHaveAttribute("aria-pressed", "true");
    await expect.poll(async () => (await sample()) !== previous).toBe(true);
  }
  await art.getByRole("button", { name: "Pause animation" }).click();
  await expect(art.getByRole("button", { name: "Play animation" })).toBeVisible();
  await page.waitForTimeout(250);
  const paused = await sample();
  await page.mouse.move(1060, 286);
  await page.waitForTimeout(300);
  expect(await sample()).toEqual(paused);
  await art.getByRole("button", { name: "Play animation" }).click();
  await expect.poll(async () => (await sample()) !== paused).toBe(true);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(art.getByRole("button", { name: "Play animation" })).toBeVisible();
  await page.waitForTimeout(350);
  const still = await sample();
  await page.mouse.move(1220, 315);
  await page.waitForTimeout(300);
  expect(await sample()).toEqual(still);
});

test("project previews loop in view and pause on the result", async ({ page }) => {
  await page.goto("/projects/home-service-agents#preview");
  const agent = page.locator("figure").filter({ hasText: "Repair request replay" });
  await agent.scrollIntoViewIfNeeded();
  await expect(agent).toHaveAttribute("data-playing", "true");
  await expect(agent).toHaveAttribute("data-playing", "false", { timeout: 6000 });
  await expect(agent).toHaveAttribute("data-playing", "true");
  await agent.getByRole("button", { name: "Pause: Repair request replay" }).click();
  await expect(agent.getByText("Never reached the database")).toBeVisible();
  await expect(agent.getByRole("button", { name: "Resume: Repair request replay" })).toBeVisible();

  await page.goto("/projects/telematics-rag#preview");
  const tracking = page.locator("figure").filter({ hasText: "Vehicle route and telemetry" });
  await tracking.scrollIntoViewIfNeeded();
  await expect(tracking).toHaveAttribute("data-playing", "true");
  // Sample each animation frame in the browser because the marker is removed when replay ends.
  const movement = await tracking.evaluate((figure) => new Promise<number>((resolve) => {
    let first: number | undefined;
    let distance = 0;
    const end = performance.now() + 5500;
    function sample() {
      const x = figure.querySelector<SVGGElement>(".track-marker")?.getCTM()?.e;
      if (x !== undefined) {
        first ??= x;
        distance = Math.max(distance, x - first);
      }
      if (distance > 15 || performance.now() >= end) resolve(distance);
      else requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  }));
  expect(movement).toBeGreaterThan(15);
});

test("search, Ask Mahin and terminal can switch without closing the active panel", async ({ page }) => {
  await page.goto("/");
  await page.locator('html[data-overlays="ready"]').waitFor();
  await page.getByRole("button", { name: /^Search/ }).click();
  const search = page.getByRole("dialog", { name: "Command palette" });
  await search.getByRole("option", { name: "Ask Mahin AI a question" }).click();
  const ask = page.getByRole("dialog", { name: "Ask Mahin AI" });
  await expect(ask.getByRole("textbox", { name: "Your question" })).toBeFocused();
  await page.keyboard.press("Control+k");
  await expect(search.getByRole("combobox")).toBeFocused();
  await search.getByRole("option", { name: "Open developer terminal" }).click();
  const terminal = page.getByRole("dialog", { name: "Developer terminal" });
  await expect(terminal).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(terminal).toBeHidden();
});

test("Ask Mahin is reachable from the phone header and its full-page fallback", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.locator('html[data-overlays="ready"]').waitFor();
  await page.locator("header").getByRole("link", { name: "Ask Mahin AI", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Ask Mahin AI" });
  await expect(dialog.getByRole("textbox", { name: "Your question" })).toBeFocused();
  await dialog.getByRole("link", { name: "Full page", exact: true }).click();
  await expect(page).toHaveURL(/\/ask$/);
  const assistant = page.getByRole("region", { name: "Portfolio assistant" });
  await assistant.getByRole("textbox", { name: "Your question" }).fill("Fuel sensor calibration");
  await assistant.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(assistant.getByRole("link", { name: "Fuel Sensor Calibration", exact: true })).toBeVisible();
});

test("homepage trace runs and reflects runtime decisions with reduced motion", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Explore sample demos" }).click();
  await expect(page).toHaveURL(/#demo$/);
  const permissions = page.getByText("See how an assistant checks permissions", { exact: true });
  await permissions.click();
  const trace = page.getByRole("region", { name: "Agent request trace" });
  const canvas = trace.locator("canvas");
  const sample = () => canvas.evaluate((element: HTMLCanvasElement) =>
    element.getContext("2d")?.getImageData(0, 0, element.width, element.height).data.reduce((sum, n) => sum + n, 0) ?? 0,
  );
  await expect.poll(sample).toBeGreaterThan(0);
  const first = await sample();
  await expect.poll(sample).not.toBe(first);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  if (!(await trace.isVisible())) await permissions.click();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");
  await expect.poll(sample).toBeGreaterThan(0);
  await expect.poll(async () => {
    const still = await sample();
    await page.waitForTimeout(120);
    return (await sample()) === still;
  }).toBe(true);
  const still = await sample();
  await trace.getByRole("button", { name: "Block refund" }).click();
  await trace.getByRole("button", { name: "Run trace" }).click();
  await expect(trace.getByRole("status")).toContainText("Unauthorized");
  await expect(trace.getByRole("list", { name: "Pipeline checkpoints" })).toContainText("Skipped");
  await expect.poll(sample).not.toBe(still);
  await trace.getByRole("button", { name: "Read invoices" }).click();
  await trace.getByRole("button", { name: "Run trace" }).click();
  await expect(trace.getByRole("status")).toContainText(/overdue/i);
});

test("legacy portrait files are unavailable and social previews are generated", async ({ request }) => {
  for (const path of [
    "/images/mahin-night.webp",
    "/images/mahin-surface.webp",
    "/images/portrait-square.jpg",
    "/_next/image?url=%2Fimages%2Fmahin-night.webp&w=640&q=75",
    "/_next/image?url=%2Fimages%2Fmahin-night.webp&w=828&q=75",
    "/opengraph-image.jpg",
    "/twitter-image.jpg",
  ]) {
    expect((await request.get(path, { headers: { accept: "image/avif,image/webp,*/*" } })).status()).toBe(404);
  }
  for (const path of ["/opengraph-image", "/twitter-image"]) {
    const preview = await request.get(path);
    expect(preview.ok()).toBe(true);
    expect(preview.headers()["content-type"]).toContain("image/png");
  }
});

test("command palette opens with Ctrl+K and navigates", async ({ page }) => {
  await page.goto("/");
  await page.locator('html[data-overlays="ready"]').waitFor({ state: "attached" });
  await page.keyboard.press("Control+K");
  const input = page.getByRole("combobox", { name: "Search the site" });
  await expect(input).toBeVisible({ timeout: 15_000 });
  await expect(input).toBeFocused();
  await page.keyboard.type("kmeans");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/lab\/kmeans/, { timeout: 20_000 });
});

test("the skill index understands expanded technical terms and project filters", async ({ page }) => {
  await page.goto("/skills");
  const search = page.getByRole("searchbox", { name: "Search skills or projects" });
  await search.fill("retrieval augmented generation");
  await expect(page.getByText(`1 of ${skills.length} skills`)).toBeVisible();
  const row = page.getByRole("listitem").filter({ hasText: "RAG" }).filter({ has: page.getByRole("link", { name: "Curriculum Document Intelligence" }) });
  await expect(row.getByRole("link", { name: "Fleet Diagnostics with Retrieval" })).toBeVisible();
  await search.fill("tool calling");
  await page.getByRole("combobox", { name: "Project", exact: true }).selectOption("learning-document-pipeline");
  await expect(page.getByText("No matching skills.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.getByText(`${skills.length} of ${skills.length} skills`)).toBeVisible();
});

test("case-study steps expose stage-specific technical details", async ({ page }) => {
  await page.goto("/projects/home-service-agents");
  await page.getByRole("link", { name: "Engineering walkthrough" }).click();
  const walkthrough = page.getByRole("region", { name: "Engineering walkthrough" });
  await walkthrough.getByRole("button", { name: "Validate and commit" }).click();
  await expect(walkthrough.getByText(/before executing the business action idempotently/i)).toBeVisible();
  await expect(walkthrough.getByRole("button", { name: "Validate and commit" })).toHaveAttribute("aria-pressed", "true");
});

test("terminal runs content commands and refuses system commands", async ({ page }) => {
  await page.goto("/about");
  await page.locator('html[data-overlays="ready"]').waitFor({ state: "attached" });
  await page.keyboard.press("`");
  const cmd = page.getByRole("textbox", { name: "Terminal command" });
  // Opening by keyboard must put focus in the prompt, so typing works immediately.
  await expect(cmd).toBeFocused({ timeout: 15_000 });
  await page.keyboard.type("experience");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("log")).toContainText("Impero");
  await cmd.fill("sudo rm -rf /");
  await cmd.press("Enter");
  await expect(page.getByRole("log")).toContainText("Permission denied");
});

test("Stop restores the draft without submitting another assistant request", async ({ page }) => {
  let requests = 0;
  await page.route("**/api/ask", () => {
    // Hold the response so cancellation can be tested without a provider.
    requests++;
  });
  await page.goto("/ask");
  await page.locator('html[data-overlays="ready"]').waitFor();
  const input = page.getByRole("textbox", { name: "Your question" });
  await input.fill("Explain wall detection");
  await input.press("Enter");
  await expect.poll(() => requests).toBe(1);
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(input).toHaveValue("Explain wall detection");
  await expect(input).toBeFocused();
  await expect(page.getByRole("button", { name: "Ask", exact: true })).toBeEnabled();
  expect(requests).toBe(1);
});

test("Ask Mahin answers with evidence and declines private questions", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("link", { name: "Ask Mahin AI" }).click();
  const box = page.getByLabel("Your question");
  await expect(box).toBeFocused({ timeout: 15_000 });
  await box.fill("Has he trained computer vision models?");
  await box.press("Enter");
  await expect(page.getByRole("dialog")).toContainText(/YOLOv8|wall/);
  await expect(page.getByRole("dialog").getByRole("link").first()).toBeVisible();
  await box.fill("what is his phone number");
  await box.press("Enter");
  await expect(page.getByRole("dialog")).toContainText("isn't something this site publishes");
});

test("theme and motion preferences persist", async ({ page }) => {
  await page.goto("/contact");
  await page.getByRole("button", { name: "Dark", exact: true }).click();
  await page.getByRole("button", { name: "Reduced", exact: true }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");
});

test("project filters narrow the list", async ({ page }) => {
  await page.goto("/projects");
  await expect(page.getByText(`Showing ${allProjects.length} of ${allProjects.length} projects.`)).toBeVisible();
  await page.getByRole("button", { name: "Machine learning & computer vision" }).click();
  const matches = allProjects.filter((project) => project.pillars.includes("ml-cv")).length;
  await expect(page.getByText(`Showing ${matches} of ${allProjects.length} projects.`)).toBeVisible();
});

test("architecture diagram nodes explain themselves", async ({ page }) => {
  await page.goto("/architecture");
  await page.getByRole("button", { name: /Action registry/ }).click();
  await expect(page.getByText("No arbitrary SQL", { exact: false }).first()).toBeVisible();
});

test("only the current, redacted résumé is public", async ({ page, request }) => {
  await page.goto("/resume");
  await expect(page.getByRole("img", { name: "Page 1 of the résumé." })).toBeVisible();
  await expect(page.getByRole("img", { name: "Page 2 of the résumé." })).toBeVisible();
  const res = await request.get("/resume/Mohamad-Mahin-Shaikh-Resume.pdf");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("pdf");
  for (const p of ["/MOHAMADMAHIN%20(2).pdf", "/resume/MOHAMADMAHIN%20(2).pdf", "/DOC-20261207-WA0003_261209_113452.pdf"]) {
    expect((await request.get(p)).status()).toBe(404);
  }
});

test("SEO essentials are present", async ({ page, request }) => {
  await page.goto("/projects/home-service-agents");
  await expect(page).toHaveTitle(/Messaging Agents for Home Services/);
  await page.getByRole("navigation", { name: "In this case study" }).getByRole("link", { name: "Trade-offs" }).click();
  await expect(page).toHaveURL(/#decisions$/);
  expect(await page.locator('link[rel="canonical"]').getAttribute("href")).toContain("/projects/home-service-agents");
  const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(ld.join(" ")).toContain('"BreadcrumbList"');
  expect(ld.join(" ")).toContain('"Person"');
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/projects/floorplan-cv");
  expect(sitemap).not.toContain("reading-a-detector-honestly"); // drafts are not in the sitemap
});
