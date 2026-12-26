import { showHomeTools } from '../mobile-controls';
import { expect, test } from '@playwright/test';

test('continuous editing and section focus share the saved manuscript', async ({ page }, info) => {
  await page.goto('./#overview');
  await showHomeTools(page);
  await page.getByRole('button', { name: 'Write a manuscript' }).click();
  await page.getByRole('button', { name: 'Create a project', exact: true }).click();
  await page.getByLabel('Working title').fill('Campus archives');
  await page.getByRole('button', { name: 'Create project', exact: true }).click();

  const canvas = page.locator('.manuscript-document');
  const introduction = canvas.locator('#draft-introduction [contenteditable=true]');
  const methods = canvas.locator('#draft-methods [contenteditable=true]');
  await expect(canvas.locator('[contenteditable=true]:visible')).toHaveCount(6);
  if (process.env.ATLAS_CAPTURE_MANUSCRIPT) await page.screenshot({ path: info.outputPath('empty.png') });
  await introduction.fill('We studied campus archive access.');
  await methods.fill('We compared two reading rooms.');
  await expect(canvas.locator('.manuscript-status')).toContainText('10 in manuscript');
  if (process.env.ATLAS_CAPTURE_MANUSCRIPT) await page.screenshot({ path: info.outputPath('continuous.png') });
  const focus = page.getByRole('button', { name: 'Section focus', exact: true });
  await focus.click();
  await expect(canvas.locator('[contenteditable=true]:visible')).toHaveCount(1);
  await expect(methods).toHaveText('We compared two reading rooms.');
  await methods.press('End');
  await methods.pressSequentially(' Both rooms were open.');
  await expect(methods).toHaveText('We compared two reading rooms. Both rooms were open.');
  if (process.env.ATLAS_CAPTURE_MANUSCRIPT) await page.screenshot({ path: info.outputPath('focused.png') });
  await focus.click();
  await expect(introduction).toHaveText('We studied campus archive access.');
  await expect(page.getByRole('status', { name: 'Saved on this device' })).toBeAttached();
  await page.reload();
  await expect(methods).toHaveText('We compared two reading rooms. Both rooms were open.');
  await expect(introduction).toHaveText('We studied campus archive access.');
});
