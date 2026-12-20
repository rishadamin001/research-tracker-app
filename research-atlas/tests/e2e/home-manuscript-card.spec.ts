import { homeAction, navigateWorkspace, openProjectDialog, showHomeTools } from '../mobile-controls';
import { expect, test, type Page } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

async function checkCard(page: Page, theme: 'light' | 'dark') {
  await showHomeTools(page);
  const card = page.getByRole('region', { name: 'Manuscript Studio', exact: true });
  await expect(card.getByRole('button', { name: /^(?:Start writing in|Open) Manuscript Studio$/ })).toBeEnabled();
  await expect(page.locator('.journey-shell')).toHaveAttribute('data-theme',theme);
  const styles = await card.evaluate(element => {
    const cardStyle = getComputedStyle(element);
    const art = element.querySelector('svg')!.getBoundingClientRect();
    const button = element.querySelector('button')!.getBoundingClientRect();
    return {
      display: cardStyle.display,
      columns: cardStyle.gridTemplateColumns.split(' ').length,
      background: cardStyle.backgroundColor,
      padding: Number.parseFloat(cardStyle.paddingTop),
      artWidth: art.width,
      aligned: art.right <= button.left && button.right <= element.getBoundingClientRect().right,
    };
  });
  expect(styles).toMatchObject({ display:'grid', columns:2, background:'rgb(20, 45, 59)', aligned:true });
  expect(styles.padding).toBeGreaterThan(10);
  expect(styles.artWidth).toBeGreaterThan(40);
  await expect(homeAction(page)).toBeVisible();
  const options = page.locator('.refined-home .refined-tile');
  await expect(options.filter({ hasText: 'I have an idea' })).toBeVisible();
  await expect(options.filter({ hasText: 'Find papers' })).toBeVisible();
  await expect(options.filter({ hasText: 'Learn' })).toBeVisible();
}

async function checkWritingIsCold(page: Page) {
  const writingAssets = await page.evaluate(() => performance.getEntriesByType('resource').map(entry => entry.name)
    .filter(url => /\/(?:assets\/)?(?:WritingStudio|ManuscriptEditor|ManuscriptEntry)[.-]/.test(new URL(url).pathname)));
  expect(writingAssets).toEqual([]);
}

for (const theme of ['light', 'dark'] as const) {
  test(`Home manuscript card keeps its ${theme} styling before opening the editor`, async ({ page }) => {
    await page.addInitScript(theme => localStorage.setItem('atlas-workspace-preferences', JSON.stringify({ theme })), theme);
    // Intercepting requests also disables the browser HTTP cache for the reload checks.
    await page.route('**/*', route => route.continue());
    await page.goto('./#overview', { waitUntil: 'domcontentloaded' });
    await checkCard(page, theme);
    await checkWritingIsCold(page);

    await openProjectDialog(page);
    await page.getByLabel('Working title', { exact: true }).fill('Home card fixture');
    await page.getByRole('button', { name: 'Create project', exact: true }).click();
    await navigateWorkspace(page, 'Home');
    await expect(homeAction(page)).toBeVisible();
    await expect(homeAction(page)).toHaveAccessibleName(/Home card fixture.*Continue/);
    await expect(page.getByText('Saved on this device', { exact: true })).toBeAttached();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(homeAction(page)).toBeVisible();
    await expect(homeAction(page)).toHaveAccessibleName(/Home card fixture.*Continue/);
    await checkCard(page, theme);
    await checkWritingIsCold(page);

    await page.getByRole('button', { name: /^(?:Start writing in|Open) Manuscript Studio$/ }).click();
    await expect(page.getByRole('heading', { name: 'Atlas Manuscript Studio', level: 1 })).toBeVisible();
    await page.goBack({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/#overview$/);
    await checkCard(page, theme);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await checkCard(page, theme);
    await checkWritingIsCold(page);
  });
}
