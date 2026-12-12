import { expect, test } from '@playwright/test';
import { createProject, paperSchema } from '../../src/lib/model';
import { activeMode, setWorkspaceMode } from './workspace-mode';

test('Guided Explorer replays the Discover walkthrough and inserts an example only when empty', async ({ page }) => {
  await page.goto('/#paper-search');
  await expect(activeMode(page)).toHaveText('Guided Explorer');
  await page.getByRole('button', { name: 'Show me how on this page', exact: true }).click();
  const coach = page.getByRole('dialog', { name: 'Search for papers' });
  await expect(coach.getByText('Discover · 1 of 3')).toBeVisible();
  await expect(page.locator('.tour-target-ring')).toBeVisible();
  await coach.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Narrow the search' })).toBeFocused();
  await page.getByRole('button', { name: 'Close tour' }).click();
  await page.getByRole('button', { name: 'Show me how on this page', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Narrow the search' })).toBeFocused();
  await page.getByRole('button', { name: 'Skip tour' }).click();
  const search = page.getByRole('textbox', { name: 'Search literature' });
  await page.getByText('Try an example', { exact: true }).click();
  await page.getByRole('button', { name: 'Use Example' }).click();
  await expect(search).toHaveValue('student housing insecurity');
  await search.fill('My own query');
  await expect(page.getByRole('button', { name: 'Use Example' })).toBeDisabled();
  await setWorkspaceMode(page, 'expert');
  await expect(search).toHaveValue('My own query');
  await expect(page).toHaveURL(/#paper-search$/);
  await expect(page.getByRole('button', { name: 'Show me how on this page' })).toHaveCount(0);
  await setWorkspaceMode(page, 'guided');
  await page.getByRole('button', { name: 'Show me how on this page', exact: true }).click();
  await expect(coach).toBeVisible();
});

test('Focus Studio searches commands, saves collection criteria and preserves a draft in Zen Writing', async ({ page }) => {
  const project = createProject('Studio fixture');
  const paper = { authors: 'A. Scholar', year: 2023, doi: null, journal: 'Fixture Journal', url: 'https://example.org/', source: 'Fixture' };
  project.papers = [
    paperSchema.parse({ ...paper, id: 'oa', title: 'Open source for review', oa: 'https://example.org/open', decision: 'unreviewed' }),
    paperSchema.parse({ ...paper, id: 'closed', title: 'Restricted source', oa: null, decision: 'include' }),
  ];
  await page.goto('/#projects');
  await showBackups(page);
  await page.getByLabel('Import backup', { exact: true }).setInputFiles({
    name: 'studio.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ schemaVersion: 1, exportedAt: new Date().toISOString(), projects: [project] })),
  });
  await page.getByRole('button', { name: 'Import as new copies', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Saved on this device' })).toBeAttached();
  await setWorkspaceMode(page, 'expert');
  await page.locator('main').focus();
  await page.keyboard.press('Control+k');
  const search = page.getByRole('combobox', { name: 'Search actions' });
  await search.fill('library');
  await search.press('Enter');
  await expect(page.getByRole('heading', { name: 'Atlas Library' })).toBeVisible();
  await expect(page.locator('.journey-shell')).toHaveAttribute('data-compact-results', 'true');
  await page.getByLabel('Smart collection').selectOption('open');
  await expect(page.getByRole('article', { name: 'Library reference: Restricted source' })).toHaveCount(0);
  await expect(page.getByRole('article', { name: 'Library reference: Open source for review' })).toBeVisible();
  await page.getByText('Save or open a collection', { exact: true }).click();
  await page.getByLabel('Collection name').fill('Open reading');
  await page.getByRole('button', { name: 'Save current filters' }).click();
  await expect(page.getByRole('button', { name: 'Open reading', exact: true })).toBeVisible();
  await page.reload();
  await page.getByText('Save or open a collection', { exact: true }).click();
  await page.getByRole('button', { name: 'Open reading', exact: true }).click();
  await expect(page.getByLabel('Smart collection')).toHaveValue('open');
  const more = page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('button', { name: 'More' });
  if (await more.isVisible()) await more.click();
  await page.getByRole('button', { name: 'Open Command Center' }).click();
  await search.fill('manuscript studio');
  await search.press('ArrowDown');
  await search.press('Enter');
  await page.getByRole('button', { name: 'Zen Writing', exact: true }).click();
  const draft = page.getByRole('textbox', { name: 'Section draft', exact: true });
  await draft.fill('My draft stays in this project.');
  await draft.press('Control+k');
  await expect(page.getByRole('dialog', { name: 'Atlas Command Center' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Exit Zen Writing' }).press('Escape');
  await expect(page.getByRole('button', { name: 'Zen Writing', exact: true })).toBeVisible();
  await page.reload();
  await expect(draft).toHaveText('My draft stays in this project.');
});
import { showBackups } from '../mobile-controls';
