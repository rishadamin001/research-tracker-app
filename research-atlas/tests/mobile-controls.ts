import type { Page } from '@playwright/test';

export const isMobileLayout = (page: Page) => (page.viewportSize()?.width ?? 0) <= 760;

export async function openProjectDialog(page: Page) {
  if (isMobileLayout(page)) {
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.getByRole('button', { name: 'New', exact: true }).click();
  }
  await page.getByRole('button', { name: 'New project', exact: true }).click();
  const manual=page.getByRole('button',{name:/^Set up manually/});
  await manual.or(page.getByLabel('Working title',{exact:true})).first().waitFor();
  if(await manual.isVisible())await manual.click();
}

export async function startJourney(page: Page) {
  await page.getByRole('button', { name: /^I’m new to research/ }).click();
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

export async function showResearchTools(page: Page) {
  const tools=page.getByRole('button',{name:'Research tools',exact:true});
  const roadmap=page.getByRole('button',{name:'Resume step by step',exact:true});
  await tools.or(roadmap).waitFor();
  if(await tools.isVisible())await tools.click();
  await roadmap.waitFor();
}
