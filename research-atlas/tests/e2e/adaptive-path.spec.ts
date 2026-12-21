import {expect,test} from '@playwright/test';

test.use({storageState:{cookies:[],origins:[]},serviceWorkers:'block',reducedMotion:'reduce'});

for(const bn of [false,true]){
  test('Direct topic search preserves language and never reviews a paper on the user’s behalf · '+(bn?'Computer Science (বাংলা)':'Information Systems'),async({page},info)=>{
    test.setTimeout(110000);
    page.setDefaultTimeout(12000);
    const btn=(name:string|RegExp)=>page.getByRole('button',{name,exact:typeof name==='string'});
    const press=(name:string|RegExp)=>btn(name).click();
    const shot=async (label:string)=>{
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
      if(process.env.ATLAS_CAPTURE)await page.screenshot({path:process.env.ATLAS_CAPTURE+'/'+info.project.name+'-'+(bn?'cs':'is')+'-'+label+'.png',animations:'disabled'});
    };
    const original='Source title · Original language';
    let calls=0;
    await page.route('https://api.openalex.org/works?**',route=>{
      calls++;
      return route.fulfill({json:{meta:{count:1},results:[{id:'https://openalex.org/W123',display_name:original,publication_year:2025,doi:null,authorships:[]}]}});});
    await page.goto('./#overview');
    await press(/Explore Freely/);
    if(bn){await press(/^Change language/);await press(/^বাংলা ·/);}
    await page.locator('.feature-grid button').first().click();
    const journey=page.locator('.topic-explorer');
    await expect(journey.locator('textarea,input')).toHaveCount(0);
    await journey.locator('.topic-disciplines button').nth(1).click();
    await journey.locator('.topic-pick').first().click();
    await shot('topic');
    await journey.locator('.topic-actions .button.secondary').click();
    expect(calls).toBe(0);
    await journey.locator('.topic-search .button:not(.secondary)').click();
    await expect(journey.locator('.topic-paper h3')).toHaveText(original);
    await expect(journey.locator('.topic-paper button[aria-pressed=true]')).toHaveCount(1);
    await shot('results');
    const draft=await page.evaluate(()=>JSON.parse(localStorage.getItem('atlas-journey-v1')!));
    expect(draft.papers).toHaveLength(1);
    expect(draft.papers[0]).toMatchObject({title:original,decision:'unreviewed'});
    await journey.locator('.topic-actions .button:not(.secondary)').click();
    await press(bn?'প্রকল্প তৈরি করুন':'Create project');
    await expect(page.locator('.research-workspace')).toBeVisible();
    await expect(page.locator('.save-indicator.is-saved')).toBeAttached();
    await page.reload();
    await expect(page.locator('.research-workspace')).toBeVisible();
    await expect(page.locator('.mp,.quest')).toHaveCount(0);
    await page.goto('./#library');
    await expect(page.getByText(original,{exact:true}).first()).toBeVisible();
    expect(calls).toBe(1);
  });
}
