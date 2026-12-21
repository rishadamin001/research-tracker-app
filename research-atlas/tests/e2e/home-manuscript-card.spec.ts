import { homeAction, navigateWorkspace, openProjectDialog } from '../mobile-controls';
import { expect, test, type Page } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

async function checkCard(page: Page, theme:string) {
  const card=page.getByRole('button',{name:'Write a manuscript',exact:true});
  await expect(card).toBeEnabled();
  await expect(page.locator('.journey-shell')).toHaveAttribute('data-theme',theme);
  const styles=await card.evaluate(node=>{
    const style=getComputedStyle(node);
    const icon=getComputedStyle(node.querySelector('.feature-symbol')!);
    return {display:style.display, padding:parseFloat(style.paddingLeft), background:style.backgroundColor,
      iconColor:icon.color, iconBackground:icon.backgroundColor, width:parseFloat(icon.width)};
  });
  expect(styles.display).toBe('flex');
  expect(styles.padding).toBeGreaterThanOrEqual(12);
  expect(styles.background).not.toBe('rgba(0, 0, 0, 0)');
  expect(styles.iconBackground).not.toBe(styles.background);
  expect(styles.width).toBeGreaterThanOrEqual(36);
  expect(styles.iconColor).not.toBe(styles.iconBackground);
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
    await expect(page.locator('.feature-continue')).toContainText('Home card fixture');
    await expect(page.getByText('Saved on this device', { exact: true })).toBeAttached();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(homeAction(page)).toBeVisible();
    await expect(page.locator('.feature-continue')).toContainText('Home card fixture');
    await checkCard(page, theme);
    await checkWritingIsCold(page);

    await page.getByRole('button', { name: 'Write a manuscript' }).click();
    await expect(page.getByRole('heading', { name: 'Atlas Manuscript Studio', level: 1 })).toBeVisible();
    await page.goBack({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/#overview$/);
    await checkCard(page, theme);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await checkCard(page, theme);
    await checkWritingIsCold(page);
  });
}
