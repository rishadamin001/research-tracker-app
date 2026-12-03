import type { Page } from '@playwright/test';

export function activeMode(page: Page) {
  return page.locator('[data-tour="workspace-mode"]');
}

export async function setWorkspaceMode(page: Page, mode: 'guided' | 'expert') {
  const closeNavigation = page.getByRole('button', { name: 'Close navigation', exact: true });
  if (await closeNavigation.isVisible()) await closeNavigation.click();
  await activeMode(page).click();
  await page.getByRole('dialog', { name: 'Choose a workspace' })
    .getByRole('button', { name: mode === 'expert' ? 'Focus Studio' : 'Guided Explorer', exact: true }).click();
}
