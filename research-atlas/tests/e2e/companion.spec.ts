import { openResearchTools } from './research-tools';
import { expect, test } from '@playwright/test';
import { openQuestionEditor, navigateWorkspace, openProjectDialog } from '../mobile-controls';
import { setWorkspaceMode } from './workspace-mode';

test('direct tools keep saved search results with the selected project without a mission', async ({ page }, testInfo) => {
  const title = 'Synthetic demo: Campus study spaces';
  const question = 'How do commuter students select quiet campus spaces?';
  const tools = page.getByRole('navigation', { name: 'Project workspace', exact: true });
  const first = page.getByRole('article', { name: title });
  const savedTitle = 'Synthetic example: Quiet study spaces';
  const capture = async (name: string) => {
    if (process.env.ATLAS_COMPANION_CAPTURE) await page.screenshot({ path: `${process.env.ATLAS_COMPANION_CAPTURE}/${testInfo.project.name}-${name}.png` });
  };
  let requests = 0;
  await page.route('https://api.openalex.org/works?**', route => {
    requests++;
    return route.fulfill({ json: { meta: { count: 1 }, results: [{
      id: 'https://openalex.org/W14', display_name: savedTitle,
      publication_year: 2025, doi: null, cited_by_count: 0,
    }] } });
  });
  await page.goto('./#projects');
  await expect(page.getByRole('heading', { name: 'My Research' })).toBeVisible();
  await expect(first).toHaveCount(0);
  await capture('empty');
  await page.locator('.research-list').getByRole('button', { name: 'New project' }).click();
  await page.getByLabel('Working title').fill(title);
  await page.getByRole('button', { name: 'Create project', exact: true }).click();
  await openResearchTools(page);
  await tools.getByRole('button', { name: 'Question', exact: true }).click();
  await page.getByRole('button', { name: 'Question wording', exact: true }).click();
  await (await openQuestionEditor(page)).fill(question);
  await page.getByRole('button', { name: 'Save question revision', exact: true }).click();
  await page.getByRole('button', { name: 'Back to project', exact: true }).click();
  await openResearchTools(page);
  await expect(page.getByText(question, { exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Your next action' })).toHaveCount(0);
  await capture('research');
  await tools.getByRole('button', { name: 'Find papers', exact: true }).click();
  await expect(page).toHaveURL(/#discover$/);
  expect(requests).toBe(0);
  await page.getByRole('textbox', { name: 'Search literature' }).fill('campus quiet study spaces');
  await page.getByRole('button', { name: 'Search papers', exact: true }).click();
  await expect(page.getByRole('heading', { name: savedTitle })).toBeVisible();
  expect(requests).toBe(1);
  await page.getByRole('button', { name: 'Save paper', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Saved: ' + savedTitle })).toBeDisabled();
  await page.getByRole('button', { name: 'Back to project', exact: true }).click();
  await openResearchTools(page);
  await setWorkspaceMode(page, 'expert');
  await expect(page.getByRole('heading', { name: 'Learn while researching' })).toHaveCount(0);
  await page.getByText('Project activity and backups', { exact: true }).click();
  await expect(page.getByText('screening decisions to resolve').locator('..').locator('strong')).toHaveText('1');
  await capture('focus');
  await page.getByRole('button', { name: savedTitle, exact: true }).click();
  await expect(page).toHaveURL(/#screen\?paper=/);
  await page.getByRole('button', { name: 'Back to project', exact: true }).click();
  await openProjectDialog(page);
  await page.getByLabel('Working title').fill('Synthetic demo: Urban gardens');
  await page.getByRole('button', { name: 'Create project', exact: true }).click();
  await openResearchTools(page);
  await page.getByText('Project activity and backups', { exact: true }).click();
  await expect(page.getByText('Save a promising paper to start your evidence trail.')).toBeVisible();
  await expect(page.getByRole('button', { name: savedTitle })).toHaveCount(0);
  await expect(page.getByText(question, { exact: true })).toHaveCount(0);
  await navigateWorkspace(page, 'My Research');
  await first.getByRole('button', { name: 'Open project', exact: true }).click();
  await expect(page.getByText(question, { exact: true })).toBeVisible();
  if (process.env.ATLAS_COMPANION_OFFLINE) {
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    await page.context().setOffline(true);
    await page.reload();
    await expect(page.getByText(question, { exact: true })).toBeVisible();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
});
