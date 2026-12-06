import { test, expect } from '@playwright/test';

test.describe('THE HOUSE', () => {
  test('start screen offers Portfolio and Play', async ({ page }) => { await page.goto('/'); await expect(page.locator('.ch-tile')).toHaveCount(2); });
  test('portfolio: engineer persona opens the flagship file, Esc closes it', async ({ page }) => {
    await page.goto('/'); await page.locator('.ch-tile').first().click(); await page.getByRole('button', { name: 'Engineer' }).click();
    await expect(page.locator('.sg-dos')).toContainText('WHAT I BUILT', { timeout: 15000 }); await page.keyboard.press('Escape'); await expect(page.locator('.sg-dos')).toHaveCount(0);
  });
  test('portfolio: command palette opens a file', async ({ page }) => {
    await page.goto('/?view=portfolio'); await page.getByRole('button', { name: 'Just browsing' }).click(); await page.keyboard.press('Control+k');
    await page.keyboard.type('house'); await page.keyboard.press('Enter'); await expect(page.locator('.sg-dos')).toBeVisible();
  });
  test('portfolio: no horizontal overflow on desktop and phone', async ({ page }) => {
    await page.goto('/?view=portfolio'); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
    await page.setViewportSize({ width: 390, height: 844 }); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBeTruthy();
  });
  for (const id of ['the-house', 'career-path-prediction', 'pixelpeek', 'huffman-compression', 'airline-management']) test(`case study ${id}`, async ({ page }) => { await page.goto(`/projects/${id}`); await expect(page.locator('h2')).toBeVisible(); });
  test('site basics exist', async ({ request }) => { for (const u of ['/robots.txt', '/sitemap.xml', '/manifest.webmanifest', '/icon.svg', '/opengraph-image']) expect((await request.get(u)).status()).toBe(200); expect((await request.get('/nope')).status()).toBe(404); });
  test('play: gate then balance, sound off by default', async ({ page }) => {
    await page.goto('/?view=play'); await page.getByRole('button', { name: 'Enter silently' }).click({ timeout: 20000 });
    await expect(page.getByRole('button', { name: 'Turn sound on' })).toBeVisible({ timeout: 30000 }); await expect(page.locator('.chips')).toBeVisible();
  });
});
