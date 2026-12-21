import { readFile } from 'node:fs/promises';
import { openResearchTools } from './research-tools';
import {test,expect} from '@playwright/test';
import {createProject} from '../../src/lib/model';
import {showBackups} from '../mobile-controls';

test('a legacy backup round-trips its historical XP, lessons and question with direct project navigation',async({page})=>{
  const p=createProject('Campus study spaces');
  p.goal='Explore experiences';p.experience='Beginner';p.topic='Quiet spaces';
  p.quest={version:1,missions:['profile','topic','question'],chapters:[1]};
  p.lessons=['companion-search'];
  p.questionDraft='How do commuters use the library?';
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('./#projects');
  await showBackups(page);
  await page.getByLabel('Import backup',{exact:true}).setInputFiles({name:'quest.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({schemaVersion:1,exportedAt:new Date().toISOString(),projects:[p]}))});
  await page.getByRole('button',{name:'Import as new copies'}).click();
  await page.getByRole('button',{name:'Open project',exact:true}).click();
  await openResearchTools(page);
  for (const route of ['quest','mission','research-quest','roadmap']){
    await page.goto('./#'+route);
    await expect(page.locator('.research-workspace h1')).toContainText('Campus study spaces');
    await expect(page.locator('.mp,.quest,.quest-track')).toHaveCount(0);
    await expect(page.locator('main')).not.toContainText('Research XP');
  }
  for(const width of [320,390,820,1440]){
    await page.setViewportSize({width,height:760});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  }
  await page.goto('./#projects');
  const file=page.waitForEvent('download');
  await page.getByRole('button',{name:'Download backup',exact:true}).click();
  const copy=JSON.parse(await readFile(await (await file).path(),'utf8')).projects[0];
  expect(copy.quest).toEqual(p.quest);
  expect(copy.lessons).toEqual(p.lessons);
  expect(copy.questionDraft).toEqual(p.questionDraft);
});
