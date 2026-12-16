import { setWorkspaceMode } from './workspace-mode';
import { expect, test } from '@playwright/test';

test('worked examples replace grading and preserve legacy progress in Focus mode', async ({ page }) => {
  const legacy = JSON.stringify({ question: { reflection: 'Existing reflection', checkedOption: 1 } });
  await page.addInitScript(value => localStorage.setItem('atlas-practice-progress-v1', value), legacy);
  await page.goto('/#guide?topic=question');
  await setWorkspaceMode(page, 'expert');
  await expect(page.getByRole('heading', { name: 'Learn by doing', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Atlas Academy', exact: true })).toBeVisible();
  await expect(page.getByText(/Discipline practice/)).toHaveCount(0);
  const guides = page.getByRole('region', { name: 'Research guides' });
  await expect(guides.getByRole('article')).toHaveCount(9);
  const question = guides.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Frame a research question' }) });
  await expect(question.getByRole('heading', { name: 'Environmental science' })).toBeVisible();
  await expect(guides.getByRole('button', { name: 'Check answer' })).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('atlas-practice-progress-v1'))).toBe(legacy);
  await page.getByRole('button', { name: 'Open Atlas Journey' }).press('Enter');
  await expect(page.getByRole('heading', { name: 'What are you curious about?' })).toBeVisible();
});

test('each worked example leads directly to the relevant research tool', async ({ page }) => {
  await page.goto('/#guide');
  await openProjectDialog(page);
  await page.getByLabel('Working title').fill('Research guides fixture');
  await page.getByRole('button', { name: 'Create project', exact: true }).click();
  const lessons = [
    ['Frame a research question', 'Environmental science', 'Open my working question', 'question'],
    ['Search the literature', 'Computing', 'Run a paper search', 'paper-search'],
    ['Evaluate a source', 'Public health', 'Open screening criteria', 'screen'],
    ['Separate findings from interpretation', 'History', 'Record a located finding', 'extract'],
    ['Choose feasible methods', 'Engineering', 'Draft my methods plan', 'methods'],
    ['Write with evidence', 'Ecology', 'Open Writing Studio', 'writing'],
  ];
  for (const [title, discipline, label, target] of lessons) {
    if (!page.url().endsWith('#guide')) await page.goto('/#guide');
    const guide = page.getByRole('article').filter({ has: page.getByRole('heading', { name: title, exact: true }) });
    await guide.getByText('Worked examples', { exact: true }).press('Enter');
    await expect(guide.getByRole('heading', { name: discipline, exact: true })).toBeVisible();
    await guide.getByRole('button', { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp('#' + target + '$'));
  }
});
import { openProjectDialog } from '../mobile-controls';
