import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Paper } from '../src/lib/model';
import { aggregatePortfolio, portfolioYears, retrievePortfolio } from '../src/lib/scholar-portfolio';
import { classifyJournal, type Quartile, type QuartileLookup } from '../src/lib/quartiles';
import type { ScholarWork } from '../src/lib/scholars';

const years = { from: 2016, to: 2025 };
const dataset = { edition: 'ranking-2026-r1', snapshot: '2026-09-28', year: 2026 };
const work = (id: number, extra: Partial<Paper> = {}, fields: Partial<ScholarWork> = {}): ScholarWork => ({
  id: 'W' + id, doi: '10.1000/' + id, date: '2021-03-10', journalId: 'S1', issns: ['0028-0836'],
  paper: { title: 'Same title', year: 2021, workType: 'article', isRetracted: false,
    venueType: 'journal', journal: 'Example journal', citedByCount: 0, ...extra } as Paper, ...fields,
});
function grade(quartile: Quartile, provisional = false): QuartileLookup {
  return { rank: { quartile, provisional, source: 'POSI', year: 2026, category: 'Example', url: '' }, dataset, status: 'ranked' };
}
const signal = () => new AbortController().signal;

test('12 eligible articles preserve quartile counts, completeness of citations and classification status', () => {
  const works = Array.from({ length: 12 }, (_, i) => work(i + 1, { citedByCount: i === 2 ? undefined : i }));
  const grades = [grade('Q1'), grade('Q1'), grade('Q1'), grade('Q1'), grade('Q1'), grade('Q2'), grade('Q2'),
    grade('Q2', true), grade('Q3'), { status: 'unranked' }, { status: 'no-issn' }, { status: 'unavailable' }] satisfies QuartileLookup[];
  const ranks = new Map(works.map((item, i) => [item.id, grades[i]]));
  const stats = aggregatePortfolio([...works, works[0], work(13, {}, { doi: works[1].doi }),
    work(14, { isRetracted: true }), work(15, { workType: 'preprint' }), work(16, { workType: 'book' }),
    work(17, { workType: 'book-chapter' }), work(18, { workType: 'dataset' }), work(19, { workType: 'dissertation' }),
    work(20, { workType: 'article', venueType: 'conference' }), work(21, { venueType: undefined }, { journalId: undefined }),
    work(22, {}, { date: '2015-12-31' }), work(23, {}, { date: '2026-01-01' })], years, ranks);
  assert.deepEqual([stats.eligible, stats.official, stats.provisional, stats.unknown, stats.coverage], [12, 8, 1, 3, 0.75]);
  const counts = Object.values(stats.quartileCounts);
  assert.deepEqual(counts.map(q => q.official + q.provisional), [5, 3, 1, 0]);
  assert.equal(counts.reduce((sum, q) => sum + q.official + q.provisional, stats.unknown), stats.eligible);
  assert.equal(stats.quartileCounts.Q2.provisional, 1);
  assert.equal((stats.quartileCounts.Q1.official / stats.eligible * 100).toFixed(2), '41.67');
  assert.deepEqual(stats.citations, { total: 64, missing: 1 });
  assert.deepEqual(stats.quartileCounts.Q1.citations, { total: 8, missing: 1 });
  assert.deepEqual([stats.uncertain, stats.unmatched, stats.noIssn, stats.unavailable], [1, 1, 1, 1]);
  assert.deepEqual(stats.activity, [[2021, 12]]);
});

test('date boundaries are inclusive, empty denominators are unavailable and inconsistent editions cannot mix', () => {
  assert.deepEqual(portfolioYears(new Date(2028, 0, 1)), { from: 2018, to: 2027 });
  assert.equal(aggregatePortfolio([], years, new Map()).coverage, undefined);
  const a = work(1, {}, { date: '2016-01-01' }), b = work(2, {}, { date: '2025-12-31' });
  const different = { ...grade('Q2'), dataset: { ...dataset, edition: 'ranking-2026-r2' } };
  const stats = aggregatePortfolio([a, b], years, new Map([['W1', grade('Q1')], ['W2', different]]));
  assert.deepEqual([stats.eligible, stats.unknown, stats.official, stats.unavailable], [2, 2, 0, 2]);
  assert.equal(stats.dataset, undefined);
});

test('priority lookup uses ISSN-L, then print then electronic aliases and identifies a missing shard', async t => {
  const baseline = { source: 'POSI', ...dataset, categories: ['General'] };
  const mock = t.mock.method(globalThis, 'fetch', async (input: string) => {
    const bucket = /(\d)\.json$/.exec(input)?.[1];
    if (bucket === '7') return new Response(null, { status: 503 });
    const values: Record<string, string> = { '5': '0028083601', '4': '1476468706' };
    return Response.json({ ...baseline, rows: values[bucket ?? ''] ?? '' });
  });
  // Nature ISSN-L and its electronic ISSN are both valid, with deliberately different ranks.
  assert.equal((await classifyJournal(['0028-0836', '1476-4687'])).rank?.quartile, 'Q1');
  const second = await classifyJournal(['bad-id', '0000-0000', '1476-4687']);
  assert.equal(second.rank?.quartile, 'Q2');
  assert.equal(second.rank?.provisional, true);
  assert.deepEqual(second.dataset, dataset);
  assert.equal((await classifyJournal([])).status, 'no-issn');
  assert.equal((await classifyJournal(['0000-0000'])).status, 'unranked');
  assert.equal((await classifyJournal(['0000-0078'])).status, 'unavailable');
  assert.ok(mock.mock.callCount() > 0);
});

test('partial pages resume in place and only a complete distinct provider count earns a complete label', async () => {
  const records = Array.from({ length: 101 }, (_, index) => work(index + 1));
  const load = async (_author: string, page: number) => {
    if (page === 1) return { records: records.slice(0, 100), received: 100, skipped: 0, page, total: 101, retrievedAt: '2026-12-17T00:00:00Z' };
    throw new Error('unavailable');
  };
  const partial = await retrievePortfolio('A1', years, signal(), undefined, load);
  assert.deepEqual([partial.complete, partial.works.length, partial.nextPage], [false, 100, 2]);
  const finalPage = { records: records.slice(100), received: 1, skipped: 0, page: 2, total: 101, retrievedAt: '2026-12-17T00:01:00Z' };
  const next = await retrievePortfolio('A1', years, signal(), partial, async () => finalPage);
  assert.deepEqual([next.complete, next.works.length, next.nextPage], [true, 101, undefined]);
  const duplicate = await retrievePortfolio('A1', years, signal(), partial, async () => ({ ...finalPage, records: [records[0]] }));
  assert.equal(duplicate.complete, false);
  const changed = await retrievePortfolio('A1', years, signal(), partial, async () => ({ ...finalPage, total: 102 }));
  assert.equal(changed.complete, false);
});
