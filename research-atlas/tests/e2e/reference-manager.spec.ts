import {test,expect,type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {createProject,paperSchema} from '../../src/lib/model';
import {isMobileLayout,showBackups} from '../mobile-controls';
import {setWorkspaceMode} from './workspace-mode';

const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
async function open(page:Page){
  await setWorkspaceMode(page,'expert',false);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  if(isMobileLayout(page))await button(page,'More').click();
  await button(page,'Toolbar').click();
  await page.getByRole('button',{name:/Reference Manager/}).click();
  await expect(page.locator('.rm')).toBeVisible();
}
async function pane(page:Page,name:string){
  const button=page.locator('.rm-switch').getByRole('button',{name,exact:true});
  if(await button.isVisible())await button.click();
}
async function saved(page:Page){
  await expect(page.getByText('Saved on this device',{exact:true})).toBeAttached();
}
test('Focus links canonical references and isolates corrections from evidence and writing',async({page})=>{
  const project=createProject('Shared library');
  project.manuscript='Unchanged manuscript';
  project.papers=[paperSchema.parse({id:'work',title:'Original title',authors:'First Author',year:2025,
    doi:'10.1234/example',journal:'Campus Studies',source:'RIS',url:'https://example.org',oa:null,notes:'Private notes'})];
  await page.goto('./#projects');
  await showBackups(page);
  await page.getByLabel('Import backup',{exact:true}).setInputFiles({name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({schemaVersion:1,exportedAt:new Date().toISOString(),projects:[project]}))});
  await button(page,'Import as new copies').click();
  await saved(page);
  await open(page);
  await page.locator('.rm-record button').click();
  await button(page,'Edit details').click();
  await page.getByRole('textbox',{name:'Title',exact:true}).fill('Corrected title');
  await button(page,'Save reference').click();
  await saved(page);
  await page.reload();
  await expect(page.locator('.rm-record')).toHaveCount(1);
  await expect(page.locator('.rm-record')).toContainText('Corrected title');
  await page.goto('./#projects');
  await showBackups(page);
  const download=page.waitForEvent('download');
  await button(page,'Download backup').click();
  const backup=JSON.parse(await readFile(await (await download).path(),'utf8'));
  expect(backup.manager.standalone).toEqual([]);
  expect(backup.manager.corrections[0].patch).toEqual({title:'Corrected title'});
  expect(backup.projects[0].manuscript).toBe(project.manuscript);
  expect(backup.projects[0].papers[0].notes).toBe('Private notes');
  expect(backup.projects[0].papers[0].title).toBe('Original title');
});
test('standalone book, selected imports, cluster, locator, style comparison and portable collection',async({page})=>{
  test.setTimeout(90000);
  await page.goto('./#references');
  await expect(page.locator('.rm')).toHaveCount(0);
  await expect(page.getByRole('heading',{name:'What would you like to do?'})).toBeVisible();
  await page.goto('./#overview');
  await open(page);
  await button(page,'Add reference').click();
  await page.getByRole('combobox',{name:'Reference type'}).selectOption('book');
  await page.getByRole('textbox',{name:'Title',exact:true}).fill('Student learning');
  await button(page,'Add author').click();
  await page.getByLabel('Family name').fill('Rahman');
  await page.getByLabel('Publication date').fill('2025');
  await button(page,'Save reference').click();
  await expect(page.locator('.rm-warning')).toContainText('publisher');
  await button(page,'Import').click();
  const data=[{type:'book',title:'Campus libraries',DOI:'10.1234/demo',author:[{literal:'শিক্ষা গবেষণা কেন্দ্র'}],issued:{'date-parts':[[2024,5]]}},
    {type:'book',title:'Duplicate',DOI:'10.1234/DEMO'},{}];
  await page.getByRole('combobox',{name:'Format',exact:true}).selectOption('csl');
  await page.getByLabel('Paste references').fill(JSON.stringify(data));
  await button(page,'Preview import').click();
  await expect(page.getByRole('dialog')).toContainText('1 possible duplicates');
  await expect(page.getByRole('dialog')).toContainText('1 unsupported or malformed');
  await button(page,'Import selected (1)').click();
  await pane(page,'Library');
  await page.getByLabel('Select Student learning').check();
  await page.getByLabel('Select Campus libraries').check();
  await button(page,'Add to collection').click();
  await page.getByLabel('Collection name').fill('Working list');
  await button(page,'Create collection').click();
  await saved(page);
  await page.getByLabel('Select Student learning').check();
  await page.getByLabel('Select Campus libraries').check();
  await pane(page,'Preview');
  await page.getByLabel('Number or range').first().fill('24');
  const citation=page.locator('.rm-output').first();
  await expect(citation).toContainText('Rahman, 2025, p. 24');
  await expect(citation).toContainText('শিক্ষা গবেষণা কেন্দ্র');
  await button(page,'Citation style · APA 7').click();
  await page.getByLabel('Search styles').fill('IEEE');
  await page.getByRole('button',{name:/^IEEE/}).press('Enter');
  await expect(citation).toContainText('[1');
  await button(page,'Compare styles').click();
  await button(page,'Add third style').click();
  await expect(page.locator('.rm-compare .rm-output')).toHaveCount(3);
  await page.keyboard.press('Escape');
  await button(page,'Export').click();
  await page.getByRole('combobox',{name:'Export scope'}).selectOption('all');
  for(const format of ['RIS','BibTeX','CSL JSON']){
    const download=page.waitForEvent('download');
    await button(page,format).click();
    const data=await readFile(await (await download).path(),'utf8');
    expect(data).toContain('শিক্ষা গবেষণা কেন্দ্র');
    expect(data).toContain('Student learning');
  }
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.getByRole('option',{name:'Working list'})).toHaveCount(1);
  await expect(page.locator('.rm-record')).toHaveCount(2);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
});
