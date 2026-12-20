import { chooseHomeMenuItem, showHomeTools } from '../mobile-controls';
import { expect, test } from '@playwright/test';

const widths = [320,360,375,384,390,412,430,480,540,600,640,768,820,834,900,1024,1100,1280,1366,1440,1536,1920,2560,3440];

test('primary workspace surfaces reflow across the full width matrix', async ({page}, info) => {
  test.skip(info.project.name === 'mobile', 'The desktop context sweeps compact through ultrawide layouts');
  test.setTimeout(90000);
  for (const route of ['overview','guide','paper-search','library','publish-hub','preferences']) {
    await page.goto('./#'+route);
    await expect(page.locator('main h1').first()).toBeVisible();
    if (route === 'overview') await showHomeTools(page);
    if (route === 'guide') await page.getByRole('button',{name:'Research guides',exact:true}).click();
    for (const width of widths) {
      await page.setViewportSize({width,height:width<600?820:960});
      await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth - innerWidth),{
        message: route+' at '+width+' px',
      }).toBeLessThanOrEqual(1);
      if (route === 'guide') {
        await expect.poll(()=>page.getByRole('navigation',{name:'Research planner sections'}).evaluate(nav =>
          nav.scrollWidth - nav.clientWidth,
        ),{message:'Learning navigation fits at '+width+' px'}).toBeLessThanOrEqual(1);
      }
      if (route === 'overview') {
        await expect.poll(()=>page.locator('.refined-home .refined-tile').evaluateAll(cards =>
          cards.length === 3 && cards.every(card => {
            const [,label,arrow] = Array.from(card.children).map(child=>child.getBoundingClientRect());
            return label.right <= arrow.left &&
              Math.abs(label.top + label.height/2 - arrow.top - arrow.height/2) <= 1;
          }),
        ),{message:'Guided card controls align at '+width+' px'}).toBe(true);
      }
    }
  }
});

test('creation menu opens Manuscript Studio and preserves its editor across layout changes', async ({page}, info) => {
  await page.goto('./#overview');
  const mobile = info.project.name === 'mobile';
  const opener = page.getByRole('button', { name: mobile ? 'New' : 'More', exact: true });
  const openCreation = () => mobile ? opener.click() : chooseHomeMenuItem(page, 'Creation options');
  await openCreation();
  const menu = page.getByRole('dialog',{name:'Start research'});
  await expect(menu.getByRole('button',{name:'New manuscript'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
  await openCreation();
  await menu.getByRole('button',{name:'New manuscript'}).click();
  const entry = page.getByRole('dialog',{name:/Manuscript Studio/i});
  await entry.getByRole('button',{name:/create|start.*project/i}).click();
  await page.getByLabel('Working title').fill('Responsive manuscript fixture');
  await page.getByRole('button',{name:'Create project',exact:true}).click();
  const draft=page.getByRole('textbox',{name:'Section draft',exact:true});
  await draft.fill('Writing stays available after a viewport change.');
  for (const width of [834,390,1280]) {
    await page.setViewportSize({width,height:width===390?520:900});
    await expect(draft).toHaveText('Writing stays available after a viewport change.');
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  }
});

test('the Discover tutorial turns a chosen example into a real search', async ({page}) => {
  await page.route('https://api.openalex.org/**', route => route.fulfill({json:{meta:{count:0, next_cursor:null},results:[]}}));
  await page.goto('./#paper-search');
  await page.getByRole('button',{name:'Show me how on this page',exact:true}).click();
  const lesson = page.getByRole('dialog',{name:'Search for papers'});
  await lesson.getByText('Try a search',{exact:true}).click();
  await lesson.getByRole('button',{name:'students',exact:true}).click();
  await expect(lesson.getByRole('status')).toContainText('Add the group and setting');
  await lesson.getByRole('button',{name:'commuter students campus study spaces',exact:true}).click();
  await expect(lesson.getByRole('status')).toContainText('combines a group and setting');
  await lesson.getByRole('button',{name:'Run example in Discover'}).click();
  await expect(page.getByRole('textbox',{name:'Search literature'})).toHaveValue('commuter students campus study spaces');
  await expect(lesson).toHaveCount(0);
});
