import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const ror = 'https://ror.org/05wv2vq37';
const university = { id: 'https://openalex.org/I1', ror, display_name: 'University of Dhaka', country_code: 'BD', type: 'education' };
const field = { id: 'https://openalex.org/fields/23', display_name: 'Environmental Science' };
const topic = { id: 'https://openalex.org/T13801', display_name: 'Urban Arborization', field };
const researcher = { id: 'https://openalex.org/A1', display_name: 'Alex Rahman', orcid: 'https://orcid.org/0000-0002-1825-0097',
  last_known_institutions: [university], affiliations: [{ institution: university, years: [2021, 2022] }], topics: [topic], works_count: 21, cited_by_count: 49, summary_stats: { h_index: 3 } };
const work = (number: number) => ({
  id: 'https://openalex.org/W' + number, display_name: 'Urban canopy study ' + number, publication_year: 2023, publication_date: '2023-03-14',
  doi: 'https://doi.org/10.1234/canopy-' + number, authorships: [{ author: { display_name: 'Alex Rahman' } }],
  primary_location: { source: { id: 'https://openalex.org/S7', display_name: 'Nature', type: 'journal', issn_l: '0028-0836' } },
  cited_by_count: 4, type: 'article', is_retracted: false,
});

async function mockScholars(page: Page) {
  await page.route('https://api.ror.org/v2/organizations?**', route => route.fulfill({ json: {
    items: [{ id: ror, names: [{ value: 'University of Dhaka', types: ['ror_display'] }, { value: 'DU', types: ['acronym'] }],
      locations: [{ geonames_details: { country_name: 'Bangladesh' } }], types: ['education'] }],
  } }));
  await page.route('https://api.openalex.org/**', route => {
    const { pathname, searchParams } = new URL(route.request().url());
    if (pathname === '/autocomplete/institutions') return route.fulfill({ json: { results: [{ id: university.id, display_name: university.display_name, external_id: ror, hint: 'Dhaka, Bangladesh' }] } });
    if (pathname === '/autocomplete/authors') return route.fulfill({ json: { results: [{ id: 'https://openalex.org/A5086198262', display_name: 'Yoshua Bengio', hint: 'Université de Montréal' }] } });
    if (pathname === '/autocomplete/topics') return route.fulfill({ json: { results: [topic] } });
    if (pathname === '/institutions') return route.fulfill({ json: { results: [university] } });
    if (pathname === '/authors') return route.fulfill({ json: { meta: { count: 2 }, results: [researcher, { ...researcher, id: 'https://openalex.org/A2', orcid: null }] } });
    if (pathname === '/authors/A1') return route.fulfill({ json: { ...researcher, counts_by_year: [{ year: 2024, works_count: 3, cited_by_count: 10 }] } });
    if (pathname === '/authors/A5086198262') return route.fulfill({ json: { ...researcher, id: 'https://openalex.org/A5086198262', display_name: 'Yoshua Bengio', orcid: 'https://orcid.org/0000-0002-9322-3515' } });
    if (pathname === '/topics') return route.fulfill({ json: { results: [topic] } });
    if (pathname === '/works') {
      if (searchParams.get('filter')?.includes('from_publication_date')) return route.fulfill({ json: { meta: { count: 1 }, results: [work(1)] } });
      return route.fulfill({ json: { meta: { count: 21 }, results: [work(searchParams.get('page') === '2' ? 2 : 1)] } });
    }
    return route.fulfill({ status: 404 });
  });
}

async function search(page: Page, label: string, input: string) {
  const searchBox = page.getByRole('combobox', { name: label });
  await searchBox.fill(input);
  await searchBox.press('Enter');
}

test('Scholars resolves an institution, opens a distinct author, pages and saves through Library', async ({ page }) => {
  await mockScholars(page);
  await page.goto('./#paper-search');
  await page.getByRole('button', { name: 'Scholars', exact: true }).click();
  await search(page, 'Institution name', 'University of Dhaka');
  await page.getByRole('button', { name: 'University of Dhaka', exact: true }).click();
  const profile = page.getByRole('button', { name: 'View researcher Alex Rahman A1' });
  await expect(profile).toBeVisible();
  await expect(page.getByRole('button', { name: 'View researcher Alex Rahman A2' })).toBeVisible();
  await profile.click();
  await expect(page.getByRole('link', { name: 'ORCID · 0000-0002-1825-0097' })).toBeVisible();
  await expect(page.getByText('University of Dhaka · 2021, 2022')).toBeVisible();
  await page.getByRole('button', { name: 'Metrics', exact: true }).click();
  await page.getByRole('button', { name: 'Analyze portfolio' }).click();
  await expect(page.getByText('Complete OpenAlex retrieval')).toBeVisible();
  await expect(page.getByText('ranking-2026-r1', { exact: false })).toBeVisible();
  await expect(page.getByLabel('POSI Citation Quartile counts and shares')).toContainText('C-Q1');
  await page.getByRole('button', { name: 'Publications', exact: true }).click();
  const paper = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Urban canopy study 1' }) });
  await paper.getByRole('button', { name: 'Preview paper' }).click();
  const dialog = page.getByRole('dialog', { name: 'Paper preview' });
  await expect(dialog.getByText('Urban canopy study 1')).toBeVisible();
  await dialog.getByRole('button', { name: 'Close Paper preview' }).click();
  await expect(paper.getByRole('button', { name: 'Preview paper' })).toBeFocused();
  await paper.getByRole('button', { name: 'Save to Library' }).click();
  await expect(paper.getByRole('button', { name: 'Saved to Library' })).toBeDisabled();
  await page.getByRole('button', { name: 'Load more publications' }).click();
  await expect(page.getByRole('heading', { name: 'Urban canopy study 2' })).toBeFocused();
  await expect(paper).toBeVisible();
  await page.getByRole('button', { name: 'Back to scholars' }).click();
  await expect(profile).toBeFocused();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Alex Rahman', exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Publications', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Saved to Library' })).toBeDisabled();
  await page.goto('./#library');
  await expect(page.getByText('Urban canopy study 1', { exact: true }).first()).toBeVisible();
  await page.goto('./#paper-search?section=scholars&author=A1');
  await page.getByRole('button', { name: 'Publications', exact: true }).click();
  await page.getByRole('button', { name: 'Save paper to a new project' }).click();
  await page.getByRole('button',{name:/^Set up manually/}).click();
  await page.getByLabel('Working title').fill('Urban Forestry Study');
  await page.getByRole('button', { name: 'Create project', exact: true }).click();
  await expect(page.getByText('Urban canopy study 1', { exact: true }).first()).toBeVisible();
  await page.goto('./#paper-search?section=scholars&author=A1');
  await page.getByRole('button', { name: 'Publications', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Saved to project' })).toBeDisabled();
});

test('interrupted publications remain usable across rate limit, offline and retry', async ({ page, context }) => {
  await mockScholars(page);
  let attempts = 0;
  await page.route('https://api.openalex.org/works?**', async route => {
    const params = new URL(route.request().url()).searchParams;
    if (params.get('page') !== '2') return route.fallback();
    attempts++;
    if (attempts === 1) return route.fulfill({ status: 429, json: {} });
    if (attempts < 4) return route.fulfill({ status: 503, json: {} });
    return route.fallback();
  });
  await page.goto('./#paper-search?section=scholars&author=A1');
  await page.getByRole('button', { name: 'Publications', exact: true }).click();
  const more = page.getByRole('button', { name: 'Load more publications' });
  const first = page.getByRole('heading', { name: 'Urban canopy study 1' });
  await expect(first).toBeVisible();
  await more.click();
  await expect(page.getByRole('alert')).toContainText('request limit');
  await expect(first).toBeVisible();
  await more.click();
  await expect(page.getByRole('alert')).toContainText('503');
  await expect(first).toBeVisible();
  await context.setOffline(true);
  await more.click();
  await expect(page.getByRole('alert')).toContainText('offline');
  await expect(first).toBeVisible();
  await context.setOffline(false);
  await more.click();
  await expect(first).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Urban canopy study 2' })).toBeVisible();
});

test('topic and researcher search, filter sheet, cancellation and responsive widths', async ({ page }, testInfo) => {
  await mockScholars(page);
  await page.addInitScript(() => localStorage.setItem('atlas-workspace-preferences', JSON.stringify({ theme: 'dark' })));
  let finishOldSearch = () => {};
  await page.route('https://api.openalex.org/authors?**', async route => {
    if (new URL(route.request().url()).searchParams.get('search') !== 'Old name') return route.fallback();
    await new Promise<void>(resolve => { finishOldSearch = resolve; });
    await route.fulfill({ json: { results: [{ ...researcher, display_name: 'Stale profile' }] } }).catch(() => {});
  });
  await page.goto('./#paper-search?section=scholars');
  await page.getByRole('button', { name: 'Topics', exact: true }).click();
  await search(page, 'Topic keywords', 'urban forestry');
  await page.getByRole('button', { name: 'Urban Arborization' }).click();
  await expect(page.getByText('Researcher associations · Urban Arborization')).toBeVisible();
  const filters = page.getByRole('button', { name: 'Filters', exact: true });
  await filters.click();
  const dialog = page.getByRole('dialog', { name: 'Researcher filters' });
  await expect(dialog.getByLabel('Affiliation country')).toBeFocused();
  const accessibility = await new AxeBuilder({ page }).include('dialog[open]').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(accessibility.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) }))).toEqual([]);
  await dialog.getByRole('button', { name: 'Close Researcher filters' }).click();
  await expect(filters).toBeFocused();
  await filters.click();
  await dialog.getByLabel('Affiliation country').selectOption('BD');
  await dialog.getByLabel('Topic or discipline').selectOption('field');
  const filtered = page.waitForRequest(request => new URL(request.url()).searchParams.get('filter') === 'last_known_institutions.country_code:BD,topics.field.id:23');
  await dialog.getByRole('button', { name: 'Apply filters' }).click();
  await filtered;
  await expect(page.getByText('Researcher associations · Environmental Science')).toBeVisible();
  await page.getByRole('button', { name: 'Researchers', exact: true }).click();
  const old = page.waitForRequest(request => new URL(request.url()).searchParams.get('search') === 'Old name');
  await search(page, 'Researcher name', 'Old name');
  await old;
  await search(page, 'Researcher name', 'Alex Rahman');
  await expect(page.getByRole('button', { name: 'View researcher Alex Rahman A1' })).toBeVisible();
  finishOldSearch();
  await expect(page.getByRole('button', { name: /Stale profile/ })).toHaveCount(0);
  for (const width of testInfo.project.name === 'mobile' ? [320, 360, 390] : [768, 1280, 1440]) {
    await page.setViewportSize({ width, height: 810 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
  }
});

test('live suggestions choose canonical entities and show licensed portraits', async ({ page }) => {
  await mockScholars(page);
  await page.goto('./#paper-search?section=scholars');
  await expect(page.getByRole('heading', { name: 'Suggested institutions' })).toBeVisible();
  const institution = page.getByRole('combobox', { name: 'Institution name' });
  await institution.fill('University of Dha');
  await expect(page.getByRole('option', { name: /University of Dhaka/ })).toBeVisible();
  await institution.press('ArrowDown');
  await expect(institution).toHaveAttribute('aria-activedescendant', /.+/);
  await institution.press('Enter');
  await expect(page.getByRole('region', { name: 'Researchers', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Researchers', exact: true }).click();
  const author = page.getByRole('combobox', { name: 'Researcher name' });
  await author.fill('Yoshua Ben');
  await expect(page.getByRole('option', { name: /Yoshua Bengio/ })).toBeVisible();
  await author.press('Escape');
  await expect(author).toHaveAttribute('aria-expanded', 'false');
  await author.press('ArrowDown');
  await page.getByRole('option', { name: /Yoshua Bengio/ }).click();
  await expect(page).toHaveURL(/author=A5086198262/);
  const portrait = page.getByRole('link', { name: /Portrait credit/ }).locator('img');
  await expect.poll(async () => await portrait.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Profiles & IDs' }).click();
  await expect(page.getByRole('link', { name: 'Official university profile' })).toBeVisible();
  await page.getByRole('button', { name: 'Back to scholars' }).click();
  await page.getByRole('button', { name: 'Topics', exact: true }).click();
  await page.getByRole('combobox', { name: 'Topic keywords' }).fill('Urban arbo');
  await page.getByRole('option', { name: /Urban Arborization/ }).click();
  await expect(page.getByText('Researcher associations · Urban Arborization')).toBeVisible();
});

test('analyze an explicit sample and reuse the detailed result on return', async ({ page }) => {
  await mockScholars(page);
  await page.goto('./#paper-search?section=scholars');
  await page.getByRole('button', { name: 'Researchers', exact: true }).click();
  await search(page, 'Researcher name', 'Alex Rahman');
  const first = page.getByRole('listitem').filter({ has: page.getByRole('button', { name: 'View researcher Alex Rahman A1' }) });
  await first.getByRole('button', { name: 'Analyze portfolio for Alex Rahman' }).click();
  await expect(first.getByText(/Retrieved sample/)).toBeVisible();
  await first.getByRole('button', { name: 'Show citations' }).click();
  await expect(first.getByText(/Known lifetime citations/)).toBeVisible();
  await first.getByRole('button', { name: 'View researcher Alex Rahman A1' }).click();
  await page.getByRole('button', { name: 'Metrics', exact: true }).click();
  await expect(page.getByRole('img', { name: 'Citations received by year, OpenAlex author activity' })).toBeVisible();
  await page.getByRole('button', { name: 'Analyze portfolio' }).click();
  await expect(page.getByText('Complete OpenAlex retrieval')).toBeVisible();
  await page.getByRole('button', { name: 'Back to scholars' }).click();
  await expect(first.getByText(/Full OpenAlex retrieval/)).toBeVisible();
});

test('researcher and institution bookmarks save without a project and reopen by identifier', async ({ page, context }, info) => {
  test.setTimeout(65_000);
  await mockScholars(page);
  await page.goto('./#paper-search?section=scholars');
  const save = (name: string) => page.getByRole('button', { name: 'Save to Library · ' + name, exact: true });
  const openLibrary = () => page.getByRole('button', { name: 'View Library', exact: true }).click();
  const institutionName = 'University of Dhaka';

  const providerRequests: string[] = [];
  page.on('request', request => {
    if (/api[.](openalex[.]org|ror[.]org)/.test(request.url())) providerRequests.push(request.url());
  });
  await save(institutionName).click();
  await expect(save(institutionName)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByText('Saved to Library', { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/section=scholars$/);
  expect(providerRequests).toEqual([]);
  await search(page, 'Institution name', institutionName);
  const matched = page.getByRole('button', { name: institutionName, exact: true });
  await expect(save(institutionName)).toHaveAttribute('aria-pressed', 'true');
  await save(institutionName).click();
  await expect(save(institutionName)).toHaveAttribute('aria-pressed', 'false');
  await save(institutionName).click();
  await expect(page.getByText('Saved to Library', { exact: true })).toBeVisible();
  await matched.click();
  const institutionHeader = page.locator('.scholar-institution-hero');
  const institutionSave = institutionHeader.getByRole('button', { name: 'Save to Library · ' + institutionName });
  await expect(institutionSave).toHaveAttribute('aria-pressed', 'true');
  await institutionSave.click();
  await institutionSave.click();
  await expect(institutionSave).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Save to Library · Alex Rahman' })).toHaveCount(2);
  const firstAuthor = page.locator('.scholar-card').filter({ has: page.getByRole('button', { name: 'View researcher Alex Rahman A1', exact: true }) });
  const secondAuthor = page.locator('.scholar-card').filter({ has: page.getByRole('button', { name: 'View researcher Alex Rahman A2', exact: true }) });
  await firstAuthor.getByRole('button', { name: 'Save to Library · Alex Rahman', exact: true }).click();
  await expect(secondAuthor.getByRole('button', { name: 'Save to Library · Alex Rahman', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await firstAuthor.getByRole('button', { name: 'View researcher Alex Rahman A1', exact: true }).click();
  await expect(save('Alex Rahman')).toHaveAttribute('aria-pressed', 'true');
  await save('Alex Rahman').click();
  await expect(save('Alex Rahman')).toHaveAttribute('aria-pressed', 'false');
  await save('Alex Rahman').click();
  await openLibrary();

  const cards = page.locator('.library-scholar-card');
  await expect(page).toHaveURL(/#library\?category=researchers$/);
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText('Urban Arborization');
  await expect(cards).toContainText(institutionName);
  await page.reload();
  await expect(cards).toHaveCount(1);
  // Provider outages do not remove the locally stored metadata.
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Institutions', exact: true }).click();
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText('Bangladesh');
  await page.getByRole('button', { name: 'Researchers', exact: true }).click();
  await expect(cards).toContainText('Alex Rahman');
  await context.setOffline(false);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  if (process.env.ATLAS_CAPTURE) await page.screenshot({ path: process.env.ATLAS_CAPTURE + '/' + info.project.name + '-bookmarks.png' });
  await page.getByRole('button', { name: 'View profile · Alex Rahman', exact: true }).click();
  await expect(page).toHaveURL(/section=scholars&author=A1$/);
  await expect(save('Alex Rahman')).toHaveAttribute('aria-pressed', 'true');

  await page.goto('./#library?category=institutions');
  await expect(cards).toHaveCount(1);
  await page.getByRole('button', { name: 'Explore institution · ' + institutionName }).click();
  await expect(page).toHaveURL(/institution=https%3A%2F%2Fror[.]org%2F05wv2vq37$/);
  await expect(institutionHeader.getByRole('heading', { name: institutionName })).toBeVisible();
  await page.goto('./#library?category=institutions');
  await page.goto('./#library');
  await expect(page.getByText('Your Library starts with a source')).toBeVisible();
  // Guided shortcuts must preserve the canonical identifier even without a project.
  await page.goto('./#overview');
  await page.getByRole('button',{name:/^Change language/}).click();
  await page.getByRole('button',{name:'Easy English'}).click();
  for(const [label,task] of [['Browse publications','publications'],['Find publications on my topic','topic']]){
    await page.goto('./#library?category=researchers');
    await cards.getByRole('button',{name:label}).click();
    expect(new URLSearchParams(page.url().split('?')[1]).get('author')).toBe('A1');
    expect(new URLSearchParams(page.url().split('?')[1]).get('task')).toBe(task);
    await expect(page.getByRole('region',{name:'Researcher publications'})).toBeVisible();
  }
  await page.goto('./#library?category=institutions');
  await cards.getByRole('button',{name:'Find researchers in my subject'}).click();
  await expect(page.getByText(/Edit the keywords and search/)).toBeVisible();
  expect(new URLSearchParams(page.url().split('?')[1]).get('institution')).toBe('https://ror.org/05wv2vq37');
  await page.goto('./#library?category=institutions');
  await page.getByRole('button', { name: 'Unsave from Library · ' + institutionName }).click();
  await expect(page.getByText('No saved institutions yet')).toBeVisible();
  await expect(page.locator('.is-saved')).toBeAttached();
  await page.reload();
  await expect(page.getByText('No saved institutions yet')).toBeVisible();
  await page.goto('./#library');
  await expect(page.getByRole('button', { name: 'Papers', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText("You haven't saved any papers yet.")).toBeVisible();
  await expect(page.getByRole('link',{name:'Find my first paper'})).toBeVisible();
});
