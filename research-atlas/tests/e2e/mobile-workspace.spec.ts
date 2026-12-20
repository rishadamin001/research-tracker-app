import { expect, test } from '@playwright/test';

test('workspace chrome fits supported phone, tablet and desktop widths', async ({ page }) => {
  await page.goto('/#overview', { waitUntil: 'domcontentloaded' });
  const header = page.locator('.journey-topbar');
  const dock = page.getByRole('navigation', { name: 'Mobile navigation' });
  for (const width of [320, 360, 375, 390, 412, 430, 768, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    if (width <= 760) {
      await expect(dock.getByRole('button')).toHaveText(['Home', 'Discover', 'New', 'Library', 'More']);
      await expect(header.getByRole('button', { name: 'Research Atlas', exact: true })).toBeVisible();
      expect((await header.boundingBox())?.height).toBeLessThanOrEqual(61);
    } else {
      await expect(dock).toBeHidden();
      await expect(header.getByRole('button', { name: 'More', exact: true })).toBeVisible();
      await expect(header.getByRole('button', { name: /^(New project|Creation options|Open Command Center)$/ })).toHaveCount(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test('mobile sheets, keyboard focus and immersive journey use the existing workspace', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#overview', { waitUntil: 'domcontentloaded' });
  const dock = page.getByRole('navigation', { name: 'Mobile navigation' });
  const capture = (name: string) => page.screenshot({ path: info.outputPath(name + '.png') });
  await capture('mobile-home');
  await dock.getByRole('button', { name: 'Discover' }).click();
  const search = page.getByRole('textbox', { name: 'Search literature' });
  await search.focus();
  await page.evaluate(() => {
    const viewport = window.visualViewport!;
    Object.defineProperty(viewport, 'height', { configurable: true, value: innerHeight - 290 });
    viewport.dispatchEvent(new Event('resize'));
  });
  await expect(dock).toBeHidden();
  await page.evaluate(() => {
    const viewport = window.visualViewport!;
    Reflect.deleteProperty(viewport, 'height');
    viewport.dispatchEvent(new Event('resize'));
  });
  await search.blur();
  const filters = page.getByRole('button', { name: /^Filters/ });
  await filters.click();
  const sheet = page.getByRole('dialog', { name: 'Filters', exact: true });
  await expect(sheet.getByLabel('Search source')).toBeVisible();
  await expect(sheet.getByLabel('Sort papers')).toBeVisible();
  await capture('mobile-discover-filters');
  await page.keyboard.press('Escape');
  await expect(filters).toBeFocused();
  const priorScroll = await page.evaluate(() => { window.scrollTo(0, 160); return window.scrollY; });
  expect(priorScroll).toBeGreaterThan(0);
  await dock.getByRole('button', { name: 'Library' }).click();
  await page.goBack();
  await expect(search).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(priorScroll);
  await page.goForward();
  await dock.getByRole('button', { name: 'More' }).click();
  const more = page.getByRole('dialog', { name: 'More', exact: true });
  await expect(more.getByRole('button', { name: 'Open Command Center' })).toBeVisible();
  await capture('mobile-more');
  await more.getByRole('button', { name: 'Preferences', exact: true }).click();
  await page.getByLabel('Color theme').selectOption('dark');
  await page.evaluate(() => { document.documentElement.style.fontSize = '125%'; });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await dock.getByRole('button', { name: 'New', exact: true }).click();
  await page.getByRole('dialog', { name: 'Start research' }).getByRole('button', { name: 'Atlas Journey' }).click();
  await expect(page.locator('.journey-shell')).toHaveAttribute('data-immersive', 'true');
  await expect(dock).toBeHidden();
  await expect(page.locator('.journey-topbar')).toBeHidden();
  await page.getByRole('button', { name: /Computing & engineering/ }).click();
  await capture('mobile-journey');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  const choices = page.getByRole('button', { name: 'View my choices', exact: true });
  await choices.click();
  await expect(page.getByRole('dialog', { name: 'View my choices' })).toContainText('Computing & engineering');
  await page.keyboard.press('Escape');
  await expect(choices).toBeFocused();
  await page.getByRole('button', { name: 'Save and exit', exact: true }).click();
  await expect(dock).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'What would you like to look at more closely?' })).toBeVisible();
});
