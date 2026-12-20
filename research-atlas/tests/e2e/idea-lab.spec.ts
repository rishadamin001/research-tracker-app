import { expectMissionProject, showHomeTools } from '../mobile-controls';
import { test, expect, type Page } from '@playwright/test';

const draftKey = 'atlas-idea-lab-v1';
const journeyKey = 'atlas-journey-v1';

async function openLab(page: Page) {
  await page.goto('./#overview');
  await showHomeTools(page);
  await page.getByRole('button', { name: /I have an idea/ }).click();
  return page.getByRole('dialog', { name: 'Atlas Idea Lab' });
}

async function toReview(page: Page) {
  const lab = await openLab(page);
  const next = lab.getByRole('button', { name: 'Continue', exact: true });
  await lab.getByRole('button', { name: /Education Student motivation/ }).click();
  await next.click();
  await lab.getByRole('button', { name: 'Learning technologies', exact: true }).click();
  await next.click();
  await lab.getByRole('button', { name: /Review existing research/ }).click();
  await next.click();
  await expect(lab.getByRole('button', { name: 'Recent research papers' })).toBeVisible();
  await expect(lab.getByRole('button', { name: 'Students', exact: true })).toHaveCount(0);
  await next.click();
  await expect(lab.getByRole('button', { name: /What kinds of evidence.*Learning technologies/ })).toBeVisible();
  await next.click();
  return lab;
}

test('a beginner can create one project without typing or contacting a search provider', async ({ page }) => {
  const searches: string[] = [];
  await page.route(/api\.crossref\.org|api\.openalex\.org|europepmc\.org/, route => {
    searches.push(route.request().url());
    return route.abort();
  });
  const lab = await toReview(page);
  await expect(lab.getByText('Provisional question', { exact: true }).first()).toBeVisible();
  await lab.getByRole('button', { name: 'Create my research project' }).click();
  await expect(page).toHaveURL(/#roadmap$/);
  await expectMissionProject(page, 'Map the evidence in Learning technologies');
  await expect.poll(() => page.evaluate(key => localStorage.getItem(key), draftKey)).toBeNull();
  expect(searches).toEqual([]);
  await page.reload();
  await expectMissionProject(page, 'Map the evidence in Learning technologies');
});

test('Escape restores focus and reloading resumes unfinished selections', async ({ page }) => {
  const lab = await openLab(page);
  await lab.getByRole('button', { name: /Computing & engineering/ }).click();
  await lab.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(lab.getByRole('heading', { name: /look at more closely/ })).toBeFocused();
  await lab.getByRole('button', { name: 'More topics' }).click();
  await lab.getByRole('button', { name: 'AI in education' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: /I have an idea/ })).toBeFocused();
  await page.reload();
  await page.getByRole('button', { name: /Continue shaping your idea/ }).click();
  await expect(lab.getByRole('textbox', { name: /enter your own topic/ })).toHaveValue('AI in education');
  await expect(lab.getByRole('button', { name: 'Continue', exact: true })).toBeEnabled();
  await page.evaluate(() => window.confirm = () => false);
  await lab.getByRole('button', { name: 'Start over' }).click();
  await expect(lab.getByRole('textbox', { name: /enter your own topic/ })).toHaveValue('AI in education');
  await page.evaluate(() => window.confirm = () => true);
  await lab.getByRole('button', { name: 'Start over' }).click();
  await expect(lab.getByRole('heading', { name: 'What are you curious about?' })).toBeVisible();
});

test('handoff resumes Journey at literature without replacing an existing Journey', async ({ page }) => {
  const lab = await toReview(page);
  await lab.getByRole('button', { name: 'Continue in Atlas Journey' }).click();
  await expect(page).toHaveURL(/#primer$/);
  const first = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), journeyKey);
  expect(first.step).toBe('papers');
  expect(first.answers.topic).toEqual(['Learning technologies']);
  expect(first.answers.question[0]).toContain('Learning technologies');
  const second = await toReview(page);
  await second.getByRole('button', { name: 'Open my existing Atlas Journey' }).click();
  await expect(page).toHaveURL(/#primer$/);
  const after = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), journeyKey);
  expect(after.transferId).toBe(first.transferId);
  expect(after.answers).toEqual(first.answers);
});

test('320 px with enlarged text and reduced motion remains operable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 650 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
    document.documentElement.style.fontSize = '125%';
  }));
  const lab = await openLab(page);
  const widths = await lab.evaluate(dialog => [dialog.scrollWidth, dialog.clientWidth]);
  expect(widths[0]).toBeLessThanOrEqual(widths[1]);
  await lab.getByRole('button', { name: 'Enter my own idea' }).click();
  await expect(page.getByRole('dialog', { name: 'Start a research project' })).toBeVisible();
});

test('approved keywords open Discover and an edited idea remains a draft', async ({ page }) => {
  await page.route(/api\.crossref\.org|api\.openalex\.org|europepmc\.org|semanticscholar\.org/, route => route.abort());
  const lab = await toReview(page);
  await lab.getByRole('button', { name: 'Edit title and question' }).click();
  await lab.getByRole('textbox', { name: 'Working title' }).fill('Private working title');
  await lab.getByRole('textbox', { name: 'Provisional question' }).fill('Private draft question?');
  await lab.getByRole('button', { name: 'Explore related papers' }).click();
  const keywords = lab.getByRole('textbox', { name: 'Search keywords' });
  await expect(keywords).toHaveValue('Learning technologies');
  await keywords.fill('classroom software');
  await lab.getByRole('button', { name: 'Search in Discover' }).click();
  await expect(page).toHaveURL(/#paper-search\?topic=classroom\+software$/);
  const draft = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), draftKey);
  expect(draft.title).toBe('Private working title');
  expect(draft.question).toBe('Private draft question?');
  await page.goBack();
  await page.getByRole('button', { name: /Continue shaping your idea/ }).click();
  await expect(lab.getByText('Private draft question?', { exact: true })).toBeVisible();
});
