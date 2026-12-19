import { openResearchTools } from './research-tools';
import {test,expect} from '@playwright/test';
import {createProject} from '../../src/lib/model';
import {showBackups} from '../mobile-controls';

test('Research Quest keeps practice separate from saved work, awards once and fits narrow screens',async({page},info)=>{
  const p=createProject('Campus study spaces');
  p.goal='Explore experiences';p.experience='Beginner';p.topic='Quiet spaces';
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('./#projects');
  await showBackups(page);
  await page.getByLabel('Import backup',{exact:true}).setInputFiles({name:'quest.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({schemaVersion:1,exportedAt:new Date().toISOString(),projects:[p]}))});
  await page.getByRole('button',{name:'Import as new copies'}).click();
  await page.getByRole('button',{name:'Open roadmap',exact:true}).click();
  await openResearchTools(page);
  const capture=async(name:string)=>{
    if(process.env.ATLAS_CAPTURE)await page.screenshot({path:process.env.ATLAS_CAPTURE+'/'+info.project.name+'-'+name+'.png'});
  };
  await expect(page.getByText('1 of 10 research milestones')).toBeVisible();
  await capture('quest');
  const review=page.getByRole('button',{name:/Review mission · Set your research direction/});
  await review.click();
  const dialog=page.getByRole('dialog');
  await dialog.getByRole('button',{name:/Practice · Understand research/}).click();
  for(let n=0;n<2;n++)await dialog.getByRole('button',{name:'Continue',exact:true}).click();
  await capture('skill');
  await dialog.getByLabel('Write a specific question').check();
  await dialog.getByLabel('Decide what evidence could answer it').check();
  await dialog.getByText('Check answer').click();
  await dialog.getByText('Exit lesson').click();
  await dialog.getByText('Confirm milestone').click();
  await expect(dialog.getByText('Mission completed!')).toBeVisible();
  await expect(page.locator('.quest')).toHaveCount(1);
  await capture('complete');
  await dialog.getByText('Return to research path').click();
  await page.reload();
  await expect(page.getByText('30 Research XP',{exact:true})).toBeVisible();
  await page.getByText('30 Research XP',{exact:true}).click();
  await expect(page.locator('.quest-track progress').first()).toBeVisible();
  expect(await page.locator('.quest-track progress').first().evaluate(el=>el.clientWidth)).toBeGreaterThan(90);
  await capture('achievements');
  await review.click();
  await expect(dialog.getByText(/Badge earned/)).toBeVisible();
  await page.keyboard.press('Escape');
  for(const width of [320,360,390,430,600,768,820,1024,1280,1440,1920]){
    await page.setViewportSize({width,height:width===1024?768:1000});
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
    if(width===820){await page.locator('.quest-path').scrollIntoViewIfNeeded();await capture('tablet');}
  }
  await page.setViewportSize({width:info.project.name==='mobile'?390:1280,height:900});
  for(const [stage,name] of [['Frame your question','question'],['Synthesize evidence','evidence'],['Plan methods and ethics','methods']]){
    await page.getByRole('button',{name:'Review mission · '+stage}).click();
    await expect(dialog.getByText('Apply to my project')).toBeVisible();
    await capture(name);
    await page.keyboard.press('Escape');
  }
  await page.evaluate(()=>localStorage.setItem('atlas-workspace-preferences',JSON.stringify({theme:'dark'})));
  await page.reload();
  await expect(review).toBeVisible();
  await capture('dark');
});
