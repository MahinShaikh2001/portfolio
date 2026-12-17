import { test, expect } from "@playwright/test";
import { experiments } from "../../src/content/lab";

// Every experiment loads, renders interactive controls, survives a first interaction, and logs no errors.
for (const e of experiments) {
  test(`lab: ${e.slug}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.goto(`/lab/${e.slug}`);
    const region = page.getByRole("region", { name: "Experiment" });
    await expect(region.getByText("Loading experiment…")).toHaveCount(0, { timeout: 30_000 });
    const controls = region.locator("button, input, select, [role=slider], [tabindex='0']");
    expect(await controls.count()).toBeGreaterThan(0);
    const slider = region.getByRole("slider").first();
    if (await slider.count()) {
      await slider.focus();
      await page.keyboard.press("ArrowRight");
    }
    const buttons = region.getByRole("button");
    // Click the first enabled button that is not a microphone request.
    const n = await buttons.count();
    for (let i = 0; i < n; i++) {
      const b = buttons.nth(i);
      const label = (await b.textContent()) ?? "";
      if (/microphone|mic|listen|record/i.test(label)) continue;
      if (await b.isEnabled()) {
        await b.click();
        break;
      }
    }
    await page.waitForTimeout(1200);
    expect(errors).toEqual([]);
  });
}

test("HOG rotation and keyboard controls update the computed features", async ({ page }) => {
  await page.goto("/lab/hog-features");
  const angle = page.getByRole("slider", { name: "Gradient angle" });
  await angle.press("Home");
  await page.getByRole("button", { name: "Play rotation" }).click();
  await expect(angle).not.toHaveValue("0");
  await page.getByRole("button", { name: "Pause rotation" }).click();
  await page.getByRole("slider", { name: "Image contrast" }).press("Home");
  await expect(page.getByText("Flat image")).toBeVisible();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(page.getByRole("button", { name: "Play rotation" })).toBeDisabled();
  await angle.press("End");
  await expect(angle).toHaveValue("179");
});

test("the repair workflow lets a repair complete once and blocks premature or repeated invoicing", async ({ page }) => {
  await page.goto("/lab/repair-workflow");
  await page.getByRole("button", { name: "Test an early invoice" }).click();
  await expect(page.getByText("Blocked.", { exact: false })).toBeVisible();
  await page.getByLabel("Sample request").selectOption("heating");
  await page.getByLabel("Job description").fill("");
  await expect(page.getByRole("button", { name: "Post job" })).toBeDisabled();
  await page.getByLabel("Job description").fill("The sample radiator remains cold.");
  for (const name of ["Post job", "Match providers", "Submit sample quotes"]) {
    await page.getByRole("button", { name }).click();
  }
  await expect(page.getByText("Verification pending")).toBeVisible();
  await page.getByRole("radio", { name: /Provider B/ }).check();
  await page.getByRole("button", { name: "Select this quote" }).click();
  await expect(page.getByText("Job status: Quote selected")).toBeVisible();
  for (const name of ["Propose the visit", "Confirm the booking", "Confirm work complete", "Issue the invoice"]) {
    await page.getByRole("button", { name }).click();
  }
  await expect(page.getByText("Job status: Invoiced")).toBeVisible();
  await expect(page.getByText("Invoice I-104 · €130")).toBeVisible();
  await page.getByRole("button", { name: "Repeat invoice request" }).click();
  await expect(page.getByText(/Duplicate ignored/)).toBeVisible();
  await page.getByRole("button", { name: "Reset repair job" }).click();
  await expect(page.getByText("Job status: Draft")).toBeVisible();
});

test("the repair walkthrough plays, pauses, resumes and reaches its final state", async ({ page }) => {
  await page.goto("/lab/repair-workflow#experiment");
  await page.getByRole("button", { name: "Play walkthrough" }).click();
  await page.getByText("Job status: Posted", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Pause walkthrough" }).click();
  const status = page.locator(".repair-demo [role=status]");
  const pausedStatus = await status.innerText();
  await page.waitForTimeout(1300);
  await expect(status).toHaveText(pausedStatus);
  await page.getByRole("button", { name: "Resume walkthrough" }).click();
  await expect(page.getByText("Invoice I-104 · €85")).toBeVisible({ timeout: 16_000 });
  await expect(page.getByRole("button", { name: "Start walkthrough again" })).toBeVisible();
});

test("document intelligence extracts curriculum cues, indexes the lesson and opens a local text file", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/lab/document-intelligence");
  const experiment = page.getByRole("region", { name: "Experiment" });
  await experiment.getByRole("button", { name: /maths-fractions-lesson/ }).click();
  await expect(experiment.getByText(/Covered · fractions, numerator, denominator/)).toBeVisible();
  await expect(experiment.getByText(/maths-fractions-lesson.txt processed and indexed/)).toBeVisible();
  const search = experiment.getByRole("textbox", { name: /Search indexed documents/ });
  await search.fill("denominator");
  await expect(experiment.getByRole("region", { name: "Search indexed documents" }).getByRole("button", { name: "maths-fractions-lesson.txt" })).toBeVisible();
  await experiment.getByLabel("Open a .txt or .md file").setInputFiles({
    name: "sample-geometry.txt", mimeType: "text/plain", buffer: Buffer.from("A triangle is a polygon. Measure an angle."),
  });
  await expect(experiment.getByText(/Covered · angle, triangle, polygon/)).toBeVisible();
  await experiment.getByRole("button", { name: "Index all files" }).click();
  await expect(experiment.getByText(/Indexed all 9 files/)).toBeVisible();
});

test("the generated vectors and keyboard threshold change the match decision", async ({ page }) => {
  await page.goto("/lab/feature-matching");
  await expect(page.getByRole("status").filter({ hasText: "Cosine similarity" })).toContainText("Match");
  await page.getByText("Different vector", { exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Cosine similarity" })).toContainText("Below threshold");
  await page.getByRole("slider", { name: "Match threshold" }).press("Home");
  await expect(page.getByRole("status").filter({ hasText: "Cosine similarity" })).toContainText("Match");
});

test("the existing archive examples recalculate when their controls change", async ({ page }) => {
  await page.goto("/lab/engineering-workbench");
  const stops = page.getByRole("region", { name: "Vehicle Stop Detection" });
  await stops.getByRole("slider", { name: "Neighbourhood radius" }).press("Home");
  await expect(stops.getByText(/0 candidate stops/)).toBeVisible();

  const protocols = page.getByRole("region", { name: "Device Protocol Document Matching" });
  await protocols.getByRole("textbox").fill("temperature calibration");
  await expect(protocols.getByText("Temperature sensor reference")).toBeVisible();

  const billing = page.getByRole("region", { name: "Fleet Billing Reconciliation" });
  await billing.getByRole("combobox").selectOption("May");
  await expect(billing.getByText("43 vehicles")).toBeVisible();

  const migration = page.getByRole("region", { name: "Repository Migration Automation" });
  await migration.getByRole("button", { name: "Complete inventory" }).click();
  await expect(migration.getByText("Needs review")).toHaveCount(0);

  const worklogs = page.getByRole("region", { name: "Issue and Worklog Reporting" });
  await worklogs.getByRole("combobox").selectOption("Data");
  await expect(worklogs.getByText("9 hours")).toBeVisible();

  const activity = page.getByRole("region", { name: "Developer Activity Exports" });
  await activity.getByRole("combobox").selectOption("Week 2");
  await expect(activity.getByText("265 minutes")).toBeVisible();

  const structure = page.getByRole("region", { name: "Repository Structure Inventory" });
  await structure.getByRole("slider").press("End");
  await expect(structure.getByText("src/api/handlers.py")).toBeVisible();
});

test("archive workflow demos build an index, deduplicate devices and render a report", async ({ page }) => {
  await page.goto("/lab/engineering-workbench");
  const indexing = page.getByRole("region", { name: "Documentation Ingestion and Indexing" });
  await indexing.getByRole("button", { name: "Build sample index" }).click();
  await expect(indexing.getByRole("status")).toHaveText("3 pages indexed");
  await indexing.getByLabel("Documentation query").fill("missed acknowledgement");
  await expect(indexing.getByRole("list", { name: "Ranked support pages" }).getByText("Delivery retries")).toBeVisible();

  const devices = page.getByRole("region", { name: "Telematics Device Inventory Export" });
  await expect(devices.getByText("4 unique devices", { exact: false })).toBeVisible();
  await devices.getByRole("slider", { name: "Daily partitions" }).press("Home");
  await expect(devices.getByRole("list", { name: "Sample CSV rows" }).getByRole("listitem")).toHaveCount(2);

  const reporting = page.getByRole("region", { name: "Analytics Report Publishing" });
  await reporting.getByLabel("Report period").selectOption("1");
  await expect(reporting.getByRole("heading", { name: "May fleet report" })).toBeVisible();
  await reporting.getByRole("checkbox", { name: "Show summary" }).uncheck();
  await expect(reporting.getByText("Average downtime", { exact: false })).toBeHidden();
});

test("scan results feed the indoor signal coverage demo", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/lab/floorplan-vision");
  const preview = page.getByRole("region", { name: "Experiment" });
  await expect(preview.getByRole("img", { name: /Synthetic floor plan with [1-9]/ })).toBeVisible();
  await preview.getByRole("slider", { name: "Ink threshold" }).press("Home");
  await expect(preview.getByRole("img", { name: /floor plan with 0 detected/ })).toBeVisible();
  await preview.getByRole("link", { name: "Use detected walls for signal coverage" }).click();
  await expect(page).toHaveURL(/indoor-positioning\?ink=10&run=10#detected-walls$/);
  await expect(page.getByRole("radio", { name: "Detected walls", exact: true })).toBeChecked();
  await expect(page.getByText(/^0 wall segments in the coverage calculation/)).toBeVisible();
  const signal = page.getByRole("status").filter({ hasText: "Strongest signal" });
  const initial = await signal.textContent();
  await page.getByText("Entry", { exact: true }).click();
  await expect(signal).not.toHaveText(initial ?? "");
  await page.getByRole("button", { name: "Estimate probe position" }).click();
  await expect(page.getByText(/Position estimate:/)).toBeVisible();
});

test("fuel calibration and route planning recalculate their graphs", async ({ page }) => {
  await page.goto("/lab/fuel-calibration");
  const fuel = page.getByRole("status").filter({ hasText: "Calibrated volume" });
  await expect(fuel).toContainText("46.0 L");
  await page.getByRole("slider", { name: "Sensor reading" }).press("End");
  await expect(fuel).toContainText("120.0 L");

  await page.goto("/lab/shortest-route");
  const route = page.getByRole("status").filter({ hasText: "Travel time" });
  await expect(route).toContainText("9 km");
  await page.getByText("Fastest time", { exact: true }).click();
  await expect(route).toContainText("11 min");
  await page.getByRole("checkbox", { name: "Close Canal–Office road" }).check();
  await expect(route).toContainText("19 min");
});
