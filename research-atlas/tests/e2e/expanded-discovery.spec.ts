import {expect,test} from '@playwright/test';
import portraits from '../../src/lib/portraits-v1.json';

test('verified portraits and numbered batches retain results on rate limits',async({page},info)=>{
  let blocked=true;
  await page.route('https://api.openalex.org/authors?**',route=>{
    const params=new URL(route.request().url()).searchParams;
    const size=Number(params.get('per_page')), more=params.get('page')==='2';
    expect(params.has('cursor')).toBe(false);
    if(more && blocked)return route.fulfill({status:429});
    const results=Array.from({length:size},(_,index)=>{
      const i=index+(more?size-1:0), record=portraits[i];
      return {id:'https://openalex.org/'+(record?.id ?? 'A'+i),display_name:'Researcher '+i,orcid:i===4?portraits[0].orcid:record?.orcid};
    });
    return route.fulfill({json:{results,meta:{count:240}}});
  });
  await page.goto('./#paper-search?section=scholars');
  await expect(page.getByRole('link',{name:/View QS ranking/}).first()).toHaveAttribute('href',/university-dhaka/);
  await page.getByRole('button',{name:'Researchers',exact:true}).click();
  await page.getByLabel('Researcher name').fill('Researcher');
  await page.getByLabel('Researcher name').press('Enter');
  await page.getByLabel('Researchers per page').selectOption('20');
  await expect(page.getByText(/20 loaded of 240/)).toBeVisible();
  await expect(page.locator('.scholar-portrait')).toHaveCount(portraits.length-1);
  if(process.env.ATLAS_CAPTURE) {
    await page.locator('.scholar-portrait').first().scrollIntoViewIfNeeded();
    await page.evaluate(()=>window.scrollBy(0,250));
    await page.screenshot({path:process.env.ATLAS_CAPTURE+'/'+info.project.name+'-portraits.png'});
  }
  const more=page.getByRole('button',{name:'Load more researchers'});
  await more.click();
  await expect(page.getByRole('alert')).toContainText('request limit');
  blocked=false;
  await more.click();
  await expect(page.getByText(/39 loaded of 240/)).toBeVisible();
  await page.getByLabel('Researchers per page').selectOption('100');
  await expect(page.getByText(/100 loaded of 240/)).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
});

test('expanded match examines multiple pages and filters more than six venues',async({page},info)=>{
  await page.route('https://api.openalex.org/works?**',route=>{
    const params=new URL(route.request().url()).searchParams;
    const n=Number(params.get('page')||1),size=Number(params.get('per_page'));
    return route.fulfill({json:{meta:{count:300},results:Array.from({length:size},(_,i)=>{
      const j=(n-1)*size+i;
      return {id:'https://openalex.org/W'+(j+1),display_name:'Study '+j,publication_year:2025,authorships:[],doi:'https://doi.org/10.1234/study'+j,
        primary_location:{source:{display_name:'Journal '+j%15,type:'journal',host_organization_name:'Publisher '+j%3}}};
    })}});
  });
  await page.goto('./#publish-hub?tool=match');
  await page.getByRole('button',{name:'Enter details manually'}).click();
  await page.getByLabel('Search depth').selectOption('200');
  await page.getByLabel('Query to send to OpenAlex').fill('urban research');
  await page.getByRole('button',{name:'Find candidate journals'}).click();
  await expect(page.getByText(/Examined 200 of up to 200 requested records · 200 unique eligible papers · 15 candidate journals/)).toBeVisible();
  if(process.env.ATLAS_CAPTURE)await page.screenshot({path:process.env.ATLAS_CAPTURE+'/'+info.project.name+'-match.png'});
  await page.getByText('Next journals').click();
  await expect(page.getByText('Journal 14',{exact:true}).first()).toBeVisible();
  await page.getByText(/Filter journals/).click();
  await page.getByRole('combobox',{name:'Publisher',exact:true}).selectOption('Publisher 2');
  await expect(page.getByText(/5 displayed/)).toBeVisible();
});

test('paper hints use explicit opt-in and distinguish topics from works',async({page},info)=>{
  await page.route('https://api.openalex.org/autocomplete/**',route=>{
    const topic=route.request().url().includes('/topics');
    return route.fulfill({json:{results:[{id:'https://openalex.org/'+(topic?'T1':'W1'),display_name:'Urban forestry'}]}});
  });
  await page.goto('./#paper-search');
  await page.getByText('Search suggestions',{exact:true}).click();
  await page.getByLabel('Send typed terms',{exact:false}).check();
  await page.getByLabel('Search literature',{exact:true}).fill('urban');
  await expect(page.getByRole('link',{name:/Paper · Urban forestry/})).toHaveAttribute('href','https://openalex.org/W1');
  if(process.env.ATLAS_CAPTURE)await page.screenshot({path:process.env.ATLAS_CAPTURE+'/'+info.project.name+'-hints.png'});
  await page.getByRole('button',{name:'Topic · Urban forestry'}).press('Enter');
  await expect(page.getByLabel('Search literature',{exact:true})).toHaveValue('Urban forestry');
});
