import { expect, type Page } from '@playwright/test';

export const isMobileLayout = (page: Page) => (page.viewportSize()?.width ?? 0) <= 760;

export function homeAction(page: Page) {
  return page.getByRole('region', { name: 'Choose a starting point' }).locator('.refined-feature');
}

export async function showHomeTools(page: Page) {
  const toggle = page.getByRole('button', { name: /^(Other ways to start|Explore other tools)$/ });
  if (await toggle.getAttribute('aria-expanded') === 'false') await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
}

export async function chooseHomeMenuItem(page: Page, name: string) {
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('dialog', { name: 'More', exact: true }).getByRole('button', { name, exact: true }).click();
}

export async function openProjectDialog(page: Page) {
  if (isMobileLayout(page)) {
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.getByRole('button', { name: 'New', exact: true }).click();
    await page.getByRole('dialog', { name: 'Start research' }).getByRole('button', { name: 'New project', exact: true }).click();
  } else {
    const header = page.locator('.journey-topbar');
    const create = header.getByRole('button', { name: 'New project', exact: true });
    const more = header.getByRole('button', { name: 'More', exact: true });
    await create.or(more).waitFor();
    if (await more.isVisible()) await chooseHomeMenuItem(page, 'New project');
    else await create.click();
  }
  const manual=page.getByRole('button',{name:/^Set up manually/});
  await manual.or(page.getByLabel('Working title',{exact:true})).first().waitFor();
  if(await manual.isVisible())await manual.click();
}

export async function startJourney(page: Page) {
  await page.getByRole('button', { name: /Start guided research/ }).click();
}

export async function journeyOptions(page: Page) {
  if (isMobileLayout(page)) await page.getByRole('button', { name: 'Journey options' }).click();
}

export async function showBackups(page: Page) {
  if (!isMobileLayout(page)) return;
  const panel = page.locator('details.project-backup');
  if (await panel.count() && await panel.getAttribute('open') === null) await panel.locator('summary').click();
}

export async function showResearchDesk(page: Page) {
  const toggle = page.getByRole('button', { name: 'Research Desk', exact: true });
  await toggle.waitFor();
  if (await toggle.getAttribute('aria-expanded') === 'false') await toggle.click();
}

export async function showRecovery(page: Page) {
  if (!isMobileLayout(page)) return;
  const panel = page.locator('details.project-recovery');
  if (await panel.getAttribute('open') === null) await panel.locator('summary').click();
}

export async function withSearchSettings(page: Page, action: () => Promise<unknown>) {
  const mobile = isMobileLayout(page);
  if (mobile) await page.getByRole('button', { name: /^Filters / }).click();
  await action();
  if (mobile) await page.getByRole('dialog', { name: 'Filters', exact: true }).getByRole('button', { name: 'Done' }).click();
}

export async function navigateWorkspace(page: Page, name: string) {
  if (isMobileLayout(page)) {
    const dock = page.getByRole('navigation', { name: 'Mobile navigation' });
    if (['Home', 'Discover', 'Library'].includes(name)) await dock.getByRole('button', { name, exact: true }).click();
    else {
      await dock.getByRole('button', { name: 'More' }).click();
      await page.getByRole('dialog', { name: 'More', exact: true }).getByRole('button', { name, exact: true }).click();
    }
    return;
  }
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name, exact: true }).click();
}
export async function openQuestionEditor(page: import('@playwright/test').Page) {
  const editor = page.getByLabel('Your research question', { exact: true });
  await editor.waitFor({ state: 'attached' });
  if (!await editor.isVisible()) {
    const step = page.getByRole('button', { name: 'Question wording', exact: true });
    if (await step.isVisible()) await step.click();
    await page.getByText(/^(Refine question · )?Edit wording manually$/).click();
  }
  return editor;
}

export async function deleteProjectFromList(page: Page, title: string) {
  const card = page.getByRole('article').filter({ has: page.getByRole('heading', { name: title, exact: true }) });
  await card.getByRole('button', { name: 'Project actions', exact: true }).click();
  await page.getByRole('dialog', { name: 'Project actions', exact: true })
    .getByRole('button', { name: 'Delete project…', exact: true }).click();
  const confirmation = page.getByRole('dialog', { name: 'Delete project?', exact: true });
  await expect(confirmation.getByRole('heading', { name: title, exact: true })).toBeVisible();
  await confirmation.getByRole('button', { name: 'Delete project', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Project deleted.' })).toBeVisible();
}

export async function expectMissionProject(page: Page, title: string) {
  const more = page.locator('.mp').getByRole('button', { name: 'More', exact: true });
  await more.click();
  const menu = page.getByRole('dialog', { name: 'More', exact: true });
  await expect(menu.getByRole('heading', { name: title, exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(more).toBeFocused();
}

export async function showResearchTools(page: Page) {
  const tools=page.getByRole('button',{name:'Research tools',exact:true});
  const roadmap=page.getByRole('button',{name:'Resume step by step',exact:true});
  const more = page.locator('.mp').getByRole('button', { name: 'More', exact: true });
  await more.or(roadmap).waitFor();
  if (await more.isVisible()) {
    await expect(page.locator('.mp-context').getByRole('status')).toHaveText('Saved on this device');
    await more.click();
  }
  await tools.or(roadmap).waitFor();
  if(await tools.isVisible())await tools.click();
  await roadmap.waitFor();
}
