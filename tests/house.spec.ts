import { test, expect, type Page } from '@playwright/test';

/** Skip the intro for tests that are about the page, not the reveal. */
const skipIntro = (page: Page) => page.addInitScript(() => sessionStorage.setItem('agentsh-intro-seen', '1'));
async function openFile(page: Page, q: string) {
  await page.keyboard.press('Control+k'); await page.keyboard.type(q); await page.keyboard.press('Enter');
  await expect(page.locator('.sg-dos')).toBeVisible();
}

test.describe('AGENTSH intro', () => {
  test('plays once per session, then hands off to the header brand', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.ash')).toBeVisible();
    await expect(page.locator('.ash')).toHaveCount(0, { timeout: 9000 });
    await expect(page.locator('[data-brand-word]')).toBeVisible();
    await page.reload();
    await expect(page.locator('.ash')).toHaveCount(0);
  });
  test('Esc skips it and the footer replays it', async ({ page }) => {
    await page.goto('/'); await expect(page.locator('.ash-word')).toBeVisible(); await page.keyboard.press('Escape');
    await expect(page.locator('.ash')).toHaveCount(0, { timeout: 3000 });
    await page.getByRole('button', { name: 'Replay intro' }).click();
    await expect(page.locator('.ash')).toBeVisible();
    await page.getByRole('button', { name: 'Skip intro' }).click();
    await expect(page.locator('.ash')).toHaveCount(0, { timeout: 3000 });
  });
  test('is hidden without JavaScript', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false }); const page = await ctx.newPage();
    await page.goto('/'); await expect(page.locator('.ash')).toBeHidden(); await ctx.close();
  });
});

test.describe('Portfolio', () => {
  // Wait for hydration (.is-live is client-only): keyboard shortcuts cannot work before the page's JavaScript runs.
  test.beforeEach(async ({ page }) => { await skipIntro(page); await page.goto('/'); await expect(page.locator('.sg.is-live')).toBeAttached(); });
  test('shows 7 projects, 4 skill groups and the GitHub section', async ({ page }) => {
    await expect(page.locator('.card')).toHaveCount(7);
    await expect(page.locator('.sg-skills h3')).toHaveCount(4);
    await expect(page.locator('.gh-card')).toHaveCount(7);
  });
  test('the palette opens the right file every time', async ({ page }) => {
    for (const [q, title] of [['huffman', 'Huffman'], ['airline', 'Airline'], ['pixelpeek', 'PixelPeek'], ['career', 'Career']]) {
      await openFile(page, q); await expect(page.locator('.sg-dos h2')).toContainText(title);
      await page.keyboard.press('Escape'); await expect(page.locator('.sg-dos')).toHaveCount(0);
    }
  });
  test('Huffman lab decodes losslessly', async ({ page }) => { await openFile(page, 'huffman'); await expect(page.locator('.sg-dos .lab-stats')).toContainText('PASS'); });
  test('SQL lab returns rows', async ({ page }) => { await openFile(page, 'airline'); await expect(page.locator('.sg-dos .lab-result tbody tr').first()).toBeVisible({ timeout: 30000 }); });
  test('persona changes the main call to action', async ({ page }) => {
    await page.getByRole('button', { name: 'Recruiter' }).click(); await expect(page.getByRole('button', { name: 'Contact me' })).toBeVisible();
  });
  test('the casino launches from the flagship file', async ({ page }) => {
    await openFile(page, 'inside the house'); await page.getByRole('button', { name: 'Launch THE HOUSE' }).click();
    await expect(page.getByRole('button', { name: 'Enter silently' })).toBeVisible({ timeout: 60000 });
  });
  test('no horizontal overflow on phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 }); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBeTruthy();
  });
});

for (const id of ['the-house', 'career-path-prediction', 'pixelpeek', 'huffman-compression', 'airline-management', 'vibe-commerce', 'pdf-ai-scoper'])
  test(`case study ${id} renders`, async ({ request }) => { expect((await request.get(`/projects/${id}`)).status()).toBe(200); });
