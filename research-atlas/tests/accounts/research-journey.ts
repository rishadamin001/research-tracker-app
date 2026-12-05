import { readFile } from 'node:fs/promises';
import { expect, type Page } from '@playwright/test';
import type { Project } from '../../src/lib/model';

export async function downloadLocalProjects(page: Page): Promise<Project[]> {
  await page.goto('/#projects');
  const downloading = page.waitForEvent('download');
  await showBackups(page);
  await page.getByRole('button', { name: 'Download backup', exact: true }).click();
  const file = await downloading;
  return JSON.parse(await readFile((await file.path())!, 'utf8')).projects;
}

export async function prepareResearch(page: Page) {
  const live = process.env.ATLAS_ACCOUNT_LIVE_SOURCE === '1';
  if (!live) {
    await page.route('https://api.openalex.org/works?**', (route) =>
      route.fulfill({
        json: {
          meta: { count: 1 },
          results: [
            {
              id: 'https://openalex.org/W9914',
              display_name: 'Synthetic commuting study',
              publication_year: 2025,
              doi: null,
            },
          ],
        },
      }),
    );
  }
  await page.goto('/#discover');
  const search = page.getByRole('search', { name: 'Search for research papers' });
  await withSearchSettings(page, () => page.getByLabel('Search source').selectOption(live ? 'Crossref' : 'OpenAlex'));
  await search.getByLabel('Search literature').fill('student commuting time');
  await search.getByRole('button', { name: 'Search papers' }).click();
  const paper = page.locator('article.paper').first();
  await paper.getByRole('button', { name: 'Save paper' }).click();
  await paper.getByRole('button', { name: 'Screen saved paper' }).click();
  await page.getByRole('button', { name: 'Continue to screen this source' }).click();
  await page.getByLabel('Decision reason').fill('Selected for a synthetic workflow exercise.');
  await page.getByRole('button', { name: 'Include', exact: true }).click();
  await page.getByRole('button', { name: 'Continue to record evidence' }).click();
  await page.getByRole('button', { name: 'Add evidence claim' }).click();
  const note = 'Exercise note for cross-device verification.';
  await page.getByLabel('Evidence claim', { exact: true }).fill(note);
  await page.getByLabel('Evidence source level').selectOption('full_text');
  await page.getByLabel('Source locator').fill('Synthetic locator, page 4');
  await page.getByLabel('Your interpretation').fill('A second reader should check this example.');
  await page.getByLabel('Uncertainty or limitation').fill('This is an exercise.');
  await page.getByRole('button', { name: 'Save evidence claim' }).click();
  await page.getByRole('button', { name: 'Mark claim reviewed' }).click();
  await page.getByRole('button', { name: 'Use finding: ' + note }).click();
  await page.getByLabel('Section draft', { exact: true }).fill('Working draft. ');
  await showResearchDesk(page);
  await page.getByRole('button', { name: 'Insert located evidence' }).click();
  await expect(page.getByLabel('Section draft', { exact: true })).toHaveText(/cross-device verification/);
  const docx = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export DOCX draft' }).click();
  expect((await readFile((await (await docx).path())!)).readUInt32LE()).toBe(0x04034b50);
  await page.goto('/#question');
  await page.getByRole('button', { name: 'Question wording', exact: true }).click();
  await page
    .getByLabel('Your research question', { exact: true })
    .fill('How do students describe their journeys to campus?');
  await page.getByRole('button', { name: 'Save question revision', exact: true }).click();
  const [source] = await downloadLocalProjects(page);
  await page.getByRole('button', { name: 'Download encrypted backup', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Encrypt a backup' });
  const passphrase = crypto.randomUUID();
  await dialog.getByLabel('Passphrase', { exact: true }).fill(passphrase);
  await dialog.getByLabel('Confirm passphrase', { exact: true }).fill(passphrase);
  const encrypted = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Encrypt and download' }).click();
  expect((await readFile((await (await encrypted).path())!)).subarray(0, 8).toString()).toBe('RAENC001');
  return source;
}
import { showBackups, showResearchDesk, withSearchSettings } from '../mobile-controls';
