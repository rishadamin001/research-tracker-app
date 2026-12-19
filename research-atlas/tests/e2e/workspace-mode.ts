import type { Page } from '@playwright/test';
import { isMobileLayout } from '../mobile-controls';

export function activeMode(page: Page) {
  return page.locator('.workspace-header-actions [data-tour="workspace-mode"]');
}

export async function setWorkspaceMode(page: Page, mode: 'guided' | 'expert', skipSetup = true) {
  const closeNavigation = page.getByRole('button', { name: 'Close navigation', exact: true });
  if (await closeNavigation.isVisible()) await closeNavigation.click();
  if (isMobileLayout(page)) {
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.getByRole('button', { name: /^(More|আরও)$/ }).click();
    await page.getByRole('dialog', { name: /^(More|আরও)$/ }).locator('[data-tour="workspace-mode"]').click();
  } else await activeMode(page).click();
  await page.getByRole('dialog', { name: /^(Choose a workspace|কাজের ধরন বেছে নিন)$/ })
    .getByRole('button', { name: mode === 'expert' ? 'Focus Studio' : 'Guided Explorer', exact: true }).click();
  if (mode === 'expert' && skipSetup) {
    const skip = page.getByRole('button', { name: 'Skip for now', exact: true });
    if (await skip.isVisible()) await skip.click();
  }
}
