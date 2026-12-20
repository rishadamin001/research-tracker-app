import { expectMissionProject } from '../mobile-controls';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { setWorkspaceMode } from './workspace-mode';

test.use({ storageState: { cookies: [], origins: [] } });

async function finishWorkspaceSteps(page: Page, firstVisit = true) {
  const next = page.getByRole('button', { name: 'Next', exact: true });
  const steps = ['Your starting point', 'Choose how to start', 'Discover papers', 'Keep your sources', 'Do the research', 'Learn by doing', 'Explore where to publish'];
  for (const [index, title] of steps.entries()) {
    await expect(page.locator('.tour-coach').getByRole('heading', { name: title, exact: true })).toBeFocused();
    if (firstVisit && index === 1) {
      const ring = page.locator('.tour-target-ring');
      const paths = page.locator('[data-tour="home-paths"]');
      await expect(ring).toBeVisible();
      await expect.poll(async () => {
        const [highlight, target] = await Promise.all([ring.boundingBox(), paths.boundingBox()]);
        return !!highlight && !!target && Math.abs(highlight.x - target.x) <= 4 && highlight.width >= target.width - 4;
      }).toBe(true);
    }
    await next.click();
  }
  const completion = page.getByRole('dialog', { name: 'Ready to begin your research?' });
  await expect(completion).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(1);
  return completion;
}

async function startFreshTour(page: Page) {
  await page.goto('./#overview');
  await page.getByRole('dialog', { name: 'Welcome to Research Atlas' })
    .getByRole('button', { name: 'Start Tutorial' }).click();
  return finishWorkspaceSteps(page);
}

test('first visit opens the existing guided Journey from the completion screen', async ({ page }) => {
  const completion = await startFreshTour(page);
  const { violations } = await new AxeBuilder({ page }).include('.tour-coach').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations.flatMap(({ id, nodes }) => nodes.map(({ target, failureSummary }) => ({ id, target, failureSummary })))).toEqual([]);
  await completion.getByRole('button', { name: /^Start guided research/ }).click();
  await expect(page).toHaveURL(/#primer$/);
  await expect(page.getByRole('heading', { name: 'What are you curious about?' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('first visit can open Idea Lab and create a project without typing', async ({ page }) => {
  const completion = await startFreshTour(page);
  await completion.getByRole('button', { name: 'Shape my idea' }).click();
  const lab = page.getByRole('dialog', { name: 'Atlas Idea Lab' });
  await expect(lab.getByRole('heading', { name: 'What are you curious about?' })).toBeFocused();
  await expect(page.getByRole('dialog')).toHaveCount(1);
  const next = lab.getByRole('button', { name: 'Continue', exact: true });
  await lab.getByRole('button', { name: /Education Student motivation/ }).click();
  await next.click();
  await lab.getByRole('button', { name: 'Learning technologies', exact: true }).click();
  await next.click();
  await lab.getByRole('button', { name: /Review existing research/ }).click();
  await next.click();
  await next.click();
  await next.click();
  await lab.getByRole('button', { name: 'Create my research project' }).click();
  await expectMissionProject(page, 'Map the evidence in Learning technologies');
});

test('Preferences replay can resume Idea Lab and keeps an existing Journey and Focus mode', async ({ page }) => {
  await page.goto('./#overview');
  await page.getByRole('button', { name: 'Explore Freely' }).click();
  await setWorkspaceMode(page, 'expert');
  const existing = await page.evaluate(() => {
    const draft = { step: 'topic', answers: { interest: ['Education'] }, papers: [], searches: [], transferId: crypto.randomUUID() };
    localStorage.setItem('atlas-journey-v1', JSON.stringify(draft));
    localStorage.setItem('atlas-idea-lab-v1', JSON.stringify({
      step: 'Topic', subject: 'Education', topic: 'Peer learning', intent: 'unsure',
      context: '', direction: 0, title: '', question: '', guidance: '',
    }));
    return draft;
  });
  await page.goto('./#preferences');
  await page.reload();
  await page.getByRole('button', { name: 'Replay workspace tour' }).click();
  const completion = await finishWorkspaceSteps(page, false);
  await completion.getByRole('button', { name: 'Shape my idea' }).click();
  const lab = page.getByRole('dialog', { name: 'Atlas Idea Lab' });
  await expect(page).toHaveURL(/#overview$/);
  await expect(lab.getByRole('textbox', { name: /enter your own topic/ })).toHaveValue('Peer learning');
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await lab.getByRole('button', { name: 'Close Atlas Idea Lab' }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('atlas-journey-v1')!))).toEqual(existing);
  await page.getByRole('button', { name: /^New Research Project/ }).click();
  await expect(page.getByRole('dialog', { name: 'Start a research project' })).toBeVisible();
});
