import { expect, test } from '@playwright/test';
import { createProject, paperSchema } from '../../src/lib/model';
import { showBackups } from '../mobile-controls';
import { setWorkspaceMode } from './workspace-mode';

// Keep the OpenAlex fixture in control of requests, including on a PWA preview.
test.use({ serviceWorkers: 'block' });

test('a personalized manuscript keeps its outline, text and sources through preview and reload', async ({ page }, info) => {
  test.setTimeout(90_000);
  const capture = async (name: string) => {
    if (process.env.ATLAS_CAPTURE_MANUSCRIPT === '1') await page.screenshot({ path: info.outputPath(`${name}.png`) });
  };
  const project = createProject('Campus study spaces');
  project.topic = 'Library access';
  project.question = 'How do students use campus study spaces?';
  const timestamp = new Date().toISOString();
  project.papers = [paperSchema.parse({
    id: 'material-paper', title: 'Campus access source', authors: 'Example Author', year: 2024, doi: null,
    journal: 'Example Journal', url: 'https://example.org/', oa: null, source: 'RIS',
    evidenceClaims: [{ id: crypto.randomUUID(), claimType: 'finding', evidenceLevel: 'abstract', claimText: 'A recorded access pattern.',
      locator: 'Abstract', interpretation: '', uncertainty: '', createdAt: timestamp, reviewStatus: 'draft' }],
  })];
  project.notebookNotes = [{ id: crypto.randomUUID(), kind: 'interpretation', text: 'Check what access measures.',
    sources: [], createdAt: timestamp, updatedAt: timestamp }];
  await page.route('https://api.openalex.org/works?**', route => route.fulfill({ json: {
    meta: { count: 1 }, results: [{ id: 'https://openalex.org/W482', display_name: 'Campus libraries and access', doi: null,
      publication_year: 2025, cited_by_count: 4, authorships: [{ author: { display_name: 'Ada Example' } }] }],
  } }));
  await page.goto('./#projects', { waitUntil: 'domcontentloaded' });
  await showBackups(page);
  await page.getByLabel('Import backup', { exact: true }).setInputFiles({
    name: 'manuscript-studio.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ schemaVersion: 1, exportedAt: new Date().toISOString(), projects: [project] })),
  });
  await page.getByRole('button', { name: 'Import as new copies' }).click();
  await page.getByRole('heading', { name: 'Campus study spaces (imported)' }).waitFor();
  await page.goto('./#writing', { waitUntil: 'domcontentloaded' });
  const tour = page.getByRole('complementary', { name: 'Manuscript Studio walkthrough' });
  const toolbarHelp = page.getByRole('button', { name: 'Section walkthrough', exact: true });
  await toolbarHelp.or(tour.getByRole('button', { name: 'Show me how on this page' })).click();
  await expect(page.locator('.tour-target-ring')).toBeVisible();
  await capture('walkthrough');
  await page.getByRole('button', { name: 'Skip tour', exact: true }).click();
  await page.getByRole('button', { name: 'Build a personalized manuscript' }).click();
  const setup = page.getByRole('dialog', { name: 'Personalize your manuscript' });
  await capture('journey-approach');
  await setup.getByRole('button', { name: 'Research proposal', exact: true }).click();
  await setup.getByRole('button', { name: 'Continue', exact: true }).click();
  await setup.getByRole('button', { name: 'Design a study', exact: true }).click();
  await setup.getByRole('button', { name: 'Save and exit' }).click();
  await page.getByRole('status', { name: 'Saved on this device' }).waitFor({ state: 'attached' });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Resume Writing Journey' }).click();
  await expect(setup.getByRole('button', { name: 'Design a study', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await setup.getByRole('button', { name: 'Continue', exact: true }).click();
  await setup.getByRole('button', { name: 'Planning', exact: true }).click();
  await setup.getByRole('button', { name: 'Continue', exact: true }).click();
  await setup.getByRole('button', { name: 'Conference paper', exact: true }).click();
  await setup.getByRole('button', { name: 'Continue', exact: true }).click();
  await setup.getByLabel('Manuscript title').fill('Mapping campus study spaces');
  await setup.getByLabel('Author information').fill('Ada Example');
  await setup.getByText('Review imported project context', { exact: true }).click();
  await expect(setup.getByLabel('Planning context for this manuscript')).toHaveValue(/How do students use campus study spaces/);
  await setup.getByText('Choose papers, evidence and notes', { exact: true }).click();
  await setup.getByRole('checkbox', { name: 'Campus access source', exact: true }).check();
  await setup.getByRole('checkbox', { name: /A recorded access pattern/ }).check();
  await setup.getByRole('checkbox', { name: 'Check what access measures.' }).check();
  await capture('setup');
  await setup.getByRole('button', { name: 'Preview outline' }).click();
  await expect(setup.getByLabel('Section 2 title')).toHaveValue('Background and research question');
  await setup.getByLabel('Section 2 title').fill('Campus background');
  await capture('editable-outline');
  await setup.getByRole('button', { name: 'Use this outline' }).click();
  const draft = page.getByRole('textbox', { name: 'Section draft' });
  await expect(draft).toHaveText('');
  await draft.fill('A clear research objective');
  await draft.press('ControlOrMeta+a');
  await expect.poll(() => page.evaluate(() => window.getSelection()?.toString().trim())).toBe('A clear research objective');
  await page.getByRole('button', { name: 'Bold', exact: true }).click();
  await expect(draft.locator('strong')).toHaveText('A clear research objective');
  await page.getByRole('button', { name: 'Undo edit' }).click();
  await expect(draft).toHaveText('A clear research objective');
  await expect(draft.locator('strong')).toHaveCount(0);
  await page.getByRole('button', { name: 'Redo edit' }).click();
  await expect(draft.locator('strong')).toHaveText('A clear research objective');
  await draft.press('ControlOrMeta+a');
  await expect.poll(() => page.evaluate(() => window.getSelection()?.toString().trim())).toBe('A clear research objective');
  await page.getByRole('button', { name: 'Italic', exact: true }).click();
  await expect(draft.locator('strong em, em strong')).toHaveText('A clear research objective');
  // Collapse the selection after formatting. End can scroll on macOS.
  await draft.press('ArrowRight');
  await expect.poll(() => page.evaluate(() => window.getSelection()?.isCollapsed)).toBe(true);
  await capture('workspace');
  await page.getByRole('button', { name: 'Writing guide', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Section writing guide' })).toContainText('Research gap');
  const mentor = page.getByRole('region', { name: 'Section writing guide' });
  await mentor.getByText('Review your selected writing materials').click();
  await expect(mentor.getByText('Check what access measures.')).toBeVisible();
  await expect(mentor.getByText(/A recorded access pattern/)).toBeVisible();
  await mentor.getByRole('button', { name: 'Research gap', exact: true }).click();
  await capture('guide');
  const desk = page.getByRole('complementary', { name: 'Research Desk' });
  await mentor.getByRole('button', { name: 'Find relevant examples' }).click();
  await expect(desk.getByRole('textbox', { name: 'Search literature' })).toHaveValue('Library access limitations');
  await desk.getByRole('button', { name: 'Search papers', exact: true }).click();
  await expect(desk.getByText('Search terms found in metadata: access')).toBeVisible();
  await capture('examples');
  await desk.getByRole('button', { name: 'Save paper', exact: true }).click();
  await desk.getByRole('button', { name: 'Use saved source', exact: true }).click();
  await expect(desk.getByLabel('Reference from this project')).toHaveValue(/W482/);
  await desk.getByRole('button', { name: 'Insert citation', exact: true }).click();
  await expect(draft).toHaveText('A clear research objective[1]');
  await expect(draft.locator('strong')).toHaveText('A clear research objective');
  await draft.getByRole('button', { name: 'Open citation [1]' }).click();
  await expect(page.getByRole('dialog', { name: 'Citation [1]' })).toContainText('Campus libraries and access');
  await capture('citation');
  await page.getByRole('button', {name: 'Close Citation [1]'}).click();
  await page.getByRole('status', { name: 'Saved on this device' }).waitFor({ state: 'attached' });
  await page.goto('./#overview');
  await setWorkspaceMode(page, 'expert');
  await page.goto('./#writing');
  await expect(draft).toHaveText('A clear research objective[1]');
  await page.goto('./#overview');
  await setWorkspaceMode(page, 'guided');
  await page.goto('./#writing');
  await expect(draft).toHaveText('A clear research objective[1]');
  await page.getByLabel('Word citation style').selectOption('apa');
  await page.getByRole('button', { name: 'Preview manuscript' }).click();
  const preview = page.getByRole('dialog', { name: 'Manuscript preview' });
  await expect(preview.getByRole('heading', { name: 'Mapping campus study spaces' })).toBeVisible();
  await expect(preview).toContainText('Campus libraries and access');
  await expect(preview.locator('strong em, em strong')).toHaveText('A clear research objective');
  await capture('preview');
  await page.keyboard.press('Escape');
  await page.getByRole('status', { name: 'Saved on this device' }).waitFor({ state: 'attached' });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Campus background', exact: true })).toBeVisible();
  await expect(draft).toHaveText('A clear research objective[1]');
  await expect(draft.locator('strong')).toHaveText('A clear research objective');
  await expect(page.getByLabel('Word citation style')).toHaveValue('apa');
  const outline = page.getByRole('button', { name: 'Outline', exact: true });
  if (await outline.getAttribute('aria-expanded') === 'false') await outline.click();
  await page.getByRole('navigation', { name: 'Manuscript sections' }).getByRole('button', { name: /Proposed methodology/ }).click();
  await draft.fill('Sampling procedure');
  await page.getByRole('button', { name: 'Heading', exact: true }).click();
  await expect(draft.getByRole('heading', { name: 'Sampling procedure' })).toBeVisible();
  await draft.press('End');
  await draft.press('Enter');
  await page.getByRole('button', { name: 'Bulleted list', exact: true }).click();
  await page.keyboard.insertText('Define recruitment criteria');
  await expect(draft.locator('ul li')).toHaveText('Define recruitment criteria');
  await page.getByRole('button', { name: 'Numbered list', exact: true }).click();
  await expect(draft.locator('ol li')).toHaveText('Define recruitment criteria');
  await draft.press('End');
  await draft.press('Enter');
  await draft.press('Enter');
  await page.getByRole('button', { name: 'Quotation', exact: true }).click();
  await page.keyboard.insertText('Recorded observation');
  await expect(draft.locator('blockquote')).toHaveText('Recorded observation');
  await page.getByRole('status', { name: 'Saved on this device' }).waitFor({ state: 'attached' });
  await page.getByRole('button', { name: 'Preview manuscript' }).click();
  await expect(preview.locator('blockquote')).toHaveText('Recorded observation');
  await expect(preview.locator('ol li')).toContainText('Define recruitment criteria');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
