import { expect, test, type Page } from '@playwright/test';
import { createProject, paperSchema, type Project } from '../../src/lib/model';
import { showBackups } from '../mobile-controls';

async function loadProject(page: Page, project: Project) {
  await page.goto('./#projects');
  await showBackups(page);
  await page.getByLabel('Import backup', { exact: true }).setInputFiles({
    name: 'legacy-project.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ schemaVersion: 1, exportedAt: new Date().toISOString(), projects: [project] })),
  });
  await page.getByRole('button', { name: 'Import as new copies', exact: true }).click();
  await page.getByRole('heading', { name: project.title + ' (imported)', exact: true }).waitFor();
}

const first = 'Travel barriers appeared in the interviews.';
const second = 'Evening access was unaffected in the recorded cases.';
function source(index: number, text: string) {
  return paperSchema.parse({
    id: 'source-' + index, title: 'Study ' + index, authors: 'Example researcher', year: 2024, journal: 'Journal',
    decision: 'include', url: 'https://example.org/study', source: 'RIS', doi: null, oa: null,
    evidenceClaims: [{ id: crypto.randomUUID(), claimType: 'finding', evidenceLevel: 'full_text', claimText: text,
      locator: 'Page 8', interpretation: '', uncertainty: '', createdAt: new Date().toISOString(), reviewStatus: 'reviewed' }],
  });
}

test('empty notebook and zero or one source show useful actions without advanced inputs', async ({ page }) => {
  const project = createProject('Empty notebook');
  await loadProject(page, project);
  await page.goto('./#notebook');
  await expect(page.getByLabel('Find notebook entries')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Write an interpretation/ })).toBeVisible();
  await page.goto('./#extract');
  await expect(page.getByRole('heading', { name: 'Compare findings from your research' })).toBeVisible();
  await expect(page.getByLabel('Filter studies')).toHaveCount(0);
  const one = createProject('One reviewed source');
  one.papers = [source(1,first)];
  await loadProject(page, one);
  await page.goto('./#extract');
  await expect(page.getByRole('heading', { name: 'Compare findings from your research' })).toBeVisible();
  await expect(page.getByLabel('Filter studies')).toHaveCount(0);
});

test('reviewed gap evidence and an explicit disagreement preserve earlier records', async ({ page }, info) => {
  test.slow();
  const project = createProject('Evidence completion fixture');
  project.papers = [source(1,first),source(2,second)];
  project.gap = 'Historical scoped gap statement.';
  project.gapSearchLimits = 'Regional proceedings have yet to be checked.';
  project.contradictions = [{id:crypto.randomUUID(), sources:['source-1','source-2'], note:'Earlier documented disagreement.',resolved:false}];
  await loadProject(page, project);
  await page.goto('./#extract');
  const gap = page.locator('.gap-explorer');
  await expect(gap.getByRole('paragraph').filter({hasText:project.gap})).toBeVisible();
  await gap.getByRole('button', { name: 'Limited geographic coverage', exact: true }).click();
  await gap.getByLabel('Evidence role for ' + first, { exact: true }).selectOption('supports');
  await gap.getByLabel('Evidence role for ' + second, { exact: true }).selectOption('challenges');
  await expect(gap.getByRole('paragraph').filter({ hasText: /Possible gap to investigate/ })).toContainText(first);
  page.once('dialog', dialog => dialog.dismiss());
  await gap.getByRole('button', { name: 'Save provisional gap', exact: true }).click();
  await expect(gap.getByRole('paragraph').filter({hasText:project.gap})).toBeVisible();
  page.once('dialog', dialog => dialog.accept());
  await gap.getByRole('button', { name: 'Save provisional gap', exact: true }).click();
  await gap.getByText(/^Review status ·/).click();
  await gap.getByLabel('Review state', { exact: true }).selectOption('human-reviewed candidate');
  const record = gap.getByRole('button', { name: 'Record review state', exact: true });
  await expect(record).toBeDisabled();
  await gap.getByRole('checkbox', { name: /I reviewed the linked evidence/ }).check();
  await record.click();
  await page.getByText(/Compare findings ·/).click();
  const comparison = page.locator('details.atlas-tools').filter({has:page.getByRole('heading', {name:'Compare findings from your research'})});
  await expect(comparison.getByText('Earlier documented disagreement.', { exact: true })).toBeVisible();
  await comparison.getByLabel('First paper', { exact: true }).selectOption('source-1');
  await comparison.getByLabel('Second paper', { exact: true }).selectOption('source-2');
  await expect(comparison.getByText(first, { exact: true })).toBeVisible();
  await comparison.getByRole('button', { name:'They appear different', exact:true }).click();
  await expect(comparison.getByRole('button', { name:'Record possible contradiction', exact:true })).toBeDisabled();
  await comparison.getByLabel('Describe the possible disagreement').fill('Check whether the studies covered the same hours.');
  await comparison.getByRole('button', { name:'Record possible contradiction', exact:true }).click();
  await expect(page.getByText('Saved on this device', { exact: true })).toBeAttached();
  await page.reload();
  await expect(gap.getByText('Review status · Human-reviewed candidate', { exact:true })).toBeVisible();
  await gap.getByText('Edit recorded gap and search limits', { exact:true }).click();
  await expect(gap.getByLabel('What has not been searched?')).toHaveValue(project.gapSearchLimits);
  await gap.getByText('Edit recorded gap and search limits', { exact:true }).click();
  if (process.env.ATLAS_CAPTURE_BEGINNER === '1') await gap.screenshot({ path: info.outputPath('public-gap.png') });
  await page.getByText(/Compare findings ·/).click();
  await expect(page.getByText('Earlier documented disagreement.', { exact:true })).toBeVisible();
  await expect(page.getByText('Check whether the studies covered the same hours.', { exact:true })).toBeVisible();
});

test('manuscript find and insertion tools open on request and retain comments', async ({ page }, info) => {
  test.slow();
  const project = createProject('Document secondary tools');
  project.writingStudio = { sections: [{id:'introduction',body:'Evening study spaces are the focus.'}], citations:[], evidenceLinks:[] };
  await loadProject(page, project);
  await page.goto('./#writing');
  const editor = page.getByRole('textbox', { name: 'Section draft' });
  await expect(editor).toContainText('Evening study spaces');
  const showOutline = page.getByRole('button', { name:'Outline', exact:true });
  if (await showOutline.getAttribute('aria-expanded') === 'false') await showOutline.click();
  await page.getByText('Find in manuscript', { exact:true }).click();
  const search = page.getByLabel('Find text in manuscript', { exact:true });
  await expect(search).toBeFocused();
  await search.fill('Evening study spaces');
  await page.locator('.manuscript-outline-search').getByRole('button', { name:'Introduction and research question', exact:true }).click();
  await editor.press('End');
  const tools = page.locator('details.atlas-tools').filter({has:page.getByText(/^Insert or comment/)});
  await tools.locator('summary').click();
  await expect(tools.getByRole('textbox')).toHaveCount(0);
  for (const [choice, field, value] of [
    ['Insert equation', 'Equation', 'y = x + 1'], ['Add figure caption', 'Figure caption', '1. Library hours'], ['Add table caption', 'Table caption', '1. Study visits'],
  ]) {
    await tools.getByRole('button', { name:choice, exact:true }).click();
    await tools.getByLabel(field, { exact:true }).fill(value);
    await tools.getByRole('button', { name:'Insert into manuscript', exact:true }).click();
    await expect(editor).toContainText(value);
  }
  await tools.getByRole('button', { name:'Add comment', exact:true }).click();
  await tools.getByLabel('Comment', { exact:true }).fill('Review the evening visit counts.');
  await tools.getByRole('button', { name:'Add section comment', exact:true }).click();
  await expect(tools.locator('summary')).toContainText('1 unresolved');
  await expect(page.getByText('Saved on this device', { exact:true })).toBeAttached();
  await page.reload();
  await tools.locator('summary').click();
  await expect(tools.getByText('Review the evening visit counts.', { exact:true })).toBeVisible();
  if (process.env.ATLAS_CAPTURE_BEGINNER === '1') await tools.screenshot({ path: info.outputPath('public-manuscript-tools.png') });
});
