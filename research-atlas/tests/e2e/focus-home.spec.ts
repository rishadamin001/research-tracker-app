import { homeAction } from '../mobile-controls';
import { test, expect } from '@playwright/test';
import { setWorkspaceMode } from './workspace-mode';

test('Focus profile, active projects and catalogue share one workspace', async ({page}, info) => {
  test.setTimeout(90000);
  // Keep the packaged conference snapshot in its release window during CI.
  if (!process.env.ATLAS_LIVE_URL) await page.clock.setFixedTime(new Date('2026-12-13T10:00:00Z'));
  const home = page.locator('.fs-home');
  const dialog = page.getByRole('dialog',{name:'Personalize Focus Studio'});
  const capture = async (name: string) => {
    expect(await page.evaluate(()=>document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    if (process.env.ATLAS_FOCUS_SHOTS) await page.screenshot({
      path: process.env.ATLAS_FOCUS_SHOTS+'/'+info.project.name+'-'+name+'.png',scale:'css', animations:'disabled',
    });
  };
  const overview = async () => {
    await page.goto('./#overview',{waitUntil:'domcontentloaded'});
    await expect(home).toBeVisible();
  };
  await page.goto('./#overview');
  await expect(page.getByRole('heading', { level: 1, name: 'Ready to start?' })).toBeVisible();
  await expect(homeAction(page)).toHaveAccessibleName(/Start guided research/);
  await expect(page.getByRole('button', { name: 'Other ways to start' })).toHaveAttribute('aria-expanded', 'false');
  await capture('guided');
  await setWorkspaceMode(page,'expert',false);
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button',{name:'Skip for now'}).click();
  await expect(home.locator('.fs-primary strong')).toHaveText(['New Research Project','Discover Literature','Conference Finder']);
  await expect(page.locator('.refined-home,[data-section-walkthrough],.mobile-help[aria-label="Section walkthrough"],.tour-coach')).toHaveCount(0);
  await capture('empty');
  await home.getByText('Research preferences').click();
  await dialog.getByText('Computing & engineering',{exact:true}).click();
  await dialog.getByText('Machine learning',{exact:true}).click();
  await dialog.getByLabel('Custom research interest').fill('Computer vision');
  await dialog.getByRole('button',{name:'Add',exact:true}).click();
  await dialog.getByText('Discover conferences',{exact:true}).click();
  await capture('setup');
  await dialog.getByText('Save preferences').click();
  await page.reload();
  await expect(page.locator('[data-focus-accent]')).toHaveAttribute('data-focus-accent','Indigo');
  await expect(home).toContainText('Computer vision');
  await expect(home.locator('.fs-event').first()).toBeVisible();
  await capture('personalized');
  await home.getByLabel('Organizer-confirmed only').check();
  await expect(home.locator('.fs-event').first()).toContainText('Organizer source');
  const title = await home.locator('.fs-event > span:nth-child(2) strong').first().innerText();
  await home.locator('.fs-event').first().click();
  await expect(page.locator('.conference-card').first()).toContainText(title);
  await page.goBack();
  await home.getByText('All conferences').click();
  await expect(page.getByLabel('Search conferences')).toHaveValue('');
  await page.getByRole('button', { name: /^Filters/ }).click();
  await expect(page.getByRole('dialog', { name: 'Conference filters' }).getByLabel('Evidence source')).toHaveValue('');
  await page.keyboard.press('Escape');
  await overview();
  for (const [discipline,title,accent] of [
    ['Computing & engineering','Synthetic study · Computer vision','Indigo'],
    ['Health & pharmacy','Synthetic study · Public health','Teal'],
  ]) {
    await home.getByText('New Research Project').click();
    await page.getByLabel('Working title').fill(title);
    await page.getByLabel('Broad discipline').selectOption(discipline);
    await page.getByRole('button',{name:'Create project',exact:true}).click();
    await expect(page.getByRole('status',{name:'Saved on this device'})).toBeAttached();
    await overview();
    await expect(home.locator('h1')).toHaveText(title);
    await expect(page.locator('[data-focus-accent]')).toHaveAttribute('data-focus-accent',accent);
    await expect(home.locator('.fs-metrics')).toContainText('0 Papers');
    await expect(home.locator('.fs-event').first()).toBeVisible();
    await capture(accent);
    if (accent === 'Indigo') {
      await home.getByText('Open Manuscript Studio').click();
      await expect(page.locator('.manuscript-personalize,[data-section-walkthrough]')).toHaveCount(0);
      await page.getByRole('textbox',{name:'Section draft',exact:true}).fill('Synthetic example draft.');
      await expect(page.getByRole('status',{name:'Saved on this device'})).toBeAttached();
      await overview();
      await expect(home.getByText('Resume manuscript')).toBeVisible();
    } else await expect(home.getByText('Open Manuscript Studio')).toBeVisible();
  }
  await home.getByText('Switch project').click();
  await page.locator('article').filter({hasText:'Synthetic study · Computer vision'}).getByText('Open roadmap').first().click();
  await overview();
  await expect(home.getByText('Resume manuscript')).toBeVisible();
  await page.goto('./#preferences');
  await page.getByLabel('Color theme').selectOption('dark');
  await overview();
  await expect(home.locator('.fs-event').first()).toBeVisible();
  await capture('dark');
  await setWorkspaceMode(page,'guided');
  await expect(page.getByRole('heading', { level: 1, name: 'Continue your research' })).toBeVisible();
  await expect(homeAction(page)).toContainText('Synthetic study · Computer vision');
  await expect(page.getByRole('button', { name: 'Explore other tools' })).toHaveAttribute('aria-expanded', 'false');
  await setWorkspaceMode(page,'expert',false);
  await expect(dialog).toHaveCount(0);
  await expect(home.getByText('Resume manuscript')).toBeVisible();
});
