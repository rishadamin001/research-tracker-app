import assert from 'node:assert/strict';
import test from 'node:test';
import { awardSeed, costSuggestions, costViews, parseAwards, searchAwards, studySeed } from '../src/lib/cost-discovery';
import { createProject, paperSchema } from '../src/lib/model';
import { evidenceSchema, usable } from '../src/lib/budget-model';
import { newLine } from '../src/lib/budget-tools';

const award = {
  id: '51b72723-5db1-401c-bbde-a72ed404d91c', projectTitle: 'Example catchment study',
  fundingOrgName: 'NERC', grantCategory: 'Research Grant', totalGrantValue: 54321.05,
  grantRefNumber: 'Example-01', startDate: '2023-04-01T00:00:00Z', endDate: '2024-03-31T00:00:00Z',
};
const payload = { awardList: [{ awardListItem: { ...award, uiPath: 'https://example.invalid', leadPersonName: 'Private' } }] };
const day = '2026-11-05';

test('editable suggestions stay local and use method, place, study type, sample size and item without price or quote', t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({}));
  const project = createProject('Private title');
  Object.assign(project, { discipline: 'Health', topic: 'Health literacy', design: 'Survey', setting: 'Dhaka',
    studyType: 'quantitative', sampling: 'Recruit 512 participants from private location', problem: 'Private question' });
  const line = { ...newLine('BDT', 'Field travel'), unitCost: '4592', quantity: '893', notes: 'Private quotation' };
  const all = costViews.flatMap(view => costSuggestions(view, project, line)).join(' ');
  assert.match(all, /Health literacy Survey Dhaka/);
  assert.match(all, /quantitative 512 participants study protocol/);
  assert.match(all, /Field travel unit costs Dhaka/);
  assert.doesNotMatch(all, /private|4592|893/i);
  project.design = 'Laboratory assay';
  assert.ok(costSuggestions('Cost sources', project).some(terms => terms.includes('assay unit costs')));
  assert.equal(fetch.mock.callCount(), 0);
});

test('studies remain unpriced, preserve DOI and ignore unsafe links and journal publication charges', () => {
  const paper = paperSchema.parse({
    id: '1', title: 'Survey study', authors: 'Example', year: 2023, journal: 'Example', source: 'Crossref',
    doi: '10.1234/example', url: 'javascript:alert(1)', oa: null,
  });
  const seed = studySeed(paper, day);
  assert.equal(seed.url, 'https://doi.org/10.1234/example');
  assert.equal(seed.doi, paper.doi);
  assert.equal(seed.kind, 'unknown');
  assert.equal(seed.assessment, 'insufficient');
  assert.equal(seed.amount, undefined);
  assert.equal(studySeed({ ...paper, url: 'https://x:y@example.com', doi: null }, day).url, undefined);
});

test('UKRI values are project context, with ambiguous and fractional-penny values kept out of the amount field', () => {
  const [row] = parseAwards(payload);
  assert.deepEqual(row, award);
  const source = evidenceSchema.parse({ ...awardSeed(row, day), id: 'ukri-1' });
  assert.equal(source.url, 'https://gtr.ukri.org/find-research-and-innovation/project/' + award.id);
  assert.equal(source.kind, 'award');
  assert.equal(source.currency, 'GBP');
  assert.equal(source.amount, '54321.05');
  assert.equal(source.assessment, 'context');
  assert.equal(source.retrieved, day);
  assert.match(source.notes!, /UKRI Gateway to Research.*2023-04-01 to 2024-03-31/);
  assert.equal(usable(source), false);
  for (const other of [{ fundingOrgName: 'Innovate UK' }, { grantCategory: 'Intramural' }, { totalGrantValue: null }, { totalGrantValue: 23.456 }]) {
    const seed = awardSeed({ ...row, ...other }, day);
    assert.equal(seed.kind, 'unknown');
    assert.equal(seed.amount, undefined);
  }
  assert.match(awardSeed({ ...row, totalGrantValue: 23.456 }, day).meaning!, /23\.456/);
  assert.equal(awardSeed({ ...row, totalGrantValue: 0 }, day).amount, '0');
});

test('UKRI rejects malformed and oversized responses, negative figures and untrusted identifiers', () => {
  assert.deepEqual(parseAwards({ awardList: [] }), []);
  for (const invalid of [{ id: '../other' }, { totalGrantValue: -1 }, { totalGrantValue: '0' }]) {
    assert.throws(() => parseAwards({ awardList: [{ awardListItem: { ...award, ...invalid } }] }), /unexpected/);
  }
  assert.throws(() => parseAwards({}), /unexpected/);
  assert.throws(() => parseAwards({ awardList: Array(101).fill(payload.awardList[0]) }), /unexpected/);
});

test('a UKRI request sends only the edited words to the exact public endpoint and respects throttling and cancellation', async t => {
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  const reply: typeof globalThis.fetch = async () => Response.json(payload);
  const fetch = t.mock.method(globalThis, 'fetch', reply);
  const signal = new AbortController().signal;
  await assert.rejects(searchAwards('x', signal), /3 to 300/);
  await assert.rejects(searchAwards('water', AbortSignal.abort()), { name: 'AbortError' });
  assert.equal(fetch.mock.callCount(), 0);
  const [row] = await searchAwards('  water & heat  ', signal);
  assert.deepEqual(row, award);
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.equal(url, 'https://gtr.ukri.org/api/v3/awards?query=water+%26+heat');
  assert.equal(options?.credentials, 'omit');
  assert.equal(options?.redirect, 'error');
  assert.equal(options?.referrerPolicy, 'no-referrer');
  await assert.rejects(searchAwards('water', signal), /wait/);
  now += 3000;
  fetch.mock.mockImplementationOnce(async () => new Response('x'.repeat(1_000_001)));
  await assert.rejects(searchAwards('water', signal), /too much/);
  now += 3000;
  fetch.mock.mockImplementationOnce(async () => new Response('', { status: 429, headers: { 'Retry-After': '120' } }));
  await assert.rejects(searchAwards('water', signal), /limited/);
  now += 90_000;
  await assert.rejects(searchAwards('water', signal), /wait/);
  assert.equal(fetch.mock.callCount(), 3);
});
