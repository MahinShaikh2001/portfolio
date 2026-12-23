import { expect, test } from "@playwright/test";
import { allProjects, projectDemoHref } from "../../src/content/projects";
import { profile } from "../../src/content/profile";

for (const project of allProjects) {
  test(`project demo links: ${project.slug}`, async ({ page }) => {
    const path = `/projects/${project.slug}`;
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: project.name })).toBeVisible();
    await expect(page.getByRole("heading", { name: "What it does", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "How it works", exact: true })).toBeVisible();
    if (project.kind === "contribution") {
      await expect(page.getByRole("region", { name: "How it works" }).locator("ol li")).toHaveCount(3);
    }
    const links = project.kind === "flagship"
      ? page.getByRole("region", { name: "Try the ideas" })
      : page.getByRole("region", { name: "Browser demos" });

    expect(project.labLinks.length).toBeGreaterThan(0);
    for (const demo of project.labLinks) {
      const link = links.getByRole("link", { name: demo.label, exact: true });
      await expect(link).toHaveAttribute("href", projectDemoHref(demo));
      await link.click();
      await expect(page).toHaveURL((url) => url.pathname + url.hash === projectDemoHref(demo));
      await expect(page.getByRole("region", { name: "Experiment" })).toBeVisible();
      if (demo.section) {
        await expect(page.locator(`#${demo.section}`)).toBeVisible();
        await expect(page.locator(`#${demo.section}`).getByRole("heading", { level: 3, name: project.name, exact: true })).toBeInViewport();
      }
      await page.goto(path);
    }

    if (project.kind === "flagship") {
      const firstDemo = project.labLinks[0];
      await page.getByRole("link", { name: "Run the browser demo" }).click();
      await expect(page).toHaveURL(new RegExp(`/lab/${firstDemo.slug}$`));
      await expect(page.getByRole("region", { name: "Experiment" })).toBeVisible();
    }
  });
}

test("the two anonymized examples show generated artwork and lead to their runnable workflows", async ({ page }) => {
  for (const [slug, heading, lab] of [
    ["home-service-agents", "From job post to invoice", "repair-workflow"],
    ["learning-document-pipeline", "From a lesson file to a coverage review", "document-intelligence"],
  ]) {
    await page.goto(`/projects/${slug}`);
    await page.getByRole("link", { name: "Worked example" }).click();
    await expect(page).toHaveURL(/#example$/);
    const region = page.getByRole("region", { name: heading });
    const image = region.getByRole("img");
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
    await expect(region.getByText("AI-generated illustration")).toBeVisible();
    await region.getByRole("link", { name: "Try this workflow" }).click();
    await expect(page).toHaveURL(new RegExp(`/lab/${lab}$`));
  }
});

test("project search finds a utility and links to its demonstrated skills", async ({ page }) => {
  await page.goto("/projects");
  await page.getByRole("searchbox", { name: "Search projects" }).fill("Telematics Device Inventory Export");
  await expect(page.getByText(/Showing 1 of/)).toBeVisible();
  await page.getByRole("link", { name: "Telematics Device Inventory Export", exact: true }).click();
  const skill = page.getByRole("list", { name: "Skills demonstrated" }).getByRole("link", { name: "Apache Cassandra" });
  await expect(skill).toHaveAttribute("href", "/skills?q=Apache%20Cassandra");
});

test("floor-plan case study makes sample wall detection discoverable and interactive", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/projects/floorplan-cv");
  await page.getByRole("link", { name: "Try sample wall detection" }).click();
  await expect(page).toHaveURL(/#wall-scan$/);
  const scan = page.getByRole("region", { name: "Sample floor-plan wall detection" });
  await expect(scan.getByRole("img", { name: /Synthetic floor plan with [1-9]/ })).toBeVisible();
  await scan.getByRole("slider", { name: "Ink threshold" }).press("Home");
  await expect(scan.getByRole("img", { name: /with 0 detected wall segments/ })).toBeVisible();
});

test("the contact button invokes the mail composer and provides a Gmail link", async ({ page }) => {
  await page.goto("/contact");
  const email = page.getByRole("link", { name: "Email Mahin", exact: true });
  await expect(email).toHaveAttribute("href", `mailto:${profile.email}`);
  await page.evaluate(() => {
    document.addEventListener("click", (event) => {
      const target = event.target;
      if (target instanceof HTMLAnchorElement && target.protocol === "mailto:") {
        document.body.dataset.mailLinkActivated = target.href;
      }
    }, { once: true });
  });
  await email.click();
  await expect(page.locator("body")).toHaveAttribute("data-mail-link-activated", `mailto:${profile.email}`);
  const gmail = page.getByRole("link", { name: "Open Gmail" });
  await expect(gmail).toHaveAttribute("href", `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(profile.email)}`);
});

test("the lab gallery opens a featured experiment at its controls", async ({ page }) => {
  await page.goto("/lab");
  await page.getByRole("link", { name: "Post and dispatch a repair" }).click();
  await expect(page).toHaveURL(/\/lab\/repair-workflow#experiment$/);
  await expect(page.getByLabel("Sample request")).toBeInViewport();
});

test("project previews keep controls on a phone with reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/projects/home-service-agents");
  await page.getByRole("link", { name: "Interactive preview" }).click();
  const preview = page.getByRole("region", { name: "Interactive preview" });
  await preview.getByRole("button", { name: "Step through: Repair request replay" }).click();
  await expect(preview.getByText("Step 1 of 6")).toBeVisible();
  await expect(preview.getByText("Never reached the database")).toBeHidden();
  await preview.getByRole("button", { name: "Next step: Repair request replay" }).click();
  await expect(preview.getByText("Step 2 of 6")).toBeVisible();
  await preview.getByRole("button", { name: "Next step: Repair request replay" }).click();
  await expect(preview.getByText(/logged a plumbing job/)).toBeVisible();

  await page.goto("/projects/learning-document-pipeline#preview");
  const label = "Highlight result: Document ingestion and provider failover";
  await preview.getByRole("button", { name: label }).click();
  await expect(preview.locator("figure")).toHaveAttribute("data-highlighted", "true");
  await preview.getByRole("button", { name: /Clear highlight/ }).click();
  await expect(preview.locator("figure")).toHaveAttribute("data-highlighted", "false");
});
