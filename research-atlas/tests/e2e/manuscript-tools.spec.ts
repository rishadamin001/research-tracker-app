import { showHomeTools, showResearchDesk } from '../mobile-controls';
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { version } from '../../package.json';

test('Home opens an isolated practice or a project, then tables and grouped citations survive Word export and reload', async ({ page }, info) => {
  test.setTimeout(120_000);
  const capture = async (name: string) => {
    if (process.env.ATLAS_CAPTURE_MANUSCRIPT === '1') await page.screenshot({ path: info.outputPath(name + '.png') });
  };
  const query = 'student library access';
  await page.route('https://api.openalex.org/works?**', route => route.fulfill({ status: 429, headers: { 'Retry-After': '45' } }));
  await page.route('https://api.crossref.org/works?**', route => route.fulfill({ json: { message: { 'total-results': 2, items: [
    { DOI: '10.1234/studio-east', title: ['Library study east'], type: 'journal-article', author: [{ family: 'Rivera', given: 'Mary' }], published: { 'date-parts': [[2020]] }, 'container-title': ['Academic studies'] },
    { DOI: '10.1234/studio-west', title: ['Library study west'], type: 'journal-article', author: [{ family: 'Chen', given: 'Li' }], published: { 'date-parts': [[2021]] }, 'container-title': ['Academic studies'] },
  ] } } }));
  await page.goto('./#overview', { waitUntil: 'domcontentloaded' });
  if (process.env.ATLAS_EXPECTED_BUILD) {
    await expect(page.locator('meta[name="atlas-build-commit"]')).toHaveAttribute('content', process.env.ATLAS_EXPECTED_BUILD);
    await expect(page.locator('meta[name="atlas-build-version"]')).toHaveAttribute('content', version);
  }
  await showHomeTools(page);
  await capture('home-entry');
  const home = page.getByRole('button', { name: /^(?:Start writing in|Open) Manuscript Studio$/ });
  await home.click();
  await page.getByRole('button', { name: 'Try a private demo' }).click();
  const practice = page.getByRole('dialog', { name: 'Practice in Manuscript Studio' });
  await practice.getByRole('textbox', { name: 'Practice draft' }).fill('Practice only.');
  await practice.getByRole('button', { name: 'Close Practice in Manuscript Studio' }).click();
  await home.click();
  await expect(page.getByLabel('Choose a saved project')).toHaveCount(0);
  await page.getByRole('button', { name: 'Create a project', exact: true }).click();
  await page.getByLabel('Working title').fill('Library access research');
  await page.getByRole('button', { name: 'Create project', exact: true }).click();
  await expect(page).toHaveURL(/#writing$/);
  await page.getByRole('button', { name: 'Build a personalized manuscript' }).click();
  const journey = page.getByRole('dialog', { name: 'Personalize your manuscript' });
  await journey.getByRole('button', { name: 'Literature review', exact: true }).click();
  await capture('fresh-journey');
  await journey.getByRole('button', { name: 'Continue', exact: true }).click();
  await journey.getByRole('button', { name: 'Organize themes', exact: true }).click();
  await journey.getByRole('button', { name: 'Continue', exact: true }).click();
  await journey.getByRole('button', { name: 'Skip', exact: true }).click();
  await journey.getByRole('button', { name: 'Skip', exact: true }).click();
  await journey.getByRole('button', { name: 'Preview outline' }).click();
  await journey.getByLabel('Section 2 title').fill('Library access background');
  await capture('fresh-outline');
  await journey.getByRole('button', { name: 'Use this outline' }).click();

  const draft = page.getByRole('textbox', { name: 'Section draft', exact: true });
  await draft.fill('QA regression: Campus study spaces.');
  await expect(page.locator('.manuscript-status')).toContainText(/^5 words/);
  await draft.press('Enter');
  await draft.press('/');
  const commands = page.getByRole('dialog', { name: 'Writing commands' });
  await commands.getByLabel('Find a command').fill('table');
  await commands.getByRole('button', { name: /Insert a table/ }).click();
  const table = draft.locator('table');
  await expect(table).toBeVisible();
  await expect(page.locator('.manuscript-status')).toContainText(/^5 words/);
  await table.locator('th').first().click();
  await page.keyboard.insertText('Campus');
  await table.locator('th').nth(1).click();
  await page.keyboard.insertText('Visits');
  await table.locator('td').first().click();
  await page.keyboard.insertText('East');
  await table.locator('td').nth(1).click();
  await page.keyboard.insertText('17');
  await expect(page.locator('.manuscript-status')).toContainText(/^9 words/);
  await page.getByRole('button', { name: 'Add row', exact: true }).click();
  await expect(table.locator('tr')).toHaveCount(4);
  await table.locator('th').nth(1).click();
  await page.getByLabel('Column alignment').selectOption('right');
  await expect(table.locator('th').nth(1)).toHaveAttribute('data-cell-align', 'right');
  await capture('visual-table');
  await page.getByRole('button', { name: 'Table caption', exact: true }).click();
  await expect.poll(() => draft.evaluate(() => {
    const anchor = window.getSelection()?.anchorNode;
    return (anchor instanceof Element ? anchor : anchor?.parentElement)?.closest('p')?.textContent?.trim();
  })).toBe('Table 1.');
  await page.keyboard.insertText('Visits recorded');
  await expect(draft).toContainText('Table 1. Visits recorded');
  await table.locator('td').first().click();
  await page.getByRole('button', { name: 'Write after table', exact: true }).click();
  await page.keyboard.insertText('Related studies ');

  await showResearchDesk(page);
  const desk = page.getByRole('complementary', { name: 'Research Desk' });
  await desk.getByRole('button', { name: 'Guide', exact: true }).click();
  await capture('fresh-mentor');
  await desk.getByRole('button', { name: 'Find relevant examples' }).click();
  await desk.getByRole('textbox', { name: 'Search literature' }).fill(query);
  await desk.getByRole('button', { name: 'Search papers', exact: true }).click();
  await desk.getByRole('button', { name: 'Search Crossref instead' }).click();
  await desk.getByRole('button', { name: 'Save paper', exact: true }).first().click();
  await desk.getByRole('button', { name: 'Save paper', exact: true }).first().click();
  await desk.getByRole('button', { name: 'Sources', exact: true }).click();
  await desk.getByRole('button', { name: 'Build a citation group' }).click();
  const builder = page.getByRole('dialog', { name: 'Build a citation group' });
  await builder.getByRole('button', { name: 'Library study east' }).click();
  await builder.getByRole('button', { name: 'Library study west' }).click();
  await builder.getByLabel('Locator (optional)').first().fill('4');
  await builder.getByLabel('Locator type').nth(1).selectOption('section');
  await builder.getByLabel('Locator (optional)').nth(1).fill('Methods');
  await capture('citation-group');
  await builder.getByRole('button', { name: 'Insert citation group' }).click();
  await draft.getByRole('button', { name: 'Open citation [1, p. 4; 2, § Methods]' }).click();
  const inspected = page.getByRole('dialog', { name: 'Citation [1, p. 4; 2, § Methods]' });
  await expect(inspected).toContainText('Library study east');
  await expect(inspected).toContainText('Library study west');
  await inspected.getByRole('button', { name: 'Edit citation' }).click();
  const editing = page.getByRole('dialog', { name: 'Edit citation group' });
  await editing.getByLabel('Locator (optional)').first().fill('8');
  await editing.getByRole('button', { name: 'Save citation group' }).click();
  await expect(draft.getByRole('button', { name: 'Open citation [1, p. 8; 2, § Methods]' })).toBeVisible();

  await page.getByLabel('Word citation style').selectOption('apa');
  await page.getByRole('button', { name: 'Preview manuscript' }).click();
  const preview = page.getByRole('dialog', { name: 'Manuscript preview' });
  await expect(preview.locator('table')).toContainText('17');
  await expect(preview).toContainText(/Rivera, 2020.*8/);
  await expect(preview).toContainText(/Chen, 2021.*Methods/);
  await capture('formatted-preview');
  await page.keyboard.press('Escape');
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export DOCX draft' }).click();
  const bytes = await readFile((await (await downloaded).path())!);
  expect(bytes.includes(Buffer.from('<w:tbl>'))).toBe(true);
  expect(bytes.includes(Buffer.from('Visits recorded'))).toBe(true);
  expect(bytes.includes(Buffer.from('Rivera, 2020'))).toBe(true);
  await page.getByRole('status', { name: 'Saved on this device' }).waitFor({ state: 'attached' });
  await page.reload();
  await expect(draft.locator('table tr')).toHaveCount(4);
  await expect(draft.getByRole('button', { name: 'Open citation [1, p. 8; 2, § Methods]' })).toBeVisible();
  await page.context().setOffline(true);
  try {
    await draft.locator('td').last().click();
    await page.keyboard.insertText('Offline note');
    await expect(draft.locator('td').last()).toHaveText('Offline note');
    await page.getByRole('status', { name: 'Saved on this device' }).waitFor({ state: 'attached' });
  } finally {
    await page.context().setOffline(false);
  }
  await page.reload();
  await expect(draft.locator('td').last()).toHaveText('Offline note');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  if (process.env.ATLAS_CAPTURE_MANUSCRIPT === '1') {
    await page.goto('./#preferences');
    await page.getByLabel('Color theme').selectOption('dark');
    await page.goto('./#writing');
    await expect(draft.locator('table tr')).toHaveCount(4);
    await capture('dark-workspace');
  }
});
