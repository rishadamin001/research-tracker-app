import {expect,test} from '@playwright/test';

test.use({storageState:{cookies:[],origins:[]},serviceWorkers:'block',reducedMotion:'reduce'});

for(const bn of [false,true]){
  test('New learner goes from Journey to a reviewed paper · '+(bn?'Computer Science (বাংলা)':'Information Systems'),async({page},info)=>{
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
    await press(bn?/^বাংলা ·/:'Easy English');
    await press(bn?'শুরু থেকে গবেষণা শিখুন':'Learn research from the beginning');
    await expect(page.locator('.journey-shell')).toHaveAttribute('data-immersive','true');
    await expect(page.locator('.atlas-journey-progress')).toHaveCount(0);
    const go=()=>press(bn?'এগিয়ে যান':'Continue');
    await press(bn?/^কম্পিউটার ও প্রকৌশল/:/^Business & management/);
    await go();
    await press(bn?'মেশিন লার্নিং':'Information systems');
    const choices=btn(bn?'আমার পছন্দগুলো দেখুন':'View my choices');
    await choices.press('Enter');
    await expect(page.getByRole('dialog')).toContainText(bn?'মেশিন লার্নিং':'Information systems');
    await page.keyboard.press('Escape');
    await expect(choices).toBeFocused();
    await go();
    await press(bn?/^একটি ব্যবস্থা যাচাই করতে চাই/:/^Explore experiences/);
    await go();
    await press(bn?'আপাতত এগিয়ে যান':'Continue for now');
    for(let i=0;i<4;i++)await press(bn?'এখন বাদ দিন':'Skip for now');
    await press(bn?'প্রকল্পে কী যোগ করবেন দেখুন':'Review project transfer');
    await press(bn?'প্রকল্প তৈরি করুন':'Create project');
    const mission=page.locator('.mp');
    await expect(mission.locator('.mp-sample')).toHaveCount(0);
    await press(bn?'উদাহরণ দেখুন':'See an example');
    await expect(page.getByRole('dialog').locator('.mp-sample')).toContainText(bn?'কম্পিউটার বিজ্ঞান':'Information Systems');
    await shot('topic');
    await page.keyboard.press('Escape');
    const field=mission.locator('textarea');
    const topic=bn?'Machine learning':'Information systems';
    await expect(field).toHaveValue(topic);
    if(bn){
      await press(/^ভাষা বদলান/);
      await press('Easy English');
      await expect(field).toHaveValue(topic);
    }
    const next=()=>press('Continue');
    const confirm=async(action='Save to my project')=>{
      await press(action);
      await press('Confirm milestone');
    };
    await next(); await next();
    await field.fill('I can study this at my university.');
    await next(); await confirm(); await press('Make your research question');
    await field.fill(bn?'two search tools':'first-year students');
    await next(); await press(bn?'Evaluate tools':'Explore experiences'); await next();
    const wording=await field.inputValue();
    expect(wording).toContain(topic);
    if(bn){
      await press(/^Change language/);await press(/^বাংলা ·/);
      await expect(field).toHaveValue(wording);
      await shot('question-bn');
      await press(/^ভাষা বদলান/);await press('Easy English');
    }
    await next();await field.fill(bn?'Compare the tools on the same test set.':'Describe experiences of registration.');
    await next(); await confirm('Save your question'); await press('Find papers');
    await press(topic);
    const input=page.locator('input[data-tour=discover-query]');
    await expect(input).toHaveValue(topic);
    expect(calls).toBe(0);
    await press('Search papers');
    await expect(page.getByRole('heading',{name:original})).toBeVisible();
    await press('Save to Library');await press('Use in my research');
    await expect(page.locator('.is-saved')).toBeAttached();
    await press(/Return to Research Quest.*Choose which papers/);
    await expect(mission).toContainText(original);
    await next();await press('Keep');await next();
    await field.fill('Relevant to my question.');await next();await confirm();
    await expect(btn('Compare what the papers found')).toBeVisible();
    await press('Save and exit');
    await page.reload();
    await expect(page.locator('.refined-feature')).toContainText('Compare what the papers found');
    await shot('resume');
  });
}
