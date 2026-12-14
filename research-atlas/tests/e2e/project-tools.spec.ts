import { expect, test } from '@playwright/test';
import { createProject, paperSchema } from '../../src/lib/model';
import { showBackups } from '../mobile-controls';
import { setWorkspaceMode } from './workspace-mode';

test('daily plan, views, evidence, library and publication tools persist', async ({page}, info) => {
  test.setTimeout(90000);
  page.setDefaultTimeout(6000);
  const project = createProject('Urban studies');
  project.objectives = 'Original research aims';
  project.papers = ['Commuters','Residents'].map(title => paperSchema.parse({
    id:title, title, authors:'Example', journal:'Original', year:2024, url:'https://example.org', source:'RIS', doi:null, oa:null,
  }));
  const go = async (hash:string) => { await page.goto('./#'+hash); };
  const button = (name:string) => page.getByRole('button',{name,exact:true});
  const dailyPlan = page.locator('section[aria-label="Today"]');
  await go('overview');
  await expect(page.getByRole('heading', { name: 'Start your research' })).toBeVisible();
  await expect(dailyPlan).toHaveCount(0);
  await go('projects');
  await showBackups(page);
  await page.getByLabel('Import backup',{exact:true}).setInputFiles({
    name:'tools.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify({schemaVersion:1, exportedAt:new Date().toISOString(), projects:[project]})),
  });
  await button('Import as new copies').click();
  await page.getByRole('heading',{name:'Urban studies (imported)'}).waitFor();
  await go('overview');
  await expect(page.getByRole('button', { name: /Continue Research.*Urban studies/ })).toBeVisible();
  await expect(dailyPlan).toHaveCount(0);
  await go('roadmap');
  await page.getByText('My plan — timeline, budget & submission', { exact: true }).click();
  await expect(dailyPlan.getByText('Upcoming deadlines', { exact: true })).toBeVisible();
  await expect(dailyPlan.getByText('Recent activity', { exact: true })).toBeVisible();
  await dailyPlan.getByLabel(/Objective for Urban/).fill('Check sample');
  await dailyPlan.getByRole('button', { name: 'Add objective' }).click();
  await dailyPlan.getByLabel('Check sample').check();
  await go('overview');
  await setWorkspaceMode(page,'expert');
  await expect(dailyPlan.getByLabel('Check sample')).toBeChecked();
  await setWorkspaceMode(page,'guided');
  await expect(dailyPlan).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Continue Research.*Urban studies/ })).toBeVisible();
  await setWorkspaceMode(page,'expert');
  await expect(dailyPlan.getByLabel('Check sample')).toBeChecked();
  await page.getByText('Customize workspace',{exact:true}).click();
  await page.getByLabel('Pin Open Evidence Desk').check();
  await page.getByLabel('View name').fill('Synthesis');
  await button('Save view').click();
  await page.reload();
  await expect(page.getByLabel('Check sample')).toBeChecked();
  await page.getByRole('region',{name:'Today'}).getByRole('button',{name:'Open Evidence Desk'}).click();
  await page.getByText(/Synthesis matrix ·/).click();
  await page.getByLabel('Commuters (2024)').check();
  await page.getByLabel('Residents (2024)').check();
  await page.getByLabel('Where do the findings disagree?').fill('Opposite effects');
  await button('Record contradiction').click();
  await expect(page.getByText('Opposite effects')).toBeVisible();
  await page.locator('.tool-scroll').scrollIntoViewIfNeeded();
  await page.screenshot({path:info.outputPath('matrix.png'),scale:'css'});
  await go('library');
  await button('☆ Favorite').first().click();
  await page.getByLabel('Smart collection').selectOption('favorites');
  await expect(page.locator('.library-record')).toHaveCount(1);
  await page.getByLabel('Smart collection').selectOption('');
  await page.getByText('Batch metadata correction').click();
  const batch=page.locator('details').filter({has:page.getByText('Batch metadata correction')});
  await batch.getByRole('checkbox').first().check();
  await batch.getByRole('checkbox').last().check();
  await page.getByLabel('Corrected journal').fill('Urban Review');
  await button('Apply to 2 project copies').click();
  await expect(batch.getByText(/Urban Review/)).toHaveCount(2);
  await go('publish-hub?tool=submission');
  await page.getByText(/Submission timeline ·/).click();
  await page.getByLabel('Submission venue',{exact:true}).fill('Urban Review');
  await page.getByRole('combobox',{name:'Submission stage',exact:true}).selectOption('Submitted');
  await button('Record status').click();
  await expect(page.getByText(/Submission timeline · 1/)).toBeVisible();
  await go('writing');
  await page.getByText(/Equations, captions/).click();
  await page.getByLabel('Comment',{exact:true}).fill('Review sampling');
  await button('Add section comment').click();
  await expect(page.getByText('Review sampling')).toBeVisible();
  await go('guide');
  await page.getByText(/Discipline practice/).click();
  await button('Compare with similar shops without the campaign').click();
  await expect(page.getByText('Correct',{exact:true})).toBeVisible();
});

test('saved queries detect a previously unseen paper', async ({page}) => {
  let n=1;
  await page.route('https://api.openalex.org/works?**', route => route.fulfill({json:{meta:{count:1},results:[
    {id:'https://openalex.org/W'+n,display_name:'Result '+n+' mobility workers',doi:null,publication_year:2025,cited_by_count:1}
  ]}}));
  await page.goto('./#paper-search');
  await page.getByText(/Advanced query & saved/).click();
  await page.getByLabel('Required terms').fill('mobility');
  await page.getByLabel('Alternatives, comma separated').fill('students,workers');
  await page.getByRole('button',{name:'Use query'}).click();
  await expect(page.getByLabel('Search literature',{exact:true})).toHaveValue('mobility AND (students OR workers)');
  await page.getByRole('button',{name:'Search papers',exact:true}).click();
  await page.getByRole('button',{name:'Save current search'}).click();
  n=2;
  await page.getByLabel('Check for new papers on opening').check();
  await page.reload();
  await expect(page.getByText(/1 unseen result · Result 2/)).toBeVisible();
});
