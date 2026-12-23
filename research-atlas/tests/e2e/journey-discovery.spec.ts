import { test, expect } from '@playwright/test';

test('topic exploration reuses saved papers and returns from full search without creating a project', async ({page}) => {
  const record={id:'https://openalex.org/W123',display_name:'Accessible campus apps',publication_year:2025,doi:null,authorships:[]};
  await page.route('https://api.openalex.org/works?**',route=>route.fulfill({json:{meta:{count:1},results:[record]}}));
  await page.goto('./#paper-search');
  await page.getByLabel('Search literature',{exact:true}).fill('campus apps');
  await page.getByRole('button',{name:'Search papers',exact:true}).click();
  await page.getByRole('button',{name:'Save to Library',exact:true}).first().click();
  await expect(page.locator('.save-indicator.is-saved')).toBeAttached();
  await page.goto('./#primer');
  await page.getByRole('button',{name:/Computing & engineering/}).click();
  await page.getByRole('button',{name:'Machine learning'}).click();
  await page.getByRole('button',{name:/Explore papers/}).click();
  await page.getByRole('button',{name:'Use saved papers'}).click();
  const dialog=page.getByRole('dialog');
  await dialog.getByRole('button',{name:'Save',exact:true}).click();
  await dialog.getByRole('button',{name:'Done'}).click();
  await page.getByRole('button',{name:'Machine learning'}).click();
  await page.getByLabel('Search terms').fill('campus apps');
  await page.getByText('Search options and full paper search').click();
  await page.getByRole('button',{name:'Full paper search'}).click();
  await expect(page).toHaveURL(/plan=1/);
  await page.reload();
  await expect(page.getByLabel('Search literature',{exact:true})).toHaveValue('campus apps');
  await page.getByRole('button',{name:'Search papers',exact:true}).click();
  await page.getByRole('button',{name:'Add to journey'}).click();
  await page.getByRole('button',{name:'Return to journey'}).click();
  await expect(page.getByText('In this draft · 1')).toBeVisible();
  await page.getByRole('button',{name:'Open My Research'}).click();
  await expect(page.locator('.research-empty')).toBeVisible();
});

test('explicit search saves one unreviewed paper and respects removal across more results, retries and reload', async ({page}) => {
  let calls=0;
  const records=Array.from({length:6},(_,i)=>({ id:'https://openalex.org/W'+(123+i),display_name:'Campus record '+i,
    publication_year:2025,doi:null,authorships:[],is_retracted:i===0 }));
  await page.route('https://api.openalex.org/works?**',route=>{
    const results = ++calls===1 ? [] : records;
    return route.fulfill({json:{meta:{count:results.length},results}});
  });
  await page.goto('./#primer');
  const journey=page.locator('.topic-explorer');
  await journey.getByRole('button',{name:/Computing & engineering/}).click();
  await journey.getByRole('button',{name:'Machine learning'}).click();
  await journey.getByRole('button',{name:'Explore papers'}).click();
  const find=journey.getByRole('button',{name:'Find papers',exact:true});
  await expect(find).toBeEnabled();
  expect(calls).toBe(0);
  const draft=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('atlas-journey-v1')!));
  await find.click();
  await expect(journey.getByText(/No records returned/)).toBeVisible();
  expect((await draft()).papers).toHaveLength(0);
  await find.click();
  await expect(journey.getByText('First paper added. You can change it.')).toBeVisible();
  await expect(journey.getByText(/Retracted paper/)).toBeVisible();
  expect((await draft()).papers).toMatchObject([{title:'Campus record 1',decision:'unreviewed',reason:''}]);
  await journey.getByRole('button',{name:'Show more papers'}).click();
  await expect(journey.getByRole('article')).toHaveCount(6);
  await page.reload();
  await journey.getByText('In this draft · 1').click();
  await journey.getByRole('button',{name:'Remove Campus record 1'}).click();
  await page.reload();
  await find.click();
  await expect(journey.getByRole('article')).toHaveCount(4);
  expect((await draft()).papers).toHaveLength(0);
  await journey.getByRole('article').filter({hasText:'Campus record 2'}).getByRole('button',{name:'Save',exact:true}).click();
  await expect(journey.getByRole('button',{name:'Saved',exact:true})).toHaveCount(1);
  expect((await draft()).papers).toMatchObject([{title:'Campus record 2',decision:'unreviewed'}]);
});

test('a failed first-paper write shows the draft warning and never reports a saved result', async ({page}) => {
  await page.addInitScript(() => {
    const store = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'atlas-journey-v1' && JSON.parse(value).papers.length) throw new DOMException('Full','QuotaExceededError');
      return store.call(this,key,value);
    };
  });
  await page.route('https://api.openalex.org/works?**',route=>route.fulfill({json:{meta:{count:1},results:[
    {id:'https://openalex.org/W123',display_name:'Campus apps',publication_year:2025,doi:null,authorships:[]}]}}));
  await page.goto('./#primer');
  const journey=page.locator('.topic-explorer');
  await journey.getByRole('button',{name:'Student wellbeing'}).click();
  await journey.getByRole('button',{name:'Explore papers'}).click();
  await journey.getByRole('button',{name:'Find papers',exact:true}).click();
  await expect(journey.getByRole('alert')).toContainText('could not save the draft');
  await expect(journey.getByText(/First paper added/)).toHaveCount(0);
  await expect(journey.getByRole('button',{name:'Saved',exact:true})).toHaveCount(0);
  await journey.getByRole('button',{name:'Selected'}).click();
  await expect(journey.getByRole('alert')).toHaveCount(0);
});
