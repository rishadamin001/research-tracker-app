import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { setWorkspaceMode } from './workspace-mode';
import { chooseHomeMenuItem } from '../mobile-controls';

test.use({ storageState: { cookies: [], origins: [] } });
for(const mode of ['guided','expert'] as const){
  test('first visit discovers eight real tools without writing or creating records · '+mode,async({page})=>{
    test.setTimeout(70000);
    const requests: string[]=[];
    await page.route(/api\.(openalex|crossref|ror)\.org|europepmc\.org/,route=>{
      requests.push(route.request().url());
      return route.abort();
    });
    await page.goto('./#overview');
    const start=page.getByRole('button',{name:'Start Tutorial'});
    await expect(start).toBeVisible();
    if(mode==='expert'){
      await page.getByRole('button',{name:/Explore Freely/}).click();
      await setWorkspaceMode(page,mode);
      await chooseHomeMenuItem(page,'Replay feature tour');
    }else await start.click();
    const tour=page.locator('.feature-tour');
    for(let step=1;step<=8;step++){
      await expect(tour.locator('.ft-top strong')).toHaveText(step+'/8');
      await expect(tour.locator('.ft-stage')).toContainText('Demo');
      await expect(tour.locator('h1')).toBeFocused();
      await expect(tour.getByRole('textbox')).toHaveCount(0);
      expect(await tour.evaluate(node=>node.scrollWidth<=node.clientWidth+1)).toBe(true);
      if(step===1){
        await tour.getByText('Technology',{exact:true}).click();
        await expect(tour).toContainText('Campus internet access');
        if(mode==='guided'){
          const {violations}=await new AxeBuilder({page}).include('.feature-tour').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
          expect(violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([]);
        }
      }
      if(step===2){
        await tour.getByText('A campus sleep diary').click();
        await expect(tour).toContainText('during exams');
        await tour.locator('.ft-save').first().click();
        await expect(tour.locator('.ft-save').first()).toHaveAttribute('aria-pressed','true');
      }
      if(step===3){
        await tour.locator('.ft-save').last().click();
        await expect(tour).toContainText('In Library');
      }
      if(step===4){
        await tour.locator('article button').click();
        await expect(tour.locator('mark')).toContainText('2015');
      }
      if(step===6){
        await tour.getByText('BMC Public Health',{exact:true}).click();
        await expect(tour).toContainText('1471-2458');
      }
      if(step===8){
        await tour.getByRole('button',{name:'IEEE'}).click();
        await expect(tour.locator('output').first()).toHaveText('[1]');
        await tour.getByRole('button',{name:'More pages'}).click();
        await expect(tour.locator('output').last()).toContainText('৳20');
      }
      await tour.getByRole('button',{name:/^Next/}).click();
    }
    await expect(tour.locator('.ft-grid button')).toHaveCount(8);
    if(mode==='guided'){
      await tour.getByText('Explore Research Atlas').click();
      await expect(page).toHaveURL(/#overview$/);
    }else{
      await tour.getByText('Find researchers').click();
      await expect(page).toHaveURL(/#paper-search\?section=scholars$/);
    }
    expect(requests).toEqual([]);
    await page.goto('./#projects');
    await expect(page.locator('.research-empty')).toBeVisible();
    await page.goto('./#overview');
    await page.reload();
    await expect(page.locator('.feature-tile')).toHaveCount(8);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('.feature-continue,.mp,.quest')).toHaveCount(0);
  });
}
