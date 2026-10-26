import { expect, test } from "@playwright/test";

test("homepage renders, focuses a project, and links to its case study", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /I BUILD WORLDS WITH CODE/i })).toBeVisible();
  await page.getByRole("button", { name: /PixelPeek/i }).click();
  await expect(page.getByText(/FOCUSED OBJECT.*02/i)).toBeVisible();
  await page.getByRole("link", { name: "CASE STUDY" }).click();
  await expect(page).toHaveURL(/\/projects\/pixelpeek$/);
  await expect(page.getByRole("heading", { name: "PixelPeek" })).toBeVisible();
});

test("navigation and contact routes remain available", async ({ page }) => {
  await page.goto("/");
  if ((page.viewportSize()?.width ?? 0) < 700) await page.getByRole("button", { name: "Toggle navigation" }).click();
  await page.getByRole("link", { name: "CONTACT" }).click();
  await expect(page.getByRole("heading", { name: /LET.S BUILD SOMETHING/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /ASHISH10AGA@GMAIL.COM/i })).toHaveAttribute("href", /mailto:/);
});

test("mobile navigation opens and the page does not overflow horizontally", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "This assertion targets the mobile menu.");
  await page.goto("/");
  await page.getByRole("button", { name: "Toggle navigation" }).click();
  await expect(page.getByRole("link", { name: "WORK" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
});

test("reduced motion keeps the HTML portfolio available", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /I BUILD WORLDS WITH CODE/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /Career Path Prediction/i })).toBeVisible();
});
