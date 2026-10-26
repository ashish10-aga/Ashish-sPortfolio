import { expect, test } from "@playwright/test";

test("homepage presents the cinematic entry and usable project index", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "CODE / COSMOS" })).toBeVisible();
  await expect(page.getByRole("link", { name: "EXPLORE PROJECTS" })).toBeVisible();
  await expect(page.locator(".project-card")).toHaveCount(4);
  await expect(page.locator("canvas")).toBeAttached();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
});

test("project selection and return preserve the HTML-first interaction path", async ({ page }) => {
  await page.goto("/#work");
  await page.getByRole("button", { name: /PixelPeek/i }).click();
  await expect(page.getByText(/FOCUSED OBJECT.*02/i)).toBeVisible();
  await expect(page.getByRole("heading", { name: "PixelPeek" })).toBeVisible();
  await page.getByRole("button", { name: "RETURN TO OVERVIEW" }).click();
  await expect(page.getByText(/ORBITAL OBJECT.*02/i)).toBeVisible();
});

test("project case studies load with heading and index return", async ({ page }) => {
  const routes = [["career-path-prediction", "Career Path Prediction"], ["pixelpeek", "PixelPeek"], ["huffman-compression", "Huffman Compression Tool"], ["airline-management", "Airline Management System"]] as const;
  for (const [slug, title] of routes) {
    await page.goto(`/projects/${slug}`);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await expect(page.getByRole("link", { name: /PROJECT INDEX/i })).toHaveAttribute("href", "/#work");
  }
});

test("navigation reaches contact and exposes valid mail action", async ({ page }) => {
  await page.goto("/");
  if ((page.viewportSize()?.width ?? 0) < 700) {
    await page.getByRole("button", { name: "Toggle navigation" }).click();
    await expect(page.getByRole("link", { name: "CONTACT" })).toBeVisible();
  }
  await page.getByRole("link", { name: "CONTACT" }).click();
  await expect(page.getByRole("heading", { name: /LET.S BUILD SOMETHING/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /ASHISH10AGA@GMAIL.COM/i })).toHaveAttribute("href", "mailto:ashish10aga@gmail.com");
});

test("mobile menu opens, navigates, closes, and avoids overflow", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "This assertion targets the touch composition.");
  await page.goto("/");
  await page.getByRole("button", { name: "Toggle navigation" }).click();
  await expect(page.getByRole("link", { name: "WORK" })).toBeVisible();
  await page.getByRole("link", { name: "WORK" }).click();
  await expect(page.getByRole("heading", { name: "PROJECT INDEX" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Toggle navigation" })).toHaveAttribute("aria-expanded", "false");
  expect(await page.evaluate(() => ({ overflow: document.documentElement.scrollWidth <= window.innerWidth, cursor: document.body.classList.contains("has-custom-cursor") }))).toEqual({ overflow: true, cursor: false });
});

test("reduced motion retains content without optional canvas", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "CODE / COSMOS" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Career Path Prediction/i })).toBeVisible();
  await expect(page.locator(".canvas-wrap")).toBeHidden();
});

test("major scroll progression remains valid with no console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  await page.goto("/");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * .55));
  await expect(page.getByRole("heading", { name: /MAKE THE INVISIBLE LEGIBLE/i })).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.getByRole("heading", { name: "CODE / COSMOS" })).toBeVisible();
  expect(errors).toEqual([]);
});
