import {test,expect,type Page} from '@playwright/test';
import {setWorkspaceMode} from './workspace-mode';

// Route the simulated directory outage through Playwright even on the installed production build.
test.use({serviceWorkers:'block',storageState:{cookies:[],origins:[]},reducedMotion:'reduce'});
async function capture(p:Page,name:string){
  await expect.poll(()=>p.evaluate(()=>Math.max(document.documentElement.scrollWidth-innerWidth,...Array.from(document.querySelectorAll('dialog[open]')).map(d=>d.scrollWidth-d.clientWidth)))).toBeLessThanOrEqual(1);
  if(process.env.ATLAS_CAPTURE)await p.screenshot({path:process.env.ATLAS_CAPTURE+'/'+p.viewportSize()?.width+'-'+name+'.png',animations:'disabled'});
}
test('an optional study profile resumes in the right language without affecting Focus',async({page:p})=>{
  test.setTimeout(85000);
  let requests=0;
  await p.route(/api\.(openalex|ror)\.org/,async r=>{requests++;await r.fulfill({status:429});});
  const btn=(name:string|RegExp)=>p.getByRole('button',{name,exact:typeof name==='string'});

  await p.goto('./#overview');
  await btn('Personalize first').waitFor();await capture(p,'welcome');await btn('Personalize first').click();
  await capture(p,'language');await btn(/^English \+ বাংলা/).click();await btn('বাংলা সাহায্য').click();
  await capture(p,'help');await capture(p,'theme');
  for(const theme of ['Light','Dark','Match my device']){
    await btn(theme).click();
    for(const color of ['Atlas Teal','Forest Green','Soft Purple','Ocean Blue']){
      await btn(color).click();await expect(btn(color)).toHaveAttribute('aria-pressed','true');
    }
  }
  await btn('Dark').click();await capture(p,'palette');await btn('Academic profile · optional').click();
  const directory=p.getByRole('combobox',{name:'Search for a university'});
  await directory.waitFor();expect(requests).toBe(0);
  await capture(p,'university');
  await directory.fill('Dhaka');
  await expect(p.getByText(/Directory unavailable/)).toBeVisible();
  expect(requests).toBeGreaterThan(0);
  await directory.fill('');
  await directory.press('ArrowDown');await directory.press('Enter');
  await p.getByLabel('Study area').selectOption('computing');
  await p.getByLabel('Department or subject').fill('Information Systems');
  await btn('Finish later').click();await p.reload();
  await p.goto('./#preferences');
  await btn('Edit academic profile').click();
  await expect(p.getByLabel('Department or subject')).toHaveValue('Information Systems');
  await p.getByLabel('Research experience').selectOption('first');
  await btn('Done').click();
  await p.goto('./#overview');
  await btn(/^Change language/).click();await btn(/^বাংলা ·/).click();
  await expect(p.locator('.journey-shell')).toHaveAttribute('lang','bn-BD');
  await capture(p,'bn-home');await p.reload();await expect(p.locator('.journey-shell')).toHaveAttribute('data-palette','blue');
  await setWorkspaceMode(p,'expert');
  await expect(p.locator('.journey-shell')).toHaveAttribute('data-theme','light');
  await expect(p.locator('.journey-shell')).not.toHaveAttribute('lang','bn-BD');
  await setWorkspaceMode(p,'guided');
  await expect(p.locator('.journey-shell')).toHaveAttribute('data-theme','dark');
  await expect(p.locator('.journey-shell')).toHaveAttribute('lang','bn-BD');

  await p.setViewportSize({width:820,height:1180});
  await p.goto('./#primer');
  const option=btn(/^কম্পিউটার ও প্রকৌশল/);
  await expect(option).toBeVisible();
  await option.click();
  await expect(p.locator('.journey-shell')).toHaveAttribute('data-immersive','false');
  await expect(p.locator('.topic-picks button').first()).toBeVisible();
  await expect(p.locator('.atlas-journey-canvas')).toHaveCount(0);
  await capture(p,'bn-journey');
});
