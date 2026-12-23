import { expect, test } from '@playwright/test';
import { openProjectDialog } from '../mobile-controls';

test.use({storageState:{cookies:[],origins:[]}});
test('project dialog preserves an unfinished draft and its opener',async({page})=>{
  await page.goto('/#projects');
  const start=page.getByRole('button',{name:'New project',exact:true});
  await openProjectDialog(page);
  const title=page.getByRole('dialog').getByLabel('Working title');
  await title.fill('Synthetic sleep research');
  await page.keyboard.press('Escape');
  await expect(start).toBeFocused();
  await openProjectDialog(page);
  await expect(title).toHaveValue('Synthetic sleep research');
  await page.getByRole('button',{name:'Close new project'}).click();
  await expect(page.getByRole('article').getByRole('button', { name: 'Project actions', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Delete project/ })).toHaveCount(0);
});
test('the filter drawer contains focus, keeps filters and restores its trigger',async({page})=>{
  await page.goto('/#paper-search');
  const trigger=page.getByRole('button',{name:/^Filters/});
  await trigger.click();
  const panel=page.getByRole('dialog',{name:'Filters',exact:true});
  await expect(panel).toBeVisible();
  expect(await page.evaluate(()=>getComputedStyle(document.body).overflow)).toBe('hidden');
  await panel.getByLabel('Published from').fill('2021');
  await panel.getByRole('button',{name:'Done'}).focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  expect(await panel.evaluate(el=>el.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(page.getByRole('button',{name:'Remove filter From 2021'})).toBeVisible();
  await trigger.click();
  await expect(panel.getByLabel('Published from')).toHaveValue('2021');
  await panel.getByRole('button',{name:'Done'}).click();
  expect(await page.evaluate(()=>getComputedStyle(document.body).overflow)).not.toBe('hidden');
});
