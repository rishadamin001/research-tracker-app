import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const views = [
    ['overview', 'What would you like to do\\?'],
    ['primer', 'What are you curious about?'],
    ['explore', 'Explore disciplines'],
    ['projects', 'My Research'],
    ['conferences', 'Conference discovery'],
    ['preferences', 'Make Atlas yours'],
    ['paper-search', 'Paper search'],
    ['guide', 'Learn by doing'],
    ['privacy', 'Privacy & data'],
    ['terms', 'Terms & limitations'],
    ['support', 'Support & recovery'],
    ['library', 'Atlas Library'],
    ['publish-hub', 'Publish your research'],
];
for (const [view, heading] of views) {
  test(`${view} passes accessibility scan`, async ({ page }) => {
    await page.goto(`/#${view}`);
    await expect(page.getByRole('heading', { level: 1, name: new RegExp(heading, 'i') })).toBeVisible();
    if (view === 'paper-search') await expect(page.getByRole('search')).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).include('main')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) })), `#${view}`).toEqual([]);
  });
}

test('dark filter drawer keeps its field labels readable', async ({ page }) => {
  await page.goto('/#preferences');
  await page.getByLabel('Color theme').selectOption('dark');
  await page.goto('/#paper-search');
  await expect(page.locator('.journey-shell')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Something specific', exact: true }).click();
  await page.getByRole('button', { name: /^Search options/ }).click();
  const panel = page.getByRole('dialog', { name: 'Search options', exact: true });
  await expect(panel.getByLabel('Document type')).toBeVisible();
  // Check the rendered colors after the drawer's entrance animation settles.
  await panel.evaluate(async drawer => {
    await Promise.allSettled(drawer.getAnimations().map(animation => animation.finished));
  });
  const { violations } = await new AxeBuilder({ page }).include('dialog[open]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) }))).toEqual([]);
});
