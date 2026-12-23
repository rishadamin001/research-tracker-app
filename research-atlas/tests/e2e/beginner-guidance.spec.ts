import {expect,test} from '@playwright/test';
import {chooseHomeMenuItem} from '../mobile-controls';

test('Changing topics does not require typing. A fresh draft needs confirmation',async({page})=>{
  await page.goto('./#primer');
  await page.getByRole('button',{name:/Computing & engineering/}).click();
  const topic=page.getByRole('button',{name:'Machine learning'});
  await topic.click();
  const id=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('atlas-journey-v1')!).transferId);
  const before=await id();
  for(const confirm of [false,true]){
    await page.getByRole('button',{name:'Journey options'}).click();
    await page.getByRole('button',{name:'Start a fresh draft'}).click();
    await page.getByRole('button',{name:confirm?'Start fresh':'Keep this draft',exact:true}).click();
    if(!confirm){
      await expect(topic).toHaveAttribute('aria-pressed','true');
      expect(await id()).toBe(before);
    }
  }
  await expect(page.getByRole('button',{name:'Use this topic'})).toBeDisabled();
  expect(await id()).not.toBe(before);
});

test('manual Discover spotlight retains keyboard controls without interrupting the next visit',async({page})=>{
  await page.goto('./#paper-search');
  await expect(page.locator('.tour-coach')).toHaveCount(0);
  await chooseHomeMenuItem(page,'Section walkthrough');
  await expect(page.locator('.tour-target-ring')).toBeVisible();
  await page.getByRole('button',{name:'Next',exact:true}).press('Enter');
  await expect(page.getByRole('heading',{name:'Narrow the search'})).toBeFocused();
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.locator('.tour-coach')).toHaveCount(0);
  await chooseHomeMenuItem(page,'Section walkthrough');
  await expect(page.getByRole('heading',{name:'Narrow the search'})).toBeFocused();
  await page.getByRole('button',{name:'Skip tour'}).click();
});
