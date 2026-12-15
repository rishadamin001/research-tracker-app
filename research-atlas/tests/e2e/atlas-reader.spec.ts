import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { createProject, paperSchema } from '../../src/lib/model';
import { showBackups, showResearchDesk } from '../mobile-controls';

function samplePdf(secondPage = 'Reader second page') {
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
    text('Reader first page'), text(secondPage),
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
  await desk.locator('.atlas-reader-text').evaluate(el => {
    const range = document.createRange();
    range.setStart(el.firstChild!, 7);
    range.setEnd(el.firstChild!, 13);
    window.getSelection()!.removeAllRanges();
    window.getSelection()!.addRange(range);
  });
  await desk.getByRole('button', {name:'Highlight selection'}).click();
  await expect(desk.locator('.atlas-reader-text mark')).toHaveText('second');
  await desk.getByLabel('Annotation', {exact:true}).fill('Saved excerpt');
  await desk.getByRole('button', {name:'Save annotation'}).click();
  await desk.getByRole('button', { name: 'Page note', exact: true }).click();
  const note = page.getByRole('dialog', { name: 'Page 2 note', exact: true });
  await note.getByRole('textbox', { name: 'Note for page 2' }).fill('Revisit the assumptions.');
  await note.getByRole('button', { name: 'Save note', exact: true }).click();
  await expect(note.getByRole('status')).toHaveText('Note saved on this device.');
  await note.getByRole('button', { name: 'Close Page 2 note' }).click();
  await expect(desk.getByRole('button', { name: 'Page note', exact: true })).toBeFocused();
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
  await dialog.getByRole('button', {name:'Split reading'}).click();
  await expect(dialog.getByText('Saved excerpt')).toBeVisible();
  await dialog.getByRole('button', { name: 'Page note', exact: true }).click();
  await expect(note.getByRole('textbox', { name: 'Note for page 2' })).toHaveValue('Revisit the assumptions.');
  await note.getByRole('button', { name: 'Close Page 2 note' }).click();
  await dialog.getByRole('button', { name: 'Close Atlas Reader' }).click();
  await expect(open).toBeFocused();
});


test('page notes stay with the exact PDF and support editing, export and deletion', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('./#library');
  await page.getByRole('button', { name: 'Import into Library' }).click();
  await page.getByLabel('RIS or BibTeX file').setInputFiles({ name: 'reading.ris', mimeType: 'text/plain',
    buffer: Buffer.from('TY  - JOUR\nTI  - Page note specimen\nDO  - 10.1234/note-specimen\nER  -\n') });
  await page.getByRole('button', { name: 'Add references to Library' }).click();
  const record = page.getByRole('article', { name: 'Library reference: Page note specimen' });
  await record.getByText('PDF attachment', { exact: true }).click();
  const reader = page.getByRole('dialog', { name: 'Atlas Reader', exact: true });
  const note = page.getByRole('dialog', { name: 'Page 2 note', exact: true });
  const field = note.getByRole('textbox', { name: 'Note for page 2' });
  async function openPageNote() {
    await record.getByRole('button', { name: 'Read in Atlas Reader', exact: true }).click();
    await reader.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(reader.getByRole('img', { name: 'PDF page 2' })).toBeVisible();
    await reader.getByRole('button', { name: 'Page note', exact: true }).click();
  }
  async function closeReader() {
    await note.getByRole('button', { name: 'Close Page 2 note' }).click();
    await reader.getByRole('button', { name: 'Close Atlas Reader' }).click();
  }
  const original = { name: 'same-name.pdf', mimeType: 'application/pdf', buffer: samplePdf() };
  const replacement = { ...original, buffer: samplePdf('A different PDF page') };
  await record.getByLabel('Attach PDF').setInputFiles(original);
  await openPageNote();
  await field.fill('First note');
  await note.evaluate(async dialog => {
    await Promise.allSettled(dialog.getAnimations().map(animation => animation.finished));
  });
  const { violations } = await new AxeBuilder({ page }).include('.reader-note-form')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
  await note.getByRole('button', { name: 'Save note' }).click();
  await expect(note.getByRole('status')).toHaveText('Note saved on this device.');
  await field.fill('Updated note');
  await note.getByRole('button', { name: 'Close Page 2 note' }).click();
  await expect(note.getByRole('group', { name: 'Confirm note action' })).toBeVisible();
  await note.getByRole('button', { name: 'Keep editing' }).click();
  await note.getByRole('button', { name: 'Save note' }).click();
  await expect(note.getByRole('status')).toHaveText('Note saved on this device.');
  const download = page.waitForEvent('download');
  await note.getByRole('button', { name: 'Download saved notes' }).click();
  const stream = await (await download).createReadStream();
  let exported = '';
  for await (const bytes of stream) exported += String(bytes);
  expect(exported).toContain('Page 2\nUpdated note');
  await closeReader();
  await record.getByLabel('Replace PDF').setInputFiles(replacement);
  await expect(record.getByLabel('Replace PDF')).toBeEnabled();
  await openPageNote();
  await expect(field).toHaveValue('');
  await closeReader();
  await record.getByLabel('Replace PDF').setInputFiles(original);
  await expect(record.getByLabel('Replace PDF')).toBeEnabled();
  await openPageNote();
  await expect(field).toHaveValue('Updated note');
  await note.getByRole('button', { name: 'Delete page note' }).click();
  await note.getByRole('button', { name: 'Delete note', exact: true }).click();
  await expect(note.getByRole('status')).toHaveText('Page note deleted.');
  await closeReader();
  await openPageNote();
  await expect(field).toHaveValue('');
});
