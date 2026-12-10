import { expect, test, type Page } from '@playwright/test';
import { isMobileLayout, navigateWorkspace, openProjectDialog } from '../mobile-controls';

test.use({ serviceWorkers: 'block' });

async function checkCard(page: Page, theme: 'light' | 'dark') {
  const card = page.getByRole('region', { name: 'Atlas Manuscript Studio', exact: true });
  await expect(card.getByRole('button', { name: 'Open Manuscript Studio', exact: true })).toBeEnabled();
  const mobile = isMobileLayout(page);
  const styles = await card.evaluate(element => {
    const cardStyle = getComputedStyle(element);
    const markStyle = getComputedStyle(element.querySelector('.manuscript-home-mark')!);
    const buttonStyle = getComputedStyle(element.querySelector('button')!);
    return {
      display: cardStyle.display,
      columns: cardStyle.gridTemplateColumns.split(' ').length,
      background: cardStyle.backgroundColor,
      padding: Number.parseFloat(cardStyle.paddingTop),
      markDisplay: markStyle.display,
      markItems: markStyle.placeItems,
      markWidth: Number.parseFloat(markStyle.width),
      markHeight: Number.parseFloat(markStyle.height),
      markBackground: markStyle.backgroundColor,
      markColor: markStyle.color,
      buttonColumns: buttonStyle.gridColumn,
    };
  });
  expect(styles).toMatchObject({
    display: 'grid',
    columns: mobile ? 2 : 3,
    background: theme === 'dark' ? 'rgb(48, 41, 71)' : 'rgb(238, 232, 250)',
    markDisplay: 'grid',
    markItems: 'center',
    markWidth: 48,
    markHeight: 48,
    markBackground: theme === 'dark' ? 'rgb(73, 56, 100)' : 'rgb(223, 211, 244)',
    markColor: theme === 'dark' ? 'rgb(230, 217, 255)' : 'rgb(89, 66, 139)',
    buttonColumns: mobile ? '1 / -1' : 'auto',
  });
  expect(styles.padding).toBeCloseTo(mobile ? 13.6 : 21.6, 1);
  await expect(page.getByRole('region', { name: 'Choose a starting point' }).getByRole('button')).toHaveCount(3);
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
    await expect(page.getByRole('button', { name: /Continue Research.*Home card fixture/ })).toBeVisible();
    await expect(page.getByText('Saved on this device', { exact: true })).toBeAttached();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('button', { name: /Continue Research.*Home card fixture/ })).toBeVisible();
    await checkCard(page, theme);
    await checkWritingIsCold(page);

    await page.getByRole('button', { name: 'Open Manuscript Studio', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Atlas Manuscript Studio', level: 1 })).toBeVisible();
    await page.goBack({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/#overview$/);
    await checkCard(page, theme);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await checkCard(page, theme);
    await checkWritingIsCold(page);
  });
}
