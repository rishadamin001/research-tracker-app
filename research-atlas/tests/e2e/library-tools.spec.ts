import { expect, test } from '@playwright/test';
import { createProject, paperSchema } from '../../src/lib/model';

test('a guest saves and imports references into the Library without creating a project', async ({ page }) => {
  await page.route('https://api.openalex.org/works?**', route => route.fulfill({ json: { results: [{
    id: 'https://openalex.org/W984', display_name: 'Library search fixture', publication_year: 2025,
    doi: 'https://doi.org/10.1234/library-search', authorships: [],
  }] } }));
  await page.goto('/#paper-search');
  await page.getByRole('textbox', { name: 'Search literature' }).fill('library search fixture');
  await page.getByRole('button', { name: 'Search papers', exact: true }).click();
  await page.getByRole('button', { name: 'Save to Library', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Saved to Library', exact: true })).toBeDisabled();

  await page.goto('/#library');
  await expect(page.getByRole('article', { name: 'Library reference: Library search fixture' })).toContainText('0 projects');
  await page.getByRole('button', { name: 'Import into Library' }).click();
  await page.getByLabel('RIS or BibTeX file').setInputFiles({
    name: 'library.ris', mimeType: 'text/plain',
    buffer: Buffer.from('TY  - JOUR\nTI  - Imported Library reference\nDO  - 10.1234/imported-library\nER  -\n'),
  });
  await page.getByRole('button', { name: 'Add references to Library' }).click();
  await expect(page.getByText('Saved on this device', { exact: true })).toBeAttached();
  await page.reload();
  await expect(page.getByRole('article', { name: 'Library reference: Imported Library reference' })).toContainText('0 projects');
});

test('a local PDF opens at the evidence page and bulk screening can be undone', async ({ page }) => {
  const project = createProject('Library tools fixture');
  const source = paperSchema.parse({
    id: 'pdf-source', title: 'PDF source', authors: 'Test Author', year: 2024,
    doi: '10.1234/pdf-source', journal: 'Fixture Journal', source: 'RIS', url: 'https://example.org', oa: null,
    evidenceClaims: [{ id: crypto.randomUUID(), claimType: 'finding', evidenceLevel: 'full_text', claimText: 'A located finding.',
      locator: 'Table 1, page 7', interpretation: '', uncertainty: '', createdAt: new Date().toISOString(), reviewStatus: 'draft' }],
  });
  project.papers = [source, { ...source, id: 'second-paper', doi: '10.1234/second-paper', title: 'Other paper', evidenceClaims: [], decision: 'maybe', reason: 'Needs review' }];
  await page.goto('/#projects');
  await showBackups(page);
  await page.getByLabel('Import backup', { exact: true }).setInputFiles({
    name: 'project.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ schemaVersion: 1, exportedAt: new Date().toISOString(), projects: [project] })),
  });
  await page.getByRole('button', { name: 'Import as new copies' }).click();
  await page.getByText('Saved on this device', { exact: true }).waitFor({ state: 'attached' });
  await page.goto('/#library');
  const record = page.getByRole('article', { name: 'Library reference: PDF source' });
  await record.getByText('PDF attachment', { exact: true }).click();
  await record.getByLabel('Attach PDF').setInputFiles({
    name: 'paper.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7\n%%EOF\n'),
  });
  await expect(record.getByRole('link', { name: 'Open PDF: paper.pdf' })).toBeVisible();
  await page.goto('/#extract?paper=pdf-source');
  await expect(page.getByRole('link', { name: 'Open saved PDF at page 7' })).toHaveAttribute('href', /^blob:.*#page=7$/);

  await page.goto('/#screen');
  await page.getByText('Screen multiple papers', { exact: true }).click();
  const bulk = page.locator('details', { has: page.getByText('Screen multiple papers', { exact: true }) });
  await bulk.getByRole('button', { name: 'Select all matching papers' }).click();
  await bulk.getByLabel('Reason for all selected papers').fill('Both fit the review question.');
  await bulk.getByRole('button', { name: 'Apply bulk decision' }).click();
  await expect(bulk.getByRole('checkbox', { name: 'PDF source · Included' })).toBeVisible();
  await expect(bulk.getByRole('checkbox', { name: 'Other paper · Included' })).toBeVisible();
  await bulk.getByRole('button', { name: 'Undo last bulk decision' }).click();
  await expect(bulk.getByRole('checkbox', { name: 'PDF source · Unreviewed' })).toBeVisible();
  await expect(bulk.getByRole('checkbox', { name: 'Other paper · Maybe' })).toBeVisible();
});
import { showBackups } from '../mobile-controls';
