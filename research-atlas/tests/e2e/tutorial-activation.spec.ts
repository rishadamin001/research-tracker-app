import { isMobileLayout } from '../mobile-controls';

import { expect, test } from '@playwright/test';
import { createProject } from '../../src/lib/model';
import { setWorkspaceMode } from './workspace-mode';

test.use({ storageState: { cookies: [], origins: [] } });

test('a returning Focus user can activate Guided Explorer, skip invitations and replay without losing research', async ({ page }) => {
  test.setTimeout(60_000);
  const go = (route: string) => page.goto('/#' + route, { waitUntil: 'domcontentloaded' });
  const reload = () => page.reload({ waitUntil: 'domcontentloaded' });

  await go('projects');
  const project = createProject('Returning research project');
  await showBackups(page);
  await page.getByLabel('Import backup', { exact: true }).setInputFiles({
    name: 'returning-project.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ schemaVersion: 1, exportedAt: new Date().toISOString(), projects: [project] })),
  });
  await page.getByRole('button', { name: 'Import as new copies', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Saved on this device' })).toBeAttached();
  await page.evaluate(() => {
    const skipped = JSON.stringify({ status: 'skipped', step: 0 });
    localStorage.setItem('atlas-onboarding-v2', skipped);
    localStorage.setItem('atlas-onboarding-v2:library', skipped);
    localStorage.setItem('atlas-practice-progress-v1', JSON.stringify({ fixture: { reflection: 'Keep this lesson', mastered: true } }));
  });
  await setWorkspaceMode(page, 'expert');
  await go('overview');
  await expect(page.getByText('Focus Studio tools', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: 'Welcome to Research Atlas' })).toHaveCount(0);
  await expect(page.getByText('Get to know Home', { exact: true })).toHaveCount(0);
  await go('preferences');
  await page.getByText('Focus Studio tools', { exact: true }).click();
  await expect(page.getByText('Smart Collections', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Find an action' }).click();
  await expect(page.getByRole('dialog', { name: 'Atlas Command Center' })).toBeVisible();
  await page.keyboard.press('Escape');
  await go('paper-search');
  await expect(page.getByRole('button', { name: 'Show me how on this page' })).toHaveCount(0);
  await expect(page.getByText('Get to know Discover', { exact: true })).toHaveCount(0);
  await setWorkspaceMode(page, 'guided');
  const welcome = page.getByRole('dialog', { name: 'Welcome to Research Atlas' });
  await expect(welcome.getByRole('button', { name: 'Start Tutorial' })).toBeFocused();
  await expect(welcome.getByRole('button', { name: 'Skip', exact: true })).toBeVisible();
  await welcome.getByRole('button', { name: 'Explore Freely' }).click();
  await expect(page).toHaveURL(/#paper-search$/);
  const invitation = page.getByRole('complementary', { name: 'Discover walkthrough' });
  await expect(invitation.getByText('Get to know Discover')).toBeVisible();
  await invitation.getByRole('button', { name: 'Show me how on this page' }).click();
  const coach = page.locator('.tour-coach');
  await expect(coach.getByRole('heading', { name: 'Search for papers' })).toBeFocused();
  await expect(page.locator('.tour-target-ring')).toBeVisible();
  await expect(page.locator('.tour-pointer')).toBeVisible();
  await coach.getByRole('button', { name: 'Next', exact: true }).click();
  await coach.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(coach.getByRole('heading', { name: 'Search for papers' })).toBeFocused();
  await coach.getByRole('button', { name: 'Skip tour' }).click();
  await reload();
  await expect(invitation.getByText('Get to know Discover')).toHaveCount(0);
  await go('library');
  await expect(page.getByRole('button', { name: 'Show me how on this page' })).toBeVisible();
  await expect(page.getByText('Get to know Library')).toHaveCount(0);
  await go('preferences');
  await page.getByRole('button', { name: 'Replay All Tutorials', exact: true }).click();
  await expect(page.getByText('Tutorial progress reset.', { exact: false })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('atlas-practice-progress-v1') ?? '{}')))
    .toEqual({ fixture: { reflection: 'Keep this lesson', mastered: true } });
  await go('library');
  await expect(page.getByText('Get to know Library')).toBeVisible();
  await page.getByRole('button', { name: 'Skip this walkthrough' }).click();
  await reload();
  await expect(page.getByText('Get to know Library')).toHaveCount(0);
  await go('overview');
  await welcome.getByRole('button', { name: 'Skip', exact: true }).click();
  await reload();
  const homeTutorial = page.getByRole('button', { name: isMobileLayout(page) ? 'Section walkthrough' : 'Home tutorial', exact: true });
  await expect(homeTutorial).toBeVisible();
  await homeTutorial.click();
  await expect(page.getByRole('dialog', { name: 'Choose a starting point' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(homeTutorial).toBeFocused();
  await expect(welcome).toHaveCount(0);
  await go('projects');
  await expect(page.getByRole('heading', { name: 'Returning research project (imported)', exact: true })).toBeVisible();
});
import { showBackups } from '../mobile-controls';
