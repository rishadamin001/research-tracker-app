import { expect, test, type Page } from '@playwright/test';
import { isMobileLayout, openProjectDialog } from '../mobile-controls';

const targets = ['writing-outline', 'writing-format', 'writing-draft', 'writing-desk', 'writing-commands', 'writing-preview'];

async function geometry(page: Page, target: string) {
  return page.evaluate(id => {
    const control = document.querySelector<HTMLElement>('[data-tour="' + id + '"]')!;
    const ring = document.querySelector<HTMLElement>('.tour-target-ring')!;
    const coach = document.querySelector<HTMLElement>('.tour-coach')!;
    const b = control.getBoundingClientRect(), r = ring.getBoundingClientRect(), c = coach.getBoundingClientRect();
    const pointer = document.querySelector<HTMLElement>('.tour-pointer')!;
    const p = pointer.getBoundingClientRect();
    const viewport = visualViewport;
    const left = viewport?.offsetLeft ?? 0, top = viewport?.offsetTop ?? 0;
    const right = left + (viewport?.width ?? innerWidth), bottom = top + (viewport?.height ?? innerHeight);
    const bar = document.querySelector('.journey-topbar');
    const header = bar?.getBoundingClientRect();
    const safeTop = bar && header && header.top <= top && (!document.fullscreenElement || document.fullscreenElement.contains(bar))
      ? Math.max(top, header.bottom) : top;
    let visibleLeft = left, visibleTop = safeTop, visibleRight = right, visibleBottom = bottom;
    for (let parent = control.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
      const style = getComputedStyle(parent);
      const bounds = parent.getBoundingClientRect();
      if (style.overflowX !== 'visible') {
        visibleLeft = Math.max(visibleLeft, bounds.left);
        visibleRight = Math.min(visibleRight, bounds.right);
      }
      if (style.overflowY !== 'visible') {
        visibleTop = Math.max(visibleTop, bounds.top);
        visibleBottom = Math.min(visibleBottom, bounds.bottom);
      }
    }
    const rect = [Math.max(visibleLeft, b.left - 3), Math.max(visibleTop, b.top - 3),
      Math.min(visibleRight, b.right + 3), Math.min(visibleBottom, b.bottom + 3)];
    const error = Math.max(...[r.left, r.top, r.right, r.bottom].map((edge, index) => Math.abs(edge - rect[index])));
    const pointsAtTarget = { left: p.x > r.right - 1, right: p.right < r.left + 1, up: p.y > r.bottom - 1, down: p.bottom < r.top + 1 }[pointer.dataset.direction ?? ''];
    const clear = c.right <= r.left || c.left >= r.right || c.bottom <= r.top || c.top >= r.bottom;
    return { aligned: !ring.hidden && error <= 3 && clear && !pointer.hidden && pointsAtTarget, inside: c.left >= left - 1 && c.right <= right + 1 && c.top >= top - 1 && c.bottom <= bottom + 1,
      error, target: [b.x, b.y], ring: [r.x, r.y], transform: getComputedStyle(control.closest('.stage-frame')!).transform };
  }, target);
}

test('manuscript spotlight follows all six controls through navigation and replays', async ({ page }, info) => {
  test.setTimeout(90_000);
  await page.goto('./#overview');
  if (process.env.ATLAS_EXPECTED_BUILD) {
    await expect(page.locator('meta[name="atlas-build-commit"]')).toHaveAttribute('content', process.env.ATLAS_EXPECTED_BUILD);
    const version = await page.locator('meta[name="atlas-build-version"]').getAttribute('content');
    await expect(page.locator('.public-footer')).toHaveCount(0);
    await page.getByRole('button', { name: 'Help', exact: true }).click();
    const help = page.getByRole('dialog', { name: 'Help', exact: true });
    await expect(help).not.toContainText('Stored on your device');
    await help.getByRole('button', { name: 'Privacy & data', exact: true }).click();
    await expect(page).toHaveURL(/#privacy$/);
    await expect(page.locator('.public-footer')).not.toContainText('Stored on your device');
    const about = page.getByRole('region', { name: 'About Research Atlas' });
    await expect(about).toContainText('Version ' + version);
    await expect(about).toContainText(process.env.ATLAS_EXPECTED_BUILD);
    await page.goto('./#overview');
  }
  await openProjectDialog(page);
  await page.getByLabel('Working title').fill('Manuscript walkthrough sample');
  await page.getByRole('button', { name: 'Create project', exact: true }).click();
  await expect(page).toHaveURL(/#profile/);
  await page.goto('./#writing');
  const writing = page.getByRole('complementary', { name: 'Manuscript Studio walkthrough' });
  const tutorial = (name: string | RegExp) => isMobileLayout(page)
    ? page.getByRole('button', { name: 'Section walkthrough', exact: true })
    : writing.getByRole('button', { name });
  if (!isMobileLayout(page)) await page.getByRole('button', { name: 'Collapse navigation' }).click();
  await tutorial('Show me how on this page').click();
  const coach = page.locator('.tour-coach');
  for (const [i, target] of targets.entries()) {
    await expect(page.locator('[data-tour="' + target + '"]')).toBeVisible();
    await expect.poll(() => geometry(page, target), { message: target }).toMatchObject({ aligned: true, inside: true });
    if (process.env.ATLAS_CAPTURE_MANUSCRIPT === '1') await page.screenshot({ path: info.outputPath('step-' + (i + 1) + '.png') });
    if (i === 1) {
      await coach.getByRole('button', { name: 'Back', exact: true }).click();
      await expect.poll(() => geometry(page, targets[0])).toMatchObject({ aligned: true, inside: true });
      await coach.getByRole('button', { name: 'Next', exact: true }).click();
    }
    await coach.getByRole('button', { name: i === targets.length - 1 ? 'Finish tour' : 'Next', exact: true }).click();
  }
  const replay = tutorial('Replay section walkthrough');
  await expect(replay).toBeFocused();
  if (info.project.name === 'desktop' && await page.evaluate(() => document.fullscreenEnabled)) {
    await replay.evaluate(button => button.addEventListener('click', () => {
      void button.closest('.stage-frame')?.requestFullscreen();
    }, { once: true }));
    await replay.click();
    await expect.poll(() => page.evaluate(() => document.fullscreenElement?.classList.contains('stage-frame'))).toBe(true);
    await expect.poll(() => geometry(page, targets[0])).toMatchObject({ aligned: true, inside: true });
    await page.evaluate(() => document.exitFullscreen());
    await coach.getByRole('button', { name: 'Close tour' }).click();
  }
  await tutorial(/Replay section walkthrough|Show me how on this page/).click();
  const viewport = page.viewportSize()!;
  await page.setViewportSize({ width: viewport.width - 24, height: viewport.height - 35 });
  await page.evaluate(() => window.scrollBy({ top: 15, behavior: 'instant' }));
  await expect.poll(() => geometry(page, targets[0])).toMatchObject({ aligned: true, inside: true });
  await page.locator('[data-tour="writing-outline"]').evaluate(control => { control.style.display = 'none'; control.setAttribute('hidden', ''); });
  await expect(page.locator('.tour-target-ring')).toBeHidden();
  await expect(coach.getByText(/out of view or unavailable/)).toBeVisible();
  await coach.getByRole('button', { name: 'Skip tour' }).click();
  await tutorial('Show me how on this page').click();
  await page.goto('./#overview');
  await expect(coach).toHaveCount(0);
});
