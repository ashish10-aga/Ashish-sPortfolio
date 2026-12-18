import { test, expect, type Page } from '@playwright/test';

/** Skip the intro for tests that are about the page, not the reveal. */
const skipIntro = (page: Page) => page.addInitScript(() => sessionStorage.setItem('agentsh-intro-seen', '1'));
async function openFile(page: Page, q: string) {
  await page.keyboard.press('Control+k'); await page.keyboard.type(q); await page.keyboard.press('Enter');
  await expect(page.locator('.sg-dos')).toBeVisible();
}

test.describe('AGENTSH intro', () => {
  test('plays on every fresh load, hands off to the header, and not again after the casino', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.ash')).toBeVisible();
    await expect(page.locator('.ash')).toHaveCount(0, { timeout: 9000 });
    await expect(page.locator('[data-brand-word]')).toBeVisible();
    await page.locator('.hero .btn', { hasText: 'Enter THE HOUSE' }).click(); await page.getByRole('button', { name: 'Back to the portfolio' }).click();
    await expect(page.locator('.wow')).toBeVisible(); await expect(page.locator('.ash')).toHaveCount(0);
    await page.reload();
    await expect(page.locator('.ash')).toBeVisible();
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
  test.beforeEach(async ({ page }) => { await skipIntro(page); await page.goto('/'); await expect(page.locator('.wow.is-live')).toBeAttached(); });
  test('shows 8 projects in the index, 8 builds and the internship on the river, and 4 skill books', async ({ page }) => {
    await expect(page.locator('.ix-row')).toHaveCount(8);
    await expect(page.locator('.raft:not(.work)')).toHaveCount(8);
    await expect(page.locator('.raft.work')).toHaveCount(3); // education, leadership, internship
    await expect(page.locator('.book-cap')).toHaveCount(4);
  });
  test('a polaroid can be thrown around, and a tap opens its project', async ({ page }) => {
    const pol = page.getByRole('button', { name: 'Open Career Prediction project' });
    await expect(pol).toBeVisible(); await page.waitForTimeout(1800);
    const a = (await pol.boundingBox())!;
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down();
    await page.mouse.move(a.x - 120, a.y + 140, { steps: 12 }); await page.mouse.up(); await page.waitForTimeout(600);
    const b = (await pol.boundingBox())!; expect(Math.abs(b.x - a.x) + Math.abs(b.y - a.y)).toBeGreaterThan(40);
    await expect(page.locator('.sg-dos')).toHaveCount(0);
    await pol.click(); await expect(page.locator('.sg-dos h2')).toContainText('Career');
  });
  test('the scratch card reveals the email without scratching', async ({ page }) => {
    await page.getByRole('button', { name: 'Reveal without scratching' }).click();
    await expect(page.getByRole('button', { name: 'Copy email' })).toBeVisible();
  });
  test('the index opens projects', async ({ page }) => {
    await page.locator('.ix-row button', { hasText: 'PixelPeek' }).click(); await expect(page.locator('.sg-dos h2')).toContainText('PixelPeek');
  });
  test('selecting text draws a pen underline instead of a highlight box', async ({ page }) => {
    await page.locator('.lede').click({ clickCount: 3 });
    await expect(page.locator('.pen-sel path').first()).toBeAttached();
    await page.mouse.click(5, 300); await expect(page.locator('.pen-sel')).toHaveCount(0, { timeout: 3000 });
  });
  test('a raft opens its project, and the page scrolls normally past the river', async ({ page }) => {
    await page.locator('.raft', { hasText: 'Vibe Commerce' }).getByRole('button', { name: /Read the story/ }).click({ force: true }); // rafts bob forever, so they are never "stable"
    await expect(page.locator('.sg-dos h2')).toContainText('Vibe'); await page.keyboard.press('Escape');
    const y0 = await page.evaluate(() => scrollY); await page.mouse.wheel(0, 2500); await page.waitForTimeout(900);
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(y0 + 1500);
  });
  test('THE HOUSE always has a way back to the portfolio', async ({ page }) => {
    await page.locator('.hero .btn', { hasText: 'Enter THE HOUSE' }).click();
    const back = page.getByRole('button', { name: 'Back to the portfolio' });
    await expect(back).toBeVisible(); await back.click();
    await expect(page.locator('.wow')).toBeVisible();
  });
  test('the pen colour can be changed', async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 1000) < 760, 'the pen picker is desktop only');
    await page.getByRole('radio', { name: 'blue ink' }).click();
    await expect(page.getByRole('radio', { name: 'blue ink' })).toHaveAttribute('aria-checked', 'true');
  });
  test('theme switches between paper and night', async ({ page }) => {
    const root = page.locator('.wow'); const before = await root.getAttribute('data-theme');
    await page.getByRole('button', { name: /Switch to (night|paper) theme/ }).click();
    await expect(root).not.toHaveAttribute('data-theme', before ?? '');
  });
  test('the palette opens the right file every time', async ({ page }) => {
    for (const [q, title] of [['huffman', 'Huffman'], ['airline', 'Airline'], ['pixelpeek', 'PixelPeek'], ['career', 'Career']]) {
      await openFile(page, q); await expect(page.locator('.sg-dos h2')).toContainText(title);
      await page.keyboard.press('Escape'); await expect(page.locator('.sg-dos')).toHaveCount(0);
    }
  });
  test('Huffman lab decodes losslessly', async ({ page }) => { await openFile(page, 'huffman'); await expect(page.locator('.sg-dos .lab-stats')).toContainText('PASS'); });
  test('SQL lab returns rows', async ({ page }) => { await openFile(page, 'airline'); await expect(page.locator('.sg-dos .lab-result tbody tr').first()).toBeVisible({ timeout: 30000 }); });
  test('the casino launches from the flagship file', async ({ page }) => {
    await openFile(page, 'the house'); await page.getByRole('button', { name: 'Launch THE HOUSE' }).click();
    await expect(page.getByRole('button', { name: 'Enter silently' })).toBeVisible({ timeout: 60000 });
  });
  test('no horizontal overflow on phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 }); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBeTruthy();
  });
});

for (const id of ['the-house', 'career-path-prediction', 'pixelpeek', 'huffman-compression', 'airline-management', 'vibe-commerce', 'pdf-ai-scoper'])
  test(`case study ${id} renders`, async ({ request }) => { expect((await request.get(`/projects/${id}`)).status()).toBe(200); });

test.describe('Regressions', () => {
  test.beforeEach(async ({ page }) => { await skipIntro(page); await page.goto('/'); await expect(page.locator('.wow.is-live')).toBeAttached(); });

  test('a project opened over the page scrolls with the mouse wheel, and the page behind stays put', async ({ page, isMobile }) => {
    test.skip(isMobile, 'wheel is a desktop input');
    await openFile(page, 'career');
    const y0 = await page.evaluate(() => scrollY);
    await page.mouse.move(640, 450);
    for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 400); await page.waitForTimeout(100); }
    await expect.poll(() => page.locator('.dos-scroll').evaluate((e) => e.scrollTop)).toBeGreaterThan(300);
    expect(await page.evaluate(() => scrollY)).toBe(y0);
    await page.keyboard.press('Escape');
    await page.mouse.wheel(0, 600);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(y0 + 100);
  });

  test('Escape closes search even when focus is in the list', async ({ page }) => {
    await page.keyboard.press('Control+k'); await expect(page.locator('.sg-pal')).toBeVisible();
    await page.locator('.sg-pal li').first().hover(); await page.locator('.sg-pal ul').focus().catch(() => {});
    await page.locator('body').press('Escape');
    await expect(page.locator('.sg-pal')).toHaveCount(0);
  });

  test('index underlines stay hidden until a row is hovered', async ({ page, isMobile }) => {
    test.skip(isMobile, 'hover');
    await page.locator('#work').scrollIntoViewIfNeeded();
    const shown = await page.locator('.ix-u path').evaluateAll((ps) => ps.filter((p) => getComputedStyle(p).opacity !== '0').length);
    expect(shown).toBe(0);
  });

  test('phones get a contents menu that jumps to a section', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'phone only');
    await expect(page.locator('.top nav')).toBeHidden();
    await page.locator('.menu-btn').click();
    await page.locator('.menu-sheet a', { hasText: 'Skills' }).click();
    await expect(page.locator('.menu-sheet')).toHaveCount(0);
    await expect.poll(() => page.locator('#skills').evaluate((e) => Math.round(e.getBoundingClientRect().top))).toBeLessThan(200);
  });

  test('the server-rendered outline is gone once the page is running (one h1)', async ({ page }) => {
    await expect(page.locator('h1')).toHaveCount(1);
  });
});

test.describe('Standalone pages', () => {
  test('project pages and the 404 are notebook pages in the saved theme', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('agentsh-theme', 'night'));
    await page.goto('/projects/pixelpeek');
    await expect(page.locator('.wow.cs')).toHaveAttribute('data-theme', 'night');
    const r = await page.goto('/no-such-page'); expect(r?.status()).toBe(404);
    await expect(page.locator('.wow.nf')).toHaveAttribute('data-theme', 'night');
    await page.getByRole('link', { name: '← Back to the portfolio' }).click();
    await expect(page.locator('.wow.is-live')).toBeAttached();
  });
});

test('the portfolio opens on the paper (light) theme even when the device is in dark mode', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await skipIntro(page); await page.goto('/');
  await expect(page.locator('.wow')).toHaveAttribute('data-theme', 'paper');
  await page.goto('/projects/pixelpeek');
  await expect(page.locator('.wow.cs')).toHaveAttribute('data-theme', 'paper');
});

test.describe('River journey and lighthouse', () => {
  test.beforeEach(async ({ page }) => { await skipIntro(page); await page.goto('/'); await expect(page.locator('.wow.is-live')).toBeAttached(); });

  test('stops run oldest first, with a signpost for each year', async ({ page }) => {
    await expect(page.locator('.rv-sign')).toHaveText(['2022', '2024', '2025', '2026']);
    const order = await page.locator('.raft-wrap').evaluateAll((ls) => ls.map((l) => (l as HTMLElement).dataset.sort ?? ''));
    expect(order.length).toBe(11);
    expect([...order].sort()).toEqual(order);
    await expect(page.locator('.raft.study h3')).toHaveText('B.Tech, Computer Science and Engineering');
    await expect(page.locator('.top .cv')).toHaveAttribute('href', '/Ashish_Agarwal_Resume.pdf');
    expect((await page.request.get('/Ashish_Agarwal_Resume.pdf')).status()).toBe(200);
    await expect(page.locator('.raft.work a.ink-link')).toHaveAttribute('href', 'https://github.com/ashish10-aga/Python-dev');
  });

  test('the boat ties up each raft as it passes and lights the lighthouse at the island', async ({ page }) => {
    const end = await page.evaluate(() => { const e = document.querySelector('.rv-body')!; return e.getBoundingClientRect().bottom + scrollY; });
    for (let y = 0; y < end; y += 500) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(60); }
    await page.evaluate((v) => scrollTo(0, v - innerHeight * 0.6), end);
    await expect(page.locator('.rv-isle-g.landed')).toHaveCount(1, { timeout: 8000 });
    await expect(page.locator('.rv-rope.tied')).toHaveCount(await page.locator('.raft').count());
    await expect.poll(() => page.locator('.lh-beams').evaluate((e) => +getComputedStyle(e).opacity)).toBeGreaterThan(0.5);
  });

  test('notebook styles win over the casino ones: serif headings and no glass behind header buttons', async ({ page }) => {
    expect(await page.locator('.nm').evaluate((e) => getComputedStyle(e).fontFamily)).toContain('Fraunces');
    expect(await page.locator('.raft h3').first().evaluate((e) => getComputedStyle(e).fontFamily)).toContain('Fraunces');
    const glass = await page.locator('.wow .btn').evaluateAll((bs) => bs.filter((b) => getComputedStyle(b).backdropFilter !== 'none').length);
    expect(glass).toBe(0);
  });
});
