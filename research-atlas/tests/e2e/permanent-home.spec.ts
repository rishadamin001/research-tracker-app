import { homeAction, isMobileLayout, journeyOptions, navigateWorkspace, openProjectDialog, showResearchTools } from '../mobile-controls';
import { expect, test } from '@playwright/test';

test('Home, projects and Atlas Journey remain independent through switching and browser navigation', async ({ page }) => {
  await page.goto('/#overview');
  const start = homeAction(page);
  await expect(start).toHaveAccessibleName(/Start guided research/);
  await expect(page.getByRole('button', { name: 'Other ways to start' })).toHaveAttribute('aria-expanded', 'false');

  async function expectReturningHome() {
    await expect(page.getByRole('heading', { level: 1, name: 'Continue your research' })).toBeVisible();
    await expect(start).toBeVisible();
    await expect(start).toHaveAccessibleName(/Original research project.*Continue/);
    await expect(page.getByRole('button', { name: 'Explore other tools' })).toHaveAttribute('aria-expanded', 'false');
  }
  async function create(title: string) {
    await openProjectDialog(page);
    const dialog = page.getByRole('dialog', { name: 'Start a research project' });
    await dialog.getByLabel('Working title').fill(title);
    await dialog.getByRole('button', { name: 'Create project', exact: true }).click();
    await page.goto('/#roadmap');
    await showResearchTools(page);
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
  }
  async function navigate(name: string) {
    await navigateWorkspace(page, name);
  }
  await create('Original research project');
  await navigate('Home');
  await expectReturningHome();
  await expect(page.getByRole('heading', { name: 'Project activity' })).toHaveCount(0);
  await navigate('Atlas Journey');
  await page.getByLabel('Your own answer').fill('Quiet study spaces');
  await page.getByRole('button', { name: 'Continue', exact: true }).press('Enter');
  await page.getByRole('button', { name: 'Save and exit' }).click();
  await expectReturningHome();
  await start.click();
  await expect(page.locator('.mp h1')).toBeVisible();
  await showResearchTools(page);
  await expect(page.getByRole('heading', { name: 'Original research project', exact: true })).toBeVisible();
  await navigate('Home');
  await navigate('Atlas Journey');
  await expect(page.getByRole('heading', { name: 'What would you like to look at more closely?' })).toBeVisible();
  await journeyOptions(page);
  await page.getByRole('button', { name: 'Start a fresh draft' }).click();
  await page.getByRole('button', { name: 'Keep this draft' }).click();
  await journeyOptions(page);
  await page.getByRole('button', { name: 'Return to My Research' }).click();
  await expect(page.getByRole('heading', { name: 'Original research project', exact: true })).toBeVisible();
  await create('Second research project');
  await navigate('Home');
  if (isMobileLayout(page)) await navigate('My projects');
  else await page.getByRole('navigation', { name: 'Workspace utilities' }).getByRole('button', { name: 'My projects' }).click();
  const original = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Original research project', exact: true }) });
  await original.getByRole('button', { name: 'Open roadmap' }).click();
  await expect(page.getByRole('heading', { name: 'Original research project', exact: true })).toBeVisible();
  if (isMobileLayout(page)) await page.getByRole('button', { name: 'Research Atlas', exact: true }).click();
  else await page.getByRole('link', { name: 'Research Atlas', exact: true }).click();
  await expectReturningHome();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Original research project', exact: true })).toBeVisible();
  await page.goForward();
  await expectReturningHome();
  await page.reload();
  await expectReturningHome();
  await page.goto('/#guide');
  await expect(page.getByText('1 of 9 activities applied')).toBeVisible();
  await expect(page.getByText('Applied', { exact: true })).toHaveCount(1);
});
