import {test,expect,type Page} from '@playwright/test';
import {createProject} from '../../src/lib/model';
import {showBackups} from '../mobile-controls';

async function openQuestion(page:Page,topic:string,discipline:string,questionDraft?:string){
  const project={...createProject('Student project'),topic,discipline,experience:'Beginner',goal:'Compare tools',topicRationale:'I can work with existing data.',questionDraft};
  await page.goto('./#projects');
  await showBackups(page);
  await page.getByLabel('Import backup',{exact:true}).setInputFiles({
    name:'project.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({schemaVersion:1,exportedAt:new Date().toISOString(),projects:[project]})),
  });
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).click();
  await click('Import as new copies');
  await click('Open roadmap');
  await expect(page.locator('.mp h1')).toHaveText('Make your research question');
  return click;
}

test('A relevant example and a short bilingual rehearsal lead to an editable question without awarding work',async({page},info)=>{
  test.setTimeout(60000);
  await page.addInitScript(()=>localStorage.setItem('atlas-practice-progress-v1',JSON.stringify({question:{reflection:'My note',checkedOption:0}})));
  const click=await openQuestion(page,'Information systems','Business & management');
  const capture=async(name:string)=>{
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
    if(process.env.ATLAS_CAPTURE)await page.screenshot({path:process.env.ATLAS_CAPTURE+'/'+info.project.name+'-'+name+'.png',animations:'disabled'});
  };
  await expect(page.locator('.mp-sample')).toHaveCount(0);
  await capture('question-start');
  await click('See an example');
  await expect(page.locator('.mp-sample')).toContainText('registering for courses online');
  await expect(page.locator('.mp-breakdown')).toContainText('first-year students');
  await capture('example');
  await click('Build my own question');
  await expect(page.getByRole('button',{name:'See an example'})).toBeFocused();
  await click('Need help?');
  await click('Try again');
  const tutor=page.getByRole('dialog',{name:'Research Tutor'});
  await tutor.getByRole('radio').nth(1).check();
  await click('বাংলা সাহায্য');
  await expect(tutor.getByRole('radio').nth(1)).toBeChecked();
  await click('উত্তর মিলিয়ে দেখুন');
  await expect(tutor.getByRole('status')).toContainText('প্রশ্নের সঙ্গে মেলে');
  await capture('tutor-bn');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button',{name:'Need help?'})).toBeFocused();
  await expect(page.locator('.mp-count')).toContainText('Research progress 2/10');
  const score=await page.evaluate(()=>JSON.parse(localStorage.getItem('atlas-practice-progress-v1')!));
  expect(score.question).toEqual({reflection:'My note',checkedOption:0});
  await click('first-year students');
  await click('Continue');
  await click('Explore experiences');
  const suggestion='How do first-year students describe their experience of Information systems?';
  await expect(page.locator('.mp-main .mp-sample')).toContainText(suggestion);
  await capture('question');
  await click('Continue');
  const field=page.getByLabel('Edit your question');
  await expect(field).toHaveValue(suggestion);
  const custom='How do first-year students describe online registration?';
  await field.fill(custom);
  await click('Back');
  await click('Compare outcomes');
  await click('Continue');
  await expect(field).toHaveValue(custom);
  await click('Continue');
  await page.locator('.mp textarea').fill('Describe barriers to registration.');
  await click('Continue');
  await expect(page.locator('.mp-main')).toContainText(custom);
  await click('Save your question');
  await expect(page.locator('.mp-main')).toContainText('Milestone reached');
  await page.reload();
  await expect(page.locator('.mp-main')).toContainText(custom);
});

test('A Journey question draft can be compared with a computational alternative before choosing wording',async({page})=>{
  test.setTimeout(60000);
  const draft='How do Bangla search tools compare?';
  const click=await openQuestion(page,'Machine learning','Computing & engineering',draft);
  await click('See an example');
  await expect(page.locator('.mp-sample')).toContainText('Bangla queries');
  await click('Build my own question');
  await page.getByText('Build another version').click();
  await page.getByLabel('Who or what will you study?').fill('two rankers');
  await click('Evaluate tools');
  const field=page.getByLabel('Edit your question');
  await expect(field).toHaveValue(draft);
  await click('Use this wording in my draft');
  await expect(field).toHaveValue(/two rankers/);
  await click('Need help?');
  await page.getByRole('dialog').getByText('Why it matters').click();
  await expect(page.getByRole('dialog').locator('.mp-sample')).toContainText('group');
  await click('Back to my work');
  await expect(field).toHaveValue(/two rankers/);
});

test('An offline draft reports a failed write and can be retried without losing the answer',async({page,context})=>{
  const click=await openQuestion(page,'Retail inventory','Business and management');
  const status=page.locator('.mp-context [role=status]');
  await expect(status).toHaveText('Saved on this device');
  await click('See an example');
  await expect(page.locator('.mp-breakdown dd')).toHaveText(['small retailers','Digital inventory tools','Dhaka']);
  await click('Build my own question');
  await context.setOffline(true);
  await expect(status).toHaveText('Offline — saved on this device');
  await page.evaluate(()=>{
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key.startsWith('atlas-guided-mission-v1:')){
        Storage.prototype.setItem=write;
        throw new DOMException('No space','QuotaExceededError');
      }
      write.call(this,key,value);
    };
  });
  const answer=page.getByLabel('Who or what will you study?');
  await answer.fill('Local retailers');
  await expect(status).toHaveText('Save failed — retry');
  await click('Save failed — retry');
  await expect(status).toHaveText('Offline — saved on this device');
  await context.setOffline(false);
  await expect(status).toHaveText('Saved on this device');
  await page.reload();
  await expect(answer).toHaveValue('Local retailers');
});
