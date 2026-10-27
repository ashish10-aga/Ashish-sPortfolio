import { expect, test } from "@playwright/test";

test("the casino entrance and all four hands load", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /THE HOUSE/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /ENTER THE FLOOR/i })).toBeVisible();
  await expect(page.locator(".project-card")).toHaveCount(4);
});

test("a project hand opens and returns to the table", async ({ page }) => {
  await page.goto("/#games");
  await page.getByRole("button", { name: /PixelPeek/i }).click();
  await expect(page.getByText(/SELECTED HAND.*02/i)).toBeVisible();
  await page.getByRole("button", { name: "RETURN TO TABLE" }).click();
  await expect(page.getByText(/SELECTED HAND.*02/i)).toHaveCount(0);
});

test("all preserved case-study routes render", async ({ page }) => {
  for (const [slug, title] of [["career-path-prediction", "Career Path Prediction"], ["pixelpeek", "PixelPeek"], ["huffman-compression", "Huffman Compression Tool"], ["airline-management", "Airline Management System"]]) {
    await page.goto(`/projects/${slug}`);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await expect(page.getByRole("link", { name: /PROJECT INDEX/i })).toBeVisible();
  }
});

test("mobile menu closes when navigating and no overflow is created", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "Touch-only menu test");
  await page.goto("/");
  await page.getByRole("button", { name: "Toggle navigation" }).click();
  await page.getByRole("link", { name: "CONTACT" }).click();
  await expect(page.getByRole("heading", { name: /YOUR NEXT MOVE/i })).toBeVisible();
  await expect(page.getByRole("button", { name: "Toggle navigation" })).toHaveAttribute("aria-expanded", "false");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
});

test("reduced motion keeps the portfolio usable", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /THE HOUSE/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /Career Path Prediction/i })).toBeVisible();
});
