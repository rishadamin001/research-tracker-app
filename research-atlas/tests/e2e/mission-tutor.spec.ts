import {test,expect,type Page} from '@playwright/test';
import {createProject} from '../../src/lib/model';
import {showBackups,openQuestionEditor} from '../mobile-controls';

async function openQuestion(page:Page,topic:string,discipline:string,questionDraft?:string){
  const project={...createProject('Student project'),topic,discipline,experience:'Beginner',goal:'Compare tools',topicRationale:'I can work with existing data.',questionDraft};
  await page.goto('./#projects');
  await showBackups(page);
  await page.getByLabel('Import backup',{exact:true}).setInputFiles({
    name:'project.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({schemaVersion:1,exportedAt:new Date().toISOString(),projects:[project]})),
  });
  await page.getByRole('button',{name:'Import as new copies'}).click();
  await page.getByRole('button',{name:'Open project',exact:true}).click();
  await page.getByRole('navigation',{name:'Project workspace'}).getByRole('button',{name:'Question',exact:true}).click();
  await page.getByRole('button',{name:'Question wording',exact:true}).click();
  return openQuestionEditor(page);
}

test('existing question wording is available immediately and an uncommitted replacement survives reload',async({page})=>{
  const draft='How do Bangla search tools compare?';
  const field=await openQuestion(page,'Search tools','Computing & engineering',draft);
  await expect(field).toHaveValue(draft);
  await field.fill('How do multilingual search tools compare?');
  await expect(page.locator('.save-indicator.is-saved')).toBeAttached();
  await page.reload();
  await expect(await openQuestionEditor(page)).toHaveValue('How do multilingual search tools compare?');
  await page.goto('./#roadmap');
  await expect(page.locator('.research-workspace h1')).toBeVisible();
  await expect(page.locator('.mp,.quest')).toHaveCount(0);
});

test('custom question remains editable offline and a failed local write keeps recovery available',async({page,context})=>{
  const field=await openQuestion(page,'Inventory','Business and management');
  await expect(page.locator('.save-indicator.is-saved')).toBeAttached();
  await context.setOffline(true);
  await field.fill('Which retailers report inventory shortages?');
  await expect(page.locator('.save-indicator.is-saved')).toBeAttached();
  await page.evaluate(()=>{
    const original=IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put=function(value,key){
      if(this.name==='workspace')throw new DOMException('Full device','QuotaExceededError');
      return original.call(this,value,key);
    };
  });
  const revised='Which retailers report winter inventory shortages?';
  await field.fill(revised);
  await expect(page.getByRole('button',{name:'Download recovery backup'})).toBeVisible();
  await expect(page.locator('.is-failed')).toBeAttached();
  await expect(field).toHaveValue(revised);
  await context.setOffline(false);
});
