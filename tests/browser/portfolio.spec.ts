import { expect, test, type Page } from '@playwright/test';

const runtimeErrors = new WeakMap<Page, string[]>();

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  runtimeErrors.set(page, errors);
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('[data-menu]')).toHaveAttribute('inert', '');
});

test.afterEach(async ({ page }) => {
  expect(runtimeErrors.get(page)).toEqual([]);
});

test('content, local assets and layout work at the configured viewport', async ({
  page,
}, testInfo) => {
  await expect(page).toHaveTitle(/张宇/);
  for (const id of [
    'intro',
    'about',
    'work',
    'evidence',
    'experience',
    'notes',
    'toolkit',
    'contact',
  ]) {
    await expect(page.locator('#' + id)).toHaveCount(1);
  }
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
  ).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('home.png') });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('#work').scrollIntoViewIfNeeded();
  for (const image of await page.locator('[data-gallery] img').all()) {
    await expect(image).toBeVisible();
    await expect
      .poll(() =>
        image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0),
      )
      .toBe(true);
  }
  await page.screenshot({ path: testInfo.outputPath('work.png') });
  for (const link of await page.locator('a[download]').all()) {
    const href = await link.getAttribute('href');
    expect(href).toBeTruthy();
    const response = await page.request.get(href!);
    expect(response.ok()).toBe(true);
    expect(response.headers()['content-type']).toContain('application/pdf');
  }
});

test('menu isolates the background, traps focus and restores keyboard navigation', async ({
  page,
}, testInfo) => {
  const toggle = page.locator('[data-menu-toggle]');
  const menu = page.locator('[data-menu]');
  const firstLink = menu.locator('[data-menu-link]').first();
  if (testInfo.project.use.hasTouch) await toggle.tap();
  else await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('main')).toHaveAttribute('inert', '');
  await expect(firstLink).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(toggle).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(firstLink).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('inert', '');
  await expect(toggle).toBeFocused();
  await expect(page.locator('main')).not.toHaveAttribute('inert', '');
  await toggle.click();
  await menu.locator('a[href="#work"]').click();
  await expect(page).toHaveURL(/#work$/);
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#work')).toBeFocused();
});

test('gallery navigation uses actual project labels and wraps in both directions', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const items = page.locator('[data-gallery-item]');
  const labels = await items.locator('h3').allTextContents();
  const status = page.locator('[data-gallery-current]');
  const total = String(labels.length).padStart(2, '0');
  await expect(status).toHaveText('01 / ' + total + ' — ' + labels[0]);
  await page.locator('[data-gallery-prev]').click();
  await expect(items.last()).toBeFocused();
  await expect(status).toHaveText(total + ' / ' + total + ' — ' + labels.at(-1));
  await page.locator('[data-gallery-next]').click();
  await expect(items.first()).toBeFocused();
  await expect(status).toHaveText('01 / ' + total + ' — ' + labels[0]);
  await items.last().hover();
  await expect(status).toHaveText(total + ' / ' + total + ' — ' + labels.at(-1));
});

test('screenshot dialog closes with Escape and returns focus to its trigger', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const trigger = page.locator('[data-lightbox-src]').first();
  const dialog = page.locator('[data-lightbox]');
  await trigger.click();
  await expect(dialog).toBeVisible();
  await expect(page.locator('body')).toHaveClass(/lightbox-open/);
  await expect(dialog.locator('img')).toHaveAttribute('src', (await trigger.getAttribute('href'))!);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('body')).not.toHaveClass(/lightbox-open/);
  await expect(trigger).toBeFocused();
});

test('modified screenshot clicks open the original image in a new tab', async ({
  page,
  context,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const trigger = page.locator('[data-lightbox-src]').first();
  const imagePath = await trigger.getAttribute('href');
  const [imagePage] = await Promise.all([
    context.waitForEvent('page'),
    trigger.click({ modifiers: ['ControlOrMeta'] }),
  ]);
  await imagePage.waitForLoadState();
  expect(new URL(imagePage.url()).pathname).toBe(imagePath);
  await expect(page.locator('[data-lightbox]')).not.toBeVisible();
  await imagePage.close();
});

test('scroll resumes after idle and reduced motion removes the pinned rail transform', async ({
  page,
}) => {
  await page.mouse.move(200, 200);
  await page.mouse.wheel(0, 500);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  await page.waitForTimeout(800);
  const previous = await page.evaluate(() => window.scrollY);
  await page.mouse.wheel(0, 500);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(previous + 100);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('html')).not.toHaveClass(/has-motion/);
  await expect(page.locator('[data-story-rail]')).toHaveCSS('transform', 'none');
});

test('core content and project links remain usable without JavaScript', async ({
  browser,
  baseURL,
  page,
}) => {
  const nativePage = await browser.newPage({
    javaScriptEnabled: false,
    viewport: page.viewportSize()!,
  });
  try {
    await nativePage.goto(baseURL!);
    await expect(nativePage.locator('#hero-title')).toContainText('ZHANG YU');
    const projectLink = nativePage.locator('[data-gallery-item] .gallery-visual').first();
    const target = await projectLink.getAttribute('href');
    expect(target).toMatch(/^#project-/);
    await projectLink.click();
    await expect(nativePage).toHaveURL(new RegExp(target + '$'));
    await expect(nativePage.locator(target!)).toBeInViewport();
    await expect(nativePage.locator('#contact a[href^="mailto:"]')).toHaveCount(1);
  } finally {
    await nativePage.close();
  }
});
