import {test,expect} from '@playwright/test';

test('conference catalogue, edition evidence and future calendar',async({page},info)=>{
  await page.goto('./#conferences');
  const capture=async(name:string)=>{if(process.env.ATLAS_CONFERENCE_CAPTURE) await page.screenshot({path:`${process.env.ATLAS_CONFERENCE_CAPTURE}/${info.project.name}-${name}.png`});};
  await expect(page.getByText(/Catalogue sources · 5 monitored/)).toBeVisible();
  await capture('list');
  await page.getByRole('button',{name:'Bangladesh',exact:true}).click();
  await capture('bangladesh');
  const search=page.getByLabel('Search curated conferences');
  await search.fill('IDAA');
  await page.getByRole('button',{name:'Conference details',exact:true}).click();
  await expect(page.getByRole('dialog')).toContainText('Approval is pending');
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'All events',exact:true}).click();
  await search.fill('CHI 2027');
  await page.locator('article').filter({has:page.getByRole('heading',{name:/ACM CHI/})}).getByRole('button',{name:'Conference details',exact:true}).click();
  await expect(page.getByRole('dialog')).toContainText('CHI Extended Abstracts');
  await expect(page.getByRole('dialog')).toContainText('2025 CHI proceedings');
  await capture('publication');
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Reset filters'}).click();
  await page.getByRole('button',{name:'Calendar',exact:true}).click();
  await page.getByLabel('Calendar month').fill('2029-01');
  await capture('calendar');
  await page.getByRole('button',{name:/Conference dates · ASSA Annual Meeting 2029/}).click();
  await page.getByRole('button',{name:'Save to tracker'}).click();
  await expect(page.getByRole('button',{name:'Saved',exact:true})).toBeVisible();
});
