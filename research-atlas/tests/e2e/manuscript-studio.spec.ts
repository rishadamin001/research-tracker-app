import { expect, test } from '@playwright/test';
import { createProject } from '../../src/lib/model';
import { showBackups } from '../mobile-controls';

test('a personalized manuscript keeps its outline, text and sources through preview and reload', async ({ page }, info) => {
  test.setTimeout(90_000);
  const capture = async (name: string) => {
    if (process.env.ATLAS_CAPTURE_MANUSCRIPT === '1') await page.screenshot({ path: info.outputPath(`${name}.png`) });
  };
  const project = createProject('Campus study spaces');
  project.topic = 'Library access';
  project.question = 'How do students use campus study spaces?';
  await page.route('https://api.openalex.org/works?**', route => route.fulfill({ json: {
    meta: { count: 1 }, results: [{ id: 'https://openalex.org/W482', display_name: 'Campus libraries and access', doi: null,
      publication_year: 2025, cited_by_count: 4, authorships: [{ author: { display_name: 'Ada Example' } }] }],
  } }));
  await page.goto('/#projects', { waitUntil: 'domcontentloaded' });
  await showBackups(page);
  await page.getByLabel('Import backup', { exact: true }).setInputFiles({
    name: 'manuscript-studio.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ schemaVersion: 1, exportedAt: new Date().toISOString(), projects: [project] })),
  });
  await page.getByRole('button', { name: 'Import as new copies' }).click();
  await page.getByRole('heading', { name: 'Campus study spaces (imported)' }).waitFor();
  await page.goto('/#writing', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Build a personalized manuscript' }).click();
  const setup = page.getByRole('dialog', { name: 'Personalize your manuscript' });
  await setup.getByLabel('Manuscript title').fill('Mapping campus study spaces');
  await setup.getByLabel('Author information').fill('Ada Example');
  await setup.getByText('Review imported project context', { exact: true }).click();
  await expect(setup.getByLabel('Planning context for this manuscript')).toHaveValue(/How do students use campus study spaces/);
  await setup.getByRole('button', { name: 'Research proposal', exact: true }).click();
  await capture('setup');
  await setup.getByRole('button', { name: 'Preview outline' }).click();
  await expect(setup.getByLabel('Section 2 title')).toHaveValue('Background and research question');
  await setup.getByLabel('Section 2 title').fill('Campus background');
  await capture('editable-outline');
  await setup.getByRole('button', { name: 'Use this outline' }).click();
  const draft = page.getByRole('textbox', { name: 'Section draft' });
  await expect(draft).toHaveValue('');
  await draft.fill('A clear research objective');
  await draft.press('Home');
  await draft.press('Shift+End');
  await page.getByRole('button', { name: 'Bold', exact: true }).click();
  await expect(draft).toHaveValue('**A clear research objective**');
  await page.getByRole('button', { name: 'Undo edit' }).click();
  await expect(draft).toHaveValue('A clear research objective');
  await page.getByRole('button', { name: 'Redo edit' }).click();
  await expect(draft).toHaveValue('**A clear research objective**');
  await capture('workspace');
  await page.getByRole('button', { name: 'Writing guide', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Section writing guide' })).toContainText('Research gap');
  await capture('guide');
  const desk = page.getByRole('complementary', { name: 'Research Desk' });
  await desk.getByRole('button', { name: 'Find papers', exact: true }).click();
  await desk.getByRole('button', { name: 'Use project topic as keywords' }).click();
  await desk.getByRole('button', { name: 'Search papers', exact: true }).click();
  await desk.getByRole('button', { name: 'Save paper', exact: true }).click();
  await desk.getByRole('button', { name: 'Use saved source', exact: true }).click();
  await expect(desk.getByLabel('Reference from this project')).toHaveValue(/W482/);
  await draft.press('End');
  await desk.getByRole('button', { name: 'Insert citation', exact: true }).click();
  await expect(draft).toHaveValue('**A clear research objective**[1]');
  await capture('sources');
  await page.getByLabel('Word citation style').selectOption('apa');
  await page.getByRole('button', { name: 'Preview manuscript' }).click();
  const preview = page.getByRole('dialog', { name: 'Manuscript preview' });
  await expect(preview.getByRole('heading', { name: 'Mapping campus study spaces' })).toBeVisible();
  await expect(preview).toContainText('Campus libraries and access');
  await expect(preview.locator('strong')).toContainText('A clear research objective');
  await capture('preview');
  await page.keyboard.press('Escape');
  await page.getByRole('status', { name: 'Saved on this device' }).waitFor({ state: 'attached' });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Campus background', exact: true })).toBeVisible();
  await expect(draft).toHaveValue('**A clear research objective**[1]');
  await expect(page.getByLabel('Word citation style')).toHaveValue('apa');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
