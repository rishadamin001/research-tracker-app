import { expect, test, type Locator } from '@playwright/test';

async function renderedControl(control: Locator) {
  await expect(control).toBeVisible();
  expect(await control.evaluate(element => {
    const style = getComputedStyle(element);
    return { bordered: style.borderTopStyle === 'solid' && parseFloat(style.borderTopWidth) > 0,
      touchHeight: element.getBoundingClientRect().height >= 43.9 };
  })).toEqual({ bordered: true, touchHeight: true });
}

test('project actions and navigation stay recognizable at supported widths', async ({ page }) => {
  await page.goto('./#roadmap');
  const create = page.getByRole('button', { name: 'Start a project', exact: true });
  const guide = page.getByRole('button', { name: 'Try the guided question builder' });
  await renderedControl(create);
  await renderedControl(guide);
  await create.click();
  await page.getByRole('button',{name:/^Set up manually/}).click();
  await page.getByLabel('Working title').fill('Control verification project');
  await page.getByRole('button', { name: 'Create project', exact: true }).click();
  const workspace = page.getByRole('navigation', { name: 'Project workspace' });
  const tools = page.getByRole('navigation', { name: 'Current project tools' });
  const question = workspace.getByRole('button', { name: 'Question', exact: true });
  const literature = workspace.getByRole('button', { name: 'Literature', exact: true });
  const context = tools.getByRole('button', { name: 'Project context', exact: true });
  await expect(question).toHaveAttribute('aria-current', 'page');
  await expect(context).toHaveAttribute('aria-current', 'page');
  for (const width of [320, 390, 768, 834, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await renderedControl(literature);
    await renderedControl(context);
    expect(await workspace.evaluate(nav => nav.scrollWidth <= nav.clientWidth + 1), `primary tabs at ${width}px`).toBe(true);
    expect(await tools.evaluate(nav => nav.scrollWidth <= nav.clientWidth + 1), `project tools at ${width}px`).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `page at ${width}px`).toBe(true);
  }
  await expect(question).not.toHaveCSS('background-color', await literature.evaluate(el => getComputedStyle(el).backgroundColor));
  await context.focus();
  await page.keyboard.press('Tab');
  await expect(tools.getByRole('button', { name: 'Topic & feasibility' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#topic/);
});

test('manuscript formatting and Research Desk communicate their control states in dark mode', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('atlas-workspace-preferences', JSON.stringify({
    theme: 'dark', motion: 'off',
  })));
  await page.goto('./#roadmap');
  await page.getByRole('button', { name: 'Start a project', exact: true }).click();
  await page.getByRole('button',{name:/^Set up manually/}).click();
  await page.getByLabel('Working title').fill('Manuscript control verification');
  await page.getByRole('button', { name: 'Create project', exact: true }).click();
  await expect(page).toHaveURL(/#profile/);
  await page.goto('./#writing');
  await page.getByRole('button', { name: 'Start writing freely', exact: true }).click();
  await expect(page.locator('.journey-shell')).toHaveCSS('color-scheme', 'dark');
  const format = page.getByRole('group', { name: 'Manuscript formatting' });
  const bold = format.getByRole('button', { name: 'Bold', exact: true });
  const undo = format.getByRole('button', { name: 'Undo edit' });
  await renderedControl(bold);
  await expect(undo).toBeDisabled();
  const unpressed = await bold.evaluate(element => getComputedStyle(element).backgroundColor);
  await bold.click();
  await expect(bold).toHaveAttribute('aria-pressed', 'true');
  await expect(bold).not.toHaveCSS('background-color', unpressed);
  await page.getByRole('textbox', { name: 'Section draft', exact: true }).press('A');
  await expect(page.locator('.tiptap strong').first()).toHaveText(/a/i);
  await expect(undo).toBeEnabled();
  const desk = page.getByRole('button', { name: 'Research Desk', exact: true });
  if (await desk.getAttribute('aria-expanded') === 'false') await desk.click();
  const tools = page.getByRole('group', { name: 'Research Desk tools' });
  const sources = tools.getByRole('button', { name: 'Sources', exact: true });
  const findPapers = tools.getByRole('button', { name: 'Find papers', exact: true });
  await renderedControl(findPapers);
  await expect(sources).toHaveAttribute('aria-pressed', 'true');
  await expect(findPapers).not.toHaveCSS('background-color', await sources.evaluate(el => getComputedStyle(el).backgroundColor));
  await page.getByRole('button', { name: 'Open paper search', exact: true }).click();
  await expect(findPapers).toHaveAttribute('aria-pressed', 'true');
});
