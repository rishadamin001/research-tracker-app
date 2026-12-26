import { expect,test } from '@playwright/test';
import { setWorkspaceMode } from './workspace-mode';

for(const mode of ['guided','expert'] as const){
  test('Home opens each feature without a project in '+mode,async({page})=>{
    test.setTimeout(70000);
    await page.goto('./#overview');
    if(mode==='expert')await setWorkspaceMode(page,mode);
    const tiles=page.locator('.feature-grid button');
    await expect(tiles).toHaveCount(8);
    await expect(tiles.nth(3)).toHaveAccessibleName('Write a manuscript');
    await expect(tiles.nth(3)).toHaveAccessibleDescription('Manuscript Studio');
    for(const [i,route,selector] of [
      [0,'primer','.topic-picker'],[1,'paper-search','[data-tour="discover-query"]'],
      [2,'paper-search?section=scholars','main h1'],[4,'publish-hub?tool=match','.atlas-publish'],
      [5,'publish-hub?tool=catalogue','.atlas-publish details[open]'],
      [6,'publish-hub?tool=conferences','.conference-card'],
      [7,'toolbar','main h1'],
    ] as const) {
      if(i===4){
        await tiles.nth(3).click();
        await expect(page.getByRole('dialog',{name:/Manuscript Studio/})).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(tiles.nth(3)).toBeFocused();
      }
      await tiles.nth(i).click();
      await expect.poll(()=>page.evaluate(()=>location.hash)).toBe('#'+route);
      await expect(page.locator(selector).first()).toBeVisible();
      await expect(page.locator('.mp,.quest,dialog[open]')).toHaveCount(0);
      await page.goBack();
      await expect(tiles).toHaveCount(8);
    }
    await page.goto('./#projects');
    await expect(page.locator('.research-empty')).toBeVisible();
  });
}
