import { expect, type Page } from '@playwright/test';

export async function openResearchTools(page: Page) {
  // A newly imported or changed project may still be saving. Its leave
  // confirmation must remain active until the actual write completes.
  const mission = page.getByRole('region', { name: 'Research Quest', exact: true });
  await expect(mission.locator('.mp-context').getByRole('status')).toHaveText('Saved on this device');
  await mission.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('dialog', { name: 'More', exact: true }).getByRole('button', { name: 'Research tools', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Resume step by step', exact: true })).toBeVisible();
}
