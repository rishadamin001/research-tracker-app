import { expect, test } from '@playwright/test';

test('Crossref page failure preserves records and exposes a working manual retry and official fallback', async ({ page }) => {
  let fail = true;
  await page.route('https://api.crossref.org/works?**', route => {
    const offset = Number(new URL(route.request().url()).searchParams.get('offset'));
    if (offset === 20 && fail) return route.abort('failed');
    return route.fulfill({ json: { message: { 'total-results': 60, items: Array.from({ length: 20 }, (_, i) => ({ DOI: `10.1234/test${offset+i}`, title: [`Crossref record ${offset+i}`], type: 'journal-article' })) } } });
  });
  await page.goto('/#paper-search');
  await withSearchSettings(page, () => page.getByLabel('Search source', { exact: true }).selectOption('Crossref'));
  await page.getByRole('textbox', { name: 'Search literature' }).fill('Hypothyroidism');
  await page.getByRole('button', { name: 'Search papers', exact: true }).click();
  await expect(page.locator('article.paper')).toHaveCount(20);
  const controls = page.getByRole('region', { name: 'Search result controls' });
  await controls.getByRole('button', { name: 'Load next page', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Search error' })).toContainText('20 earlier records are still available');
  await expect(page.locator('article.paper')).toHaveCount(20);
  await expect(page.getByRole('link', { name: 'Open keywords on Crossref', exact: true })).toHaveAttribute('href', 'https://search.crossref.org/?q=Hypothyroidism');
  fail = false;
  await page.getByRole('button', { name: 'Retry this page', exact: true }).click();
  await expect(controls).toContainText('20 of 40 results shown');
  await expect(page.locator('article.paper h3').first()).toHaveText('Crossref record 20');
  await controls.getByRole('button', { name: 'Show all retrieved papers', exact: true }).click();
  await expect(page.locator('article.paper')).toHaveCount(40);
  await expect(page.getByRole('region', { name: 'Search error' })).toHaveCount(0);
});

const medical = (start: number, count = 20) => Array.from({ length: count }, (_, i) => ({
  id: String(start + i), source: 'MED', title: `Hypothyroidism study ${start + i}`, authorString: 'Example Author', pubYear: '2025', doi: `10.1234/hypo${start + i}`,
  firstPublicationDate: '2025-02-15', citedByCount: 12, isOpenAccess: 'N',
  journalInfo: { journal: { title: 'Fixture journal', issn: '0272-4944' } }, abstractText: '<p>A source-supplied abstract about thyroid research.</p>',
}));

test('medical search retains its notebook filters while native topic navigation resets them', async ({ page }) => {
  const requests: URL[] = [];
  const topicRequests: URL[] = [];
  await page.route('https://www.ebi.ac.uk/europepmc/webservices/rest/search?**', route => {
    const url = new URL(route.request().url()); requests.push(url);
    const first = url.searchParams.get('cursorMark') === '*';
    return route.fulfill({ json: { hitCount: 60, nextCursorMark: first ? 'next-cursor' : 'third-cursor', resultList: { result: medical(first ? 1 : 21) } } });
  });
  await page.route('https://api.openalex.org/works?**', route => {
    topicRequests.push(new URL(route.request().url()));
    return route.fulfill({ json: { meta: { count: 0 }, results: [] } });
  });
  await page.goto('/#paper-search');
  await withSearchSettings(page, () => page.getByLabel('Search source', { exact: true }).selectOption('Europe PMC'));
  await withSearchSettings(page, () => page.getByLabel('Search source', { exact: true }).selectOption({ label: 'PubMed records · via Europe PMC' }));
  expect(requests).toHaveLength(0);
  await page.getByRole('textbox', { name: 'Search literature' }).fill('Hypothyroidism');
  await page.getByRole('button',{name:/^Filters/}).click();
  await page.getByLabel('Published from', { exact: true }).fill('2020');
  await page.getByRole('checkbox', { name: 'Open access only', exact: true }).check();
  await page.getByLabel('Document type', { exact: true }).selectOption('review');
  await expect(page.getByLabel('Source collection', { exact: true })).toHaveValue('medline');
  await page.getByRole('button',{name:'Done',exact:true}).click();
  await page.getByRole('button', { name: 'Search papers', exact: true }).click();
  const controls = page.getByRole('region', { name: 'Search result controls' });
  await expect(controls).toContainText('Europe PMC reported 60 matches');
  await expect(controls.getByRole('status').filter({ hasText: 'PubMed records · via Europe PMC' })).toBeVisible();
  await expect(page.locator('article.paper')).toHaveCount(20);
  await page.locator('article.paper').first().getByRole('button', { name: 'Save to Library', exact: true }).click();
  await withSearchSettings(page, () => expect(page.getByLabel('Sort papers')).toHaveValue('original'));
  await withSearchSettings(page, () => page.getByLabel('Sort papers').selectOption('original'));
  await expect(page.locator('article.paper h3').first()).toHaveText('Hypothyroidism study 1');
  await page.getByRole('navigation', { name: 'Result pagination' }).getByRole('button', { name: 'Load next page', exact: true }).click();
  await expect(controls).toContainText('20 of 40 results shown');
  await expect(page.locator('article.paper h3').first()).toHaveText('Hypothyroidism study 21');
  await expect(controls).toContainText('20 new records added');
  expect(requests[1].searchParams.get('cursorMark')).toBe('next-cursor');
  expect(requests[0].searchParams.get('query')).toContain('FIRST_PDATE:[2020-01-01');
  expect(requests[0].searchParams.get('query')).toContain('PUB_TYPE:"Review" AND SRC:MED');
  await page.getByRole('button', { name: 'Search history', exact: true }).click();
  await page.getByText('Search activity (1)', { exact: true }).click();
  await page.getByRole('button', { name: 'Reuse search terms and filters', exact: true }).click();
  await withSearchSettings(page, () => expect(page.getByLabel('Search source', { exact: true })).toHaveValue('pubmed'));
  await page.getByRole('button',{name:/^Filters/}).click();
  await expect(page.getByLabel('Published from', { exact: true })).toHaveValue('2020');
  await expect(page.getByRole('checkbox', { name: 'Open access only', exact: true })).toBeChecked();
  await expect(page.getByLabel('Document type', { exact: true })).toHaveValue('review');
  await expect(page.getByLabel('Source collection', { exact: true })).toHaveValue('medline');
  await page.getByRole('button',{name:'Done',exact:true}).click();
  await expect(page.locator('article.paper')).toHaveCount(20);
  expect(requests).toHaveLength(3);
  expect(requests[2].searchParams.get('query')).toContain('FIRST_PDATE:[2020-01-01');
  await expect(page.locator('article.paper').first().getByRole('button', { name: 'Saved to Library', exact: true })).toBeDisabled();
  await withSearchSettings(page, () => page.getByLabel('Search source', { exact: true }).selectOption('Europe PMC'));
  await page.getByRole('button', { name: 'Search papers', exact: true }).click();
  await expect.poll(() => requests.length).toBe(4);
  expect(requests[3].searchParams.get('query')).not.toContain('SRC:MED');
  await page.evaluate(() => { window.location.hash = '#paper-search?topic=Climate+adaptation'; });
  await expect(page.getByRole('textbox', { name: 'Search literature' })).toHaveValue('Climate adaptation');
  await withSearchSettings(page, () => expect(page.getByLabel('Search source', { exact: true })).toHaveValue('OpenAlex'));
  await page.getByRole('button',{name:/^Filters/}).click();
  await expect(page.getByLabel('Published from', { exact: true })).toHaveValue('');
  await expect(page.getByRole('checkbox', { name: 'Open access only', exact: true })).not.toBeChecked();
  await expect(page.getByLabel('Document type', { exact: true })).toHaveValue('');
  await expect(page.getByLabel('Source collection', { exact: true })).toHaveValue('');
  await page.getByRole('button',{name:'Done',exact:true}).click();
  await expect(controls).toContainText('OpenAlex reported 0 matches');
  expect(topicRequests).toHaveLength(1);
  expect(topicRequests[0].searchParams.get('search')).toBe('Climate adaptation');
  expect(topicRequests[0].searchParams.get('filter')).toBeNull();
});

test('cross-provider DOI duplicates keep one saved source and preserve publisher marks and provenance', async ({ page }) => {
  await page.route('https://www.ebi.ac.uk/europepmc/webservices/rest/search?**', route => route.fulfill({ json: { hitCount: 1, resultList: { result: medical(1, 1) } } }));
  await page.route('https://api.crossref.org/works?**', route => route.fulfill({ json: { message: { 'total-results': 1, items: [{ DOI: '10.1234/HYPO1', title: ['Hypothyroidism Crossref record'], type: 'journal-article', publisher: 'Elsevier BV', ISSN: ['0272-4944'], 'container-title': ['Journal of Environmental Psychology'], author: [{ given: 'Example', family: 'Author' }], 'is-referenced-by-count': 0, published: { 'date-parts': [[2025, 2, 15]] } }] } } }));
  await page.goto('/');
  await openProjectDialog(page);
  await page.getByLabel('Working title').fill('Medical search fixture');
  await page.getByRole('button', { name: 'Create project', exact: true }).click();
  await page.goto('/#paper-search');
  await withSearchSettings(page, () => page.getByLabel('Search source', { exact: true }).selectOption('Europe PMC'));
  await page.getByRole('textbox', { name: 'Search literature' }).fill('Hypothyroidism');
  await page.getByRole('button', { name: 'Search papers', exact: true }).click();
  await page.getByRole('button', { name: 'Save paper', exact: true }).click();
  await withSearchSettings(page, () => page.getByLabel('Search source', { exact: true }).selectOption('Crossref'));
  await page.getByRole('button',{name:/^Filters/}).click();
  await expect(page.getByRole('checkbox', { name: 'Open access only', exact: true })).toBeDisabled();
  await page.getByRole('button',{name:'Done',exact:true}).click();

  await page.getByRole('button', { name: 'Search papers', exact: true }).click();
  const paper = page.locator('article.paper').first();
  await expect(paper.getByText('POSI Q1 · 2026', { exact: true })).toBeVisible();
  await expect(paper.locator('.publication-mark img')).toHaveAttribute('src', /elsevier\.svg$/);
  await paper.getByText('Citation and cost details', { exact: true }).click();
  await expect(paper.getByText(/Citation metadata: Crossref/)).toBeVisible();
  await expect(paper.getByText('0', { exact: true })).toBeVisible();
  await expect(paper.getByRole('button', { name: 'Saved: Hypothyroidism Crossref record', exact: true })).toBeDisabled();
  await page.goto('/#library');
  await expect(page.getByRole('status').filter({ hasText: '1 unique reference' })).toBeVisible();
});

test('external scholarly search links carry the entered query without importing or scraping results', async ({ page }) => {
  await page.goto('/#paper-search');
  await page.getByRole('textbox', { name: 'Search literature' }).fill('Hypothyroidism & pregnancy');
  await page.getByText('Search other databases', { exact: true }).click();
  for (const [name, host, key] of [['Google Scholar', 'scholar.google.com', 'q'], ['ResearchGate', 'www.researchgate.net', 'q'], ['PubMed', 'pubmed.ncbi.nlm.nih.gov', 'term'], ['Semantic Scholar', 'www.semanticscholar.org', 'q']]) {
    const href = await page.getByRole('link', { name: `Search ${name}`, exact: true }).getAttribute('href');
    const url = new URL(href!); expect(url.hostname).toBe(host); expect(url.searchParams.get(key)).toBe('Hypothyroidism & pregnancy');
  }
});
import { openProjectDialog, withSearchSettings } from '../mobile-controls';
