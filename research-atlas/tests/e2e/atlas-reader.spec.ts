import { expect, test } from '@playwright/test';
import { createProject, paperSchema } from '../../src/lib/model';
import { showBackups, showResearchDesk } from '../mobile-controls';

function samplePdf() {
  const text = (value: string) => {
    const stream = 'BT /F1 20 Tf 28 150 Td (' + value + ') Tj ET\n';
    return '<< /Length ' + stream.length + ' >>\nstream\n' + stream + 'endstream';
  };
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 230 220] /Resources << /Font << /F1 5 0 R >> >> /Contents 6 0 R >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 230 220] /Resources << /Font << /F1 5 0 R >> >> /Contents 7 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    text('Reader first page'), text('Reader second page'),
  ];
  let contents = '%PDF-1.7\n';
  const offsets = objects.map((object, index) => {
    const offset = contents.length;
    contents += (index + 1) + ' 0 obj\n' + object + '\nendobj\n';
    return offset;
  });
  const xref = contents.length;
  contents += 'xref\n0 8\n0000000000 65535 f \n' +
    offsets.map(offset => String(offset).padStart(10, '0') + ' 00000 n \n').join('') +
    'trailer\n<< /Size 8 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
  return Buffer.from(contents);
}

test('Atlas Reader opens a saved source beside a draft and at a recorded evidence page', async ({ page }, info) => {
  const project = createProject('Reader fixture');
  project.papers = [paperSchema.parse({
    id: 'atlas-reader-source', title: 'Reader source', authors: 'Example Author', doi: '10.1234/atlas-reader',
    year: 2024, journal: 'Example Journal', url: 'https://example.org/', oa: null, source: 'RIS',
    evidenceClaims: [{ id: '73038b73-5bdb-44c9-b21e-1e91ca227cb2', claimType: 'finding', evidenceLevel: 'full_text', claimText: 'A located finding.',
      locator: 'Table 1, page 2', interpretation: '', uncertainty: '', createdAt: new Date().toISOString(), reviewStatus: 'draft' }],
  })];
  await page.goto('./#projects');
  if (process.env.ATLAS_READER_OFFLINE === '1') await expect.poll(
    () => page.evaluate(() => Boolean(navigator.serviceWorker.controller)),
  ).toBe(true);
  await showBackups(page);
  await page.getByLabel('Import backup', { exact: true }).setInputFiles({
    name: 'project.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ schemaVersion: 1, exportedAt: new Date().toISOString(), projects: [project] })),
  });
  await page.getByRole('button', { name: 'Import as new copies' }).click();
  await page.getByText('Saved on this device', { exact: true }).waitFor({ state: 'attached' });
  await page.goto('./#writing');
  await page.getByRole('button', { name: 'Start writing freely' }).click();
  const draft = page.getByRole('textbox', { name: 'Section draft', exact: true });
  await draft.fill('My private research draft.');
  await showResearchDesk(page);
  const desk = page.getByRole('complementary', { name: 'Research Desk' });
  await desk.getByLabel('Reference from this project').selectOption('atlas-reader-source');
  await desk.getByLabel('Attach PDF').setInputFiles({ name: 'reader.pdf', mimeType: 'application/pdf', buffer: samplePdf() });
  await desk.getByRole('button', { name: 'Read in Atlas Reader', exact: true }).click();
  await expect(desk.getByRole('img', { name: 'PDF page 1' })).toBeVisible();
  await desk.getByText('Page text', { exact: true }).click();
  await expect(desk.getByText('Reader first page', { exact: true })).toBeVisible();
  await desk.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(desk.getByRole('img', { name: 'PDF page 2' })).toBeVisible();
  await desk.getByText('Page text', { exact: true }).click();
  await expect(desk.getByText('Reader second page', { exact: true })).toBeVisible();
  const zoom = desk.getByRole('button', { name: 'Zoom PDF', exact: true });
  await zoom.focus();
  await zoom.press('Enter');
  await expect(zoom).toHaveAttribute('aria-pressed', 'true');
  await zoom.press('Tab');
  await expect(desk.getByRole('img', { name: 'PDF page 2' })).toBeFocused();
  if (await page.evaluate(() => matchMedia('(pointer: coarse)').matches)) {
    expect((await zoom.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  }
  await zoom.click();
  if (process.env.ATLAS_CAPTURE_READER === '1') await page.screenshot({ path: info.outputPath('reader.png') });
  await desk.getByLabel('PDF page', { exact: true }).fill('1');
  await desk.getByRole('button', { name: 'Go', exact: true }).click();
  await expect(desk.getByRole('img', { name: 'PDF page 1' })).toBeVisible();
  if (process.env.ATLAS_READER_OFFLINE === '1') await page.context().setOffline(true);
  await page.reload();
  await expect(draft).toContainText('My private research draft.');
  await page.goto('./#extract?paper=atlas-reader-source');
  const open = page.getByRole('button', { name: 'Read in Atlas Reader at page 2', exact: true });
  await open.click();
  const dialog = page.getByRole('dialog', { name: 'Atlas Reader' });
  await expect(dialog.getByRole('img', { name: 'PDF page 2' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Close Atlas Reader' }).click();
  await expect(open).toBeFocused();
});
