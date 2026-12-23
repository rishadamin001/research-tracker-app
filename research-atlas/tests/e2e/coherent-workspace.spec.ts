import { openResearchTools } from './research-tools';
import { activeMode, setWorkspaceMode } from './workspace-mode';
import { expect, test } from '@playwright/test';
import { createProject } from '../../src/lib/model';
import { openQuestionEditor, isMobileLayout, navigateWorkspace } from '../mobile-controls';

test('seven destinations, project tabs, guided mode and returning home stay connected', async ({ page }) => {
  await page.goto('/');
  if (isMobileLayout(page)) {
    await expect(page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('button')).toHaveText(['Home', 'Discover', 'New', 'Library', 'More']);
  } else {
    await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button')).toHaveText(['Home','Find a topic','My Research','Discover','Library','Learn','Publish']);
  }
  await openProjectDialog(page);
  await page.getByLabel('Working title').fill('Student study spaces');
  await page.getByRole('button', { name: 'Create project', exact: true }).click();
  const projectNav = page.getByRole('navigation', { name: 'Project workspace', exact: true });
  await expect(projectNav.getByRole('button')).toHaveText(['Question','Literature','Study','Evidence','Notebook','Write','Publish','Find papers']);
  await projectNav.getByRole('button', { name: 'Question', exact: true }).click();
  await page.getByRole('button', { name: 'Question wording', exact: true }).click();
  await (await openQuestionEditor(page)).fill('How do commuter students choose study spaces?');
  await page.getByRole('button', { name: 'Save question revision', exact: true }).click();
  await page.getByRole('button', { name: 'Back to project', exact: true }).click();
  await openResearchTools(page);
  await expect(page.getByText('How do commuter students choose study spaces?', { exact: true })).toBeVisible();
  await navigateWorkspace(page, 'Home');
  await expect(page.getByRole('button', { name: 'Continue project', exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Your next action' })).toHaveCount(0);
  await navigateWorkspace(page, 'My Research');
  await expect(page.getByRole('heading', { name: 'My Research', exact: true })).toBeVisible();
  const project = page.getByRole('article', { name: 'Student study spaces' });
  await project.getByRole('button', { name: 'Open project', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Your next action' })).toHaveCount(0);
  await projectNav.getByRole('button', { name: 'Study', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Plan the study and its ethics review' })).toBeVisible();
  await setWorkspaceMode(page, 'expert');
  await expect(page.getByRole('navigation', { name: 'Study planning steps', exact: true })).toHaveCount(0);
  await expect(page.getByLabel('Analysis and reproducibility')).toBeVisible();
  await page.reload();
  await expect(activeMode(page)).toHaveText('Focus Studio');
  await expect(projectNav.getByRole('button', { name: 'Study', exact: true })).toHaveAttribute('aria-current','page');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('Discover exposes notebook and Publish groups conferences without a project', async ({ page }) => {
  await page.goto('/#paper-search');
  await setWorkspaceMode(page,'expert');
  await expect(page.getByLabel('Search literature',{exact:true})).toBeVisible();
  await expect(page.getByText(/Advanced query & saved searches/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Search history', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Search notebook', exact: true })).toBeVisible();
  await page.goto('/#publish-hub');
  await page.getByRole('button', { name: 'Conference finder', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Conference discovery', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Venue finder', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Start with a project', exact: true })).toBeVisible();
});

test('My Research summarizes the three most recently edited notes and opens the Notebook', async ({ page }) => {
  const project = createProject('Commuter study notes');
  const createdAt = '2026-11-01T10:00:00.000Z';
  const longNote = `Review the study design. ${'A'.repeat(160)}`;
  project.notebookNotes = [
    { text: longNote, updatedAt: '2026-11-14T10:00:00.000Z' },
    { text: 'First draft of data collection priorities.', updatedAt: '2026-11-03T10:00:00.000Z' },
    { text: 'Check access to quiet study spaces.', updatedAt: '2026-11-09T10:00:00.000Z' },
    { text: 'Compare commuting times by campus.', updatedAt: '2026-11-12T10:00:00.000Z' },
  ].map(note => ({ ...note, id: crypto.randomUUID(), createdAt, kind: 'interpretation', sources: [] }));
  await page.goto('/#projects');
  await showBackups(page);
  await page.getByLabel('Import backup', { exact: true }).setInputFiles({
    name: 'notebook-notes.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ schemaVersion: 1, exportedAt: createdAt, projects: [project] })),
  });
  await page.getByRole('button', { name: 'Import as new copies', exact: true }).click();
  await expect(page.getByText('Saved on this device', { exact: true })).toBeAttached();
  await page.goto('/#roadmap');
  await openResearchTools(page);
  await page.getByText('Project activity and backups', { exact: true }).click();
  const summary = page.getByRole('region', { name: 'Recent notebook notes', exact: true });
  await expect(summary.getByRole('listitem').locator('p')).toHaveText([
    `${longNote.slice(0, 160)}…`,
    'Compare commuting times by campus.',
    'Check access to quiet study spaces.',
  ]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await summary.getByRole('button', { name: 'Open Notebook', exact: true }).click();
  await expect(page).toHaveURL(/#notebook$/);
  await expect(page.getByRole('heading', { name: 'Researcher’s Notebook', exact: true })).toBeVisible();
  await expect(page.getByText(longNote, { exact: true })).toBeVisible();
  await expect(page.getByText('First draft of data collection priorities.', { exact: true })).toBeVisible();
});
import { openProjectDialog, showBackups } from '../mobile-controls';
