import { expect, test } from '@playwright/test';

test('legacy progress survives and Focus opens a retriable multiple-selection activity', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('atlas-practice-progress-v1')) localStorage.setItem('atlas-practice-progress-v1',
      JSON.stringify({ question: { reflection: 'Existing reflection', checkedOption: 1 } }));
  });
  await page.goto('/#guide');
  await page.getByLabel('Guidance mode', { exact: true }).selectOption('expert');
  await page.getByRole('button', { name: /Understand research/ }).click();
  await expect(page.getByRole('heading', { name: 'Try', exact: true })).toBeFocused();
  await page.getByText('Show hint', { exact: true }).press('Enter');
  await expect(page.getByText('Start with a question, gather evidence, and explain what the evidence can support.', { exact: true }).first()).toBeVisible();
  await page.getByRole('checkbox', { name: 'Write a specific question', exact: true }).check();
  await page.getByRole('button', { name: 'Exit lesson', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Exit this lesson?' })).toBeVisible();
  await page.getByRole('button', { name: 'Keep learning', exact: true }).click();
  await page.getByRole('button', { name: 'Check answer', exact: true }).click();
  await expect(page.locator('.practice-feedback')).toContainText('Reconsider this choice.');
  await page.getByRole('button', { name: 'Practice again', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Write a specific question', exact: true }).check();
  await page.getByRole('checkbox', { name: 'Decide what evidence could answer it', exact: true }).check();
  await page.getByRole('button', { name: 'Check answer', exact: true }).click();
  await expect(page.locator('.practice-feedback')).toContainText('That fits the question.');
  await page.reload();
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('atlas-practice-progress-v1')!));
  expect(stored.question.reflection).toBe('Existing reflection');
  expect(stored.research.checkedChoices).toEqual([0, 1]);
  expect(stored.research.mastered).toBe(true);
});

test('starter templates transfer edited wording into an uncommitted project draft', async ({ page }) => {
  await page.goto('/#primer');
  await page.getByRole('button', { name: 'Student housing', exact: true }).click();
  await page.getByRole('button', { name: 'Choose how to explore', exact: true }).click();
  await page.getByRole('button', { name: 'Draft before searching', exact: true }).click();
  await page.getByText('Build a question from a template', { exact: true }).click();
  await page.getByLabel('Research objective', { exact: true }).selectOption('explore');
  await page.getByRole('button', { name: 'Commuter students', exact: true }).click();
  await page.getByRole('button', { name: 'Use as editable draft', exact: true }).click();
  const draft = page.getByLabel('A question to explore (optional draft)', { exact: true });
  await expect(draft).toHaveValue(/How do commuter students describe their experiences with student housing/);
  await draft.fill('How do commuters describe student housing at this campus?');
  await page.getByRole('button', { name: 'Create project from this exploration', exact: true }).click();
  await expect(page).toHaveURL(/#roadmap$/);
  await page.goto('/#question');
  await page.getByLabel('Guidance mode', { exact: true }).selectOption('expert');
  await expect(page.getByLabel('Your research question', { exact: true })).toHaveValue('How do commuters describe student housing at this campus?');
});

test('a beginner can retry a practice question, revisit a saved explanation, and apply a lesson', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-10T09:00:00Z'));
  await page.goto('/#guide');
  const lessons = page.getByRole('list', { name: 'Practice lessons' });
  await expect(lessons.getByRole('button')).toHaveCount(9);
  await lessons.getByRole('button', { name: /Frame a research question/ }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).press('Enter');
  await page.getByText('See a worked example', { exact: true }).press('Enter');
  await expect(page.locator('.practice-scenario').getByText(/Interviews can describe reported barriers/)).toBeVisible();

  await page.getByRole('button', { name: 'Continue', exact: true }).press('Enter');
  const broad = page.getByRole('radio', { name: 'How can we fix education?' });
  await broad.press('Space');
  await page.getByRole('button', { name: 'Check answer', exact: true }).press('Enter');
  await expect(page.getByText(/This asks for a solution across all of education/)).toBeVisible();

  await page.getByRole('button', { name: 'Practice again', exact: true }).press('Enter');
  const bounded = page.getByRole('radio', { name: /What keeps first-year students/ });
  await bounded.press('Space');
  await page.getByRole('button', { name: 'Check answer', exact: true }).press('Enter');
  await expect(page.getByText(/This identifies a group, setting, and experience/)).toBeVisible();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('textbox', { name: 'Your explanation (optional)', exact: true }).fill('I could interview library users on my campus.');

  await page.clock.setFixedTime(new Date('2026-11-13T09:00:00Z'));
  await page.reload();
  await expect(page.getByText('Question Explorer', { exact: true })).toBeVisible();
  await lessons.getByRole('button', { name: /Frame a research question.*Ready to revisit/ }).click();
  await expect(bounded).not.toBeChecked();
  await page.getByRole('button', { name: 'Skip activity', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Your explanation (optional)', exact: true })).toHaveValue('I could interview library users on my campus.');
  await expect(page.getByText(/This identifies a group, setting, and experience/)).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await page.getByRole('button', { name: 'Back to Academy', exact: true }).press('Enter');
  await lessons.getByRole('button', { name: /Search the literature/ }).press('Enter');
  await page.getByRole('button', { name: 'Continue', exact: true }).press('Enter');
  await page.getByRole('button', { name: 'Continue', exact: true }).press('Enter');
  await page.getByRole('button', { name: 'Skip activity', exact: true }).press('Enter');
  await page.getByRole('button', { name: 'Run a paper search', exact: true }).press('Enter');
  await expect(page).toHaveURL(/#paper-search$/);
  await expect(page.getByRole('heading', { name: 'Paper search', exact: true })).toBeVisible();
});

test('each lesson offers a second discipline and a direct project practice with a self-check', async ({ page }) => {
  await page.goto('/#guide');
  await page.getByRole('button', { name: 'New project', exact: true }).click();
  await page.getByLabel('Working title').fill('Research practice fixture');
  await page.getByRole('button', { name: 'Create project', exact: true }).click();
  await expect(page.getByRole('list', { name: 'Practice lessons' })).toBeVisible();

  const lessons = [
    ['Frame a research question', 'Environmental science', 'Open my working question', 'question'],
    ['Search the literature', 'Computing', 'Run a paper search', 'paper-search'],
    ['Evaluate a source', 'Public health', 'Open screening criteria', 'screen'],
    ['Separate findings from interpretation', 'History', 'Record a located finding', 'extract'],
    ['Choose feasible methods', 'Engineering', 'Draft my methods plan', 'methods'],
    ['Write with evidence', 'Ecology', 'Open Writing Studio', 'writing'],
  ];
  for (const [title, discipline, label, target] of lessons) {
    if (!page.url().endsWith('#guide')) await page.goto('/#guide');
    await page.getByRole('list', { name: 'Practice lessons' }).getByRole('button', { name: title }).click();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    const exercise = page.getByRole('article', { name: title, exact: true });
    await exercise.getByText('See a worked example', { exact: true }).click();
    await expect(exercise.getByRole('heading', { name: discipline, exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByRole('button', { name: 'Skip activity', exact: true }).click();
    const application = exercise.getByRole('region', { name: 'Practice in your project', exact: true });
    await expect(application.getByText('Check your work', { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await application.getByRole('button', { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`#${target}$`));
    if (target === 'paper-search') {
      await expect(page.getByRole('heading', { name: 'Paper search', exact: true })).toBeVisible();
    } else {
      await expect(page.getByRole('navigation', { name: 'Project workspace', exact: true })).toBeVisible();
    }
  }
});
