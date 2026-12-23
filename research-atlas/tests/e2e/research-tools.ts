import { expect, type Page } from '@playwright/test';

export async function openResearchTools(page: Page) {
  // Project tools are now directly available. Wait for any import or edit to finish saving.
  await expect(page.getByRole('navigation', { name: 'Project workspace', exact: true })).toBeVisible();
  await expect(page.getByText('Saved on this device', { exact: true })).toBeAttached();
  await expect(page.getByRole('region', { name: 'Research Quest', exact: true })).toHaveCount(0);
}
