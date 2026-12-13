import { test, expect } from '@playwright/test';
import { createProject } from '../../src/lib/model';
import { showBackups } from '../mobile-controls';

test('offline edits and saved versions survive resizing, reload and restore as a copy', async ({ page, context }, info) => {
  const project = createProject('Recovery study');
  project.writingStudio = { sections: [{ id: 'introduction', body: 'Original text' }], citations: [], evidenceLinks: [] };
  await page.goto('./#projects');
  const cached = process.env.ATLAS_OFFLINE_PREVIEW === '1';
  if (cached) await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await showBackups(page);
  await page.getByLabel('Import backup', { exact: true }).setInputFiles({
    name: 'draft.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ schemaVersion: 1, exportedAt: new Date().toISOString(), projects: [project] })),
  });
  await page.getByRole('button', { name: 'Import as new copies' }).click();
  await page.getByRole('heading', { name: 'Recovery study (imported)' }).waitFor();
  await page.goto('./#writing');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const draft = page.getByRole('textbox', { name: 'Section draft', exact: true });
  const panel = page.getByRole('dialog', { name: 'Manuscript versions' });
  await expect(draft).toHaveText('Original text');
  await context.setOffline(true);
  await button('Manuscript versions').click();
  await panel.getByLabel('Version name').fill('First draft');
  await button('Save version').click();
  await expect(panel.getByRole('status')).toContainText('Saved on this device · 1');
  await button('Close Manuscript versions').click();
  await draft.fill('Edited while offline');
  await button('Manuscript versions').click();
  await expect(panel.getByRole('status')).toContainText('Saved on this device · 1');
  if (!cached) await context.setOffline(false);
  await page.reload();
  await expect(draft).toHaveText('Edited while offline');
  await button('Manuscript versions').click();
  const original = page.viewportSize()!;
  for (const size of [original, { width: 667, height: 375 }, original]) {
    await page.setViewportSize(size);
    await expect(panel.locator('.version-change mark').first()).toHaveText('Original text');
    await expect(panel.locator('.version-change mark').last()).toHaveText('Edited while offline');
    expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await page.screenshot({ path: info.outputPath('versions-' + size.width + '.png') });
  }
  await button('Restore as new project').click();
  await expect(draft).toHaveText('Original text');
  await expect(page.locator('.manuscript-title')).toContainText('(restored)');
  await context.setOffline(false);
  await page.goto('./#projects');
  await expect(page.getByRole('heading', { name: 'Recovery study (imported)', exact: true })).toBeVisible();
});
