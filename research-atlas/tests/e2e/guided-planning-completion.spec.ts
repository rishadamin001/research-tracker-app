import { expect, test } from '@playwright/test';
import { openProjectDialog, openQuestionEditor } from '../mobile-controls';

test('guided planning saves editable choices and keeps custom research text', async ({ page }) => {
  test.slow();
  await page.goto('/#overview');
  await openProjectDialog(page);
  await page.getByLabel('Working title').fill('Guided planning fixture');
  await page.getByRole('button', { name: 'Create project', exact: true }).click();
  await page.goto('/#profile');
  await page.getByText('Add project details (optional)', { exact: true }).click();
  await page.getByText('Enter institution or department', { exact: true }).click();
  await page.getByLabel('Institution or department').fill('Example department');
  await page.goto('/#topic');
  await page.getByText('Add a custom topic', { exact: true }).click();
  await page.getByLabel('Custom topic idea').fill('Library access and campus travel');
  await page.getByRole('button', { name: 'Add topic', exact: true }).click();
  await page.getByLabel('Subject for exploration').selectOption('Education');
  await page.getByRole('button', { name: 'Teaching methods', exact: true }).click();
  await page.getByRole('button', { name: 'Evidence on Teaching methods', exact: true }).click();
  await expect(page.getByRole('list', { name: 'Topic shortlist' })).toContainText('Library access and campus travel');
  await page.getByRole('checkbox', { name: 'Compare Library access and campus travel' }).check();
  await page.getByRole('checkbox', { name: 'Compare Evidence on Teaching methods' }).check();
  await page.getByLabel('Access to evidence for Library access and campus travel').selectOption('Needs investigation');
  await page.getByRole('button', { name: 'Add comparison to feasibility notes' }).click();
  await page.getByRole('button', { name: 'Use as working topic Library access and campus travel' }).click();

  await page.goto('/#methods');
  await page.getByText('Describe or edit your own unit', { exact: true }).click();
  await page.getByLabel('Unit of analysis').fill('Library visits logged after 6 p.m.');
  await page.getByRole('button', { name: /^People/ }).click();
  await expect(page.getByLabel('Unit of analysis')).toHaveValue('Library visits logged after 6 p.m.');
  await page.getByRole('button', { name: 'Access and resources', exact: true }).click();
  await page.getByRole('button', { name: 'Limited time', exact: true }).click();
  await page.getByLabel('Available duration or deadline (optional)').fill('Eight weeks');
  await page.getByRole('button', { name: 'Add to recorded constraints' }).click();
  await expect(page.getByRole('paragraph').filter({ hasText: 'Limited time — Eight weeks' })).toBeVisible();

  await page.goto('/#question');
  await page.getByRole('button', { name: 'Question wording', exact: true }).click();
  await expect(page.getByLabel('Your research question')).toBeHidden();
  await (await openQuestionEditor(page)).fill('How does travel time affect campus library visits?');
  await expect(page.getByLabel('Question preview')).toContainText('How does travel time');
  await page.getByRole('button', { name: 'Objectives and review', exact: true }).click();
  await page.getByRole('button', { name: /^Describe a pattern/ }).click();
  await page.getByRole('button', { name: /^Compare groups or cases/ }).click();
  await page.getByRole('button', { name: 'Move up objective 2', exact: true }).click();
  await expect(page.getByRole('list', { name: 'Recorded objectives' }).locator('li').first()).toContainText('Compare groups or cases');
  await page.getByText('Review whether you need a hypothesis', { exact: true }).click();
  await page.getByText('Write your own hypothesis', { exact: true }).click();
  await page.getByLabel('Hypothesis', { exact: true }).fill('Travel time may be associated with recorded visits.');
  await page.getByRole('button', { name: 'I’m not sure', exact: true }).click();
  await expect(page.getByLabel('Hypothesis', { exact: true })).toHaveValue('Travel time may be associated with recorded visits.');
  await expect(page.getByText('Saved on this device', { exact: true })).toBeAttached();
  await page.reload();
  await page.getByRole('button', { name: 'Objectives and review', exact: true }).click();
  await expect(page.getByRole('list', { name: 'Recorded objectives' })).toContainText('Compare groups or cases');
  await page.getByText(/Review whether you need a hypothesis/).click();
  await expect(page.getByRole('paragraph').filter({ hasText: 'Travel time may be associated with recorded visits.' })).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [320, 360, 390, 768, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});
