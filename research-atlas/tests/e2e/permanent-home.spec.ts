import { expect, test } from '@playwright/test';

test('Home, projects and Atlas Journey remain independent through switching and browser navigation', async ({ page }) => {
  await page.goto('/#overview');
  const start = page.getByRole('region', { name: 'Choose a starting point' });
  await expect(start.getByRole('button')).toHaveCount(3);
  async function create(title: string) {
    await page.getByRole('button', { name: 'New project', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Start a research project' });
    await dialog.getByLabel('Working title').fill(title);
    await dialog.getByRole('button', { name: 'Create project', exact: true }).click();
    await page.goto('/#roadmap');
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
  }
  async function navigate(name: string) {
    const menu = page.getByRole('button', { name: 'Open navigation' });
    if (await menu.isVisible()) await menu.click();
    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name, exact: true }).click();
  }
  await create('Original research project');
  await navigate('Home');
  await expect(start.getByRole('button')).toHaveCount(3);
  await expect(page.getByRole('heading', { name: 'Project activity' })).toHaveCount(0);
  await navigate('Atlas Journey');
  await page.getByLabel('Your own answer').fill('Quiet study spaces');
  await page.getByRole('button', { name: 'Continue', exact: true }).press('Enter');
  await page.getByRole('button', { name: 'Save and exit' }).click();
  await expect(start.getByRole('button')).toHaveCount(3);
  await page.getByRole('button', { name: /Continue Research/ }).click();
  await expect(page.getByRole('heading', { name: 'Original research project', exact: true })).toBeVisible();
  await navigate('Home');
  await page.getByRole('button', { name: 'Resume Atlas Journey', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'What would you like to look at more closely?' })).toBeVisible();
  await page.getByRole('button', { name: 'Start a fresh draft' }).click();
  await page.getByRole('button', { name: 'Keep this draft' }).click();
  await page.getByRole('button', { name: 'Return to My Research' }).click();
  await expect(page.getByRole('heading', { name: 'Original research project', exact: true })).toBeVisible();
  await create('Second research project');
  await navigate('Home');
  await page.getByRole('button', { name: 'Open saved projects' }).click();
  const original = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Original research project', exact: true }) });
  await original.getByRole('button', { name: 'Open roadmap' }).click();
  await expect(page.getByRole('heading', { name: 'Original research project', exact: true })).toBeVisible();
  const menu = page.getByRole('button', { name: 'Open navigation' });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole('link', { name: 'Research Atlas', exact: true }).click();
  await expect(start.getByRole('button')).toHaveCount(3);
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Original research project', exact: true })).toBeVisible();
  await page.goForward();
  await expect(start.getByRole('button')).toHaveCount(3);
  await page.reload();
  await expect(start.getByRole('button')).toHaveCount(3);
  await expect(page.getByRole('button', { name: /Continue Research/ })).toContainText('Original research project');
  await page.goto('/#guide');
  await expect(page.getByText('1 of 9 activities applied')).toBeVisible();
  await expect(page.getByText('Applied', { exact: true })).toHaveCount(1);
});
