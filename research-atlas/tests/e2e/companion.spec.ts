import { openResearchTools } from './research-tools';
import { expect, test } from '@playwright/test';
import { openQuestionEditor, navigateWorkspace, openProjectDialog } from '../mobile-controls';
import { setWorkspaceMode } from './workspace-mode';

test('Companion uses the selected project and recognizes a saved Academy result', async ({ page }, testInfo) => {
  const title = 'Synthetic demo: Campus study spaces';
  const question = 'How do commuter students select quiet campus spaces?';
  const next = page.getByRole('region', { name: 'Your next action' });
  const capture = async (name: string) => {
    if (process.env.ATLAS_COMPANION_CAPTURE) await page.screenshot({ path: `${process.env.ATLAS_COMPANION_CAPTURE}/${testInfo.project.name}-${name}.png` });
  };
  let requests = 0;
  await page.route('https://api.openalex.org/works?**', route => {
    requests++;
    return route.fulfill({ json: { meta: { count: 1 }, results: [{
      id: 'https://openalex.org/W14', display_name: 'Synthetic example: Quiet study spaces',
      publication_year: 2025, doi: null, cited_by_count: 0,
    }] } });
  });
  await page.goto('./#roadmap');
  await expect(page.getByRole('heading', { name: 'Create your research project' })).toBeVisible();
  await capture('empty');
  await openProjectDialog(page);
  await page.getByLabel('Working title').fill(title);
  await page.getByRole('button', { name: 'Create project', exact: true }).click();
  await next.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: 'Question wording', exact: true }).click();
  await (await openQuestionEditor(page)).fill(question);
  await page.getByRole('button', { name: 'Save question revision', exact: true }).click();
  await page.getByRole('button', { name: 'Back to roadmap', exact: true }).click();
  await openResearchTools(page);
  await expect(next).toContainText('Find evidence');
  await capture('research');
  await next.getByRole('button', { name: 'Set aside until reload' }).click();
  await expect(next).not.toContainText('Find evidence');
  await page.getByRole('button', { name: 'Try a search activity' }).click();
  await expect(page.getByRole('region', { name: 'Find one relevant paper' })).toContainText(question);
  await capture('academy');
  await page.getByRole('button', { name: 'Open project search' }).click();
  const activity = page.getByRole('region', { name: 'Find one relevant paper' });
  await expect(activity).toBeVisible();
  expect(requests).toBe(0);
  await page.getByRole('textbox', { name: 'Search literature' }).fill('campus quiet study spaces');
  await page.getByRole('button', { name: 'Search papers', exact: true }).click();
  await expect(activity).not.toContainText('A new reference was saved');
  await page.getByRole('button', { name: 'Save paper', exact: true }).click();
  await expect(activity).toContainText('A new reference was saved');
  await activity.getByRole('button', { name: 'Return to My Research' }).click();
  await expect(next).toContainText('Screen 1 reference');
  await setWorkspaceMode(page, 'expert');
  await expect(page.getByRole('heading', { name: 'Learn while researching' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Reopen latest saved paper' })).toBeVisible();
  await capture('focus');
  await page.getByRole('button', { name: 'Reopen latest saved paper' }).click();
  await expect(page).toHaveURL(/#screen\?paper=/);
  await page.getByRole('button', { name: 'Back to roadmap', exact: true }).click();
  await openProjectDialog(page);
  await page.getByLabel('Working title').fill('Synthetic demo: Urban gardens');
  await page.getByRole('button', { name: 'Create project', exact: true }).click();
  await navigateWorkspace(page, 'My Research');
  await expect(next).toContainText('Draft a focused research question');
  await page.getByText('Research context', { exact: true }).click();
  await expect(page.getByText('Question unrecorded', { exact: false })).toBeVisible();
  await expect(page.getByText(question, { exact: true })).toHaveCount(0);
  if (process.env.ATLAS_COMPANION_OFFLINE) {
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    await page.context().setOffline(true);
    await page.reload();
    await expect(next).toContainText('Draft a focused research question');
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
});
