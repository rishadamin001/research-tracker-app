import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hasAuthorInstitution, openAlexId, orcidUrl, parseRorInstitutions, resolveInstitution, scholarWorks, searchScholars, uniqueWorks } from '../src/lib/scholars';

const ror = 'https://ror.org/05wv2vq37';
const author = (id: string, extra: object = {}) => ({ id: 'https://openalex.org/' + id, display_name: 'Alex Rahman', ...extra });
function institution(id: string) { return { id: 'https://openalex.org/' + id, display_name: 'University of Dhaka', ror }; }
function org(id: string) { return { id, names: [{ value: 'University of Dhaka', types: ['ror_display'] }, { value: 'DU', types: ['acronym'] }],
  relationships: [{ id: 'https://ror.org/01ej9dk98', label: 'Linked institution', type: 'parent' }, { id: 'https://ror.org/05a1qpv97', label: 'Department', type: 'child' }] }; }

test('ROR preserves ambiguous identities, aliases, relationships and missing metadata', () => {
  const result = parseRorInstitutions({ items: [org(ror), org('https://ror.org/03qxvyy35'), { id: 'invalid' }] });
  assert.equal(result.length, 2);
  assert.equal(result[0].name, result[1].name);
  assert.notEqual(result[0].ror, result[1].ror);
  assert.deepEqual(result[0].aliases, ['DU']);
  assert.deepEqual(result[0].relationships.map(item => item.type), ['parent', 'child']);
  assert.equal(result[0].country, undefined);
  assert.throws(() => parseRorInstitutions({ items: 'broken' }));
  assert.equal(openAlexId('https://example.org/A7', 'A'), undefined);
});

test('canonical ROR matching rejects wrong IDs and preserves all confirmed alternatives', async t => {
  const [orgRecord] = parseRorInstitutions({ items: [org(ror)] });
  const upstream = t.mock.method(globalThis, 'fetch', async (input: string) => {
    assert.equal(new URL(input).searchParams.get('filter'), 'ror:' + ror);
    return Response.json({ results: [{ ...institution('I1'), ror: null }] });
  });
  assert.deepEqual(await resolveInstitution(orgRecord, new AbortController().signal), []);
  upstream.mock.mockImplementation(async () => Response.json({ results: [institution('I3'), institution('I1')] }));
  assert.deepEqual((await resolveInstitution(orgRecord, new AbortController().signal)).map(item => item.openAlex), ['I3', 'I1']);
});

test('same-name author records remain distinct and affiliations stay attached to the correct identity', async t => {
  t.mock.method(globalThis, 'fetch', async (input: string) => {
    const url = new URL(input);
    assert.equal(url.searchParams.get('filter'), 'last_known_institutions.id:I1,last_known_institutions.country_code:BD,topics.field.id:23');
    assert.equal(url.searchParams.get('sort'), 'works_count:desc');
    return Response.json({ results: [author('A1', { orcid: '0000-0002-1825-0097', last_known_institutions: [institution('I1'), institution('I2')] }), author('A2')] });
  });
  const page = await searchScholars({ institution: 'I1', country: 'BD', sort: 'publications', topic: { scope: 'field', id: '23' } }, 1, new AbortController().signal);
  assert.deepEqual(page.records.map(item => item.id), ['A1', 'A2']);
  assert.equal(page.records[0].orcid, 'https://orcid.org/0000-0002-1825-0097');
  assert.equal(page.records[1].orcid, undefined);
  assert.equal(orcidUrl('0000-0002-1825-0090'), undefined);
  assert.deepEqual(page.records[0].affiliations.map(item => item.openAlex), ['I1', 'I2']);
});

test('institution attribution uses the researcher’s own authorship', () => {
  const work = { authorships: [{ author: { id: 'A1' }, institutions: [{ id: 'I1' }] }, { author: { id: 'A2' }, institutions: [{ id: 'I2' }] }] };
  assert.ok(hasAuthorInstitution(work, 'A1', 'I1'));
  assert.equal(hasAuthorInstitution(work, 'A1', 'I2'), false);
});

test('publication paging normalizes works and deduplicates only canonical IDs and DOIs', async t => {
  t.mock.method(globalThis, 'fetch', async (input: string) => {
    const params = new URL(input).searchParams;
    assert.equal(params.get('filter'), 'authorships.author.id:A1');
    const first = params.get('page') === '1';
    return Response.json({ meta: { count: 21 }, results: (first ? [['W1', 'https://doi.org/10.1234/first'], ['W2', null]]
      : [['W1', null], ['W3', '10.1234/FIRST'], ['W4', null]]).map(([id, doi]) => ({
      id, doi, display_name: 'Identical title', publication_year: 2023, publication_date: '2023-01-02', type: 'article',
      primary_location: { source: { id: 'https://openalex.org/S1', type: 'journal', display_name: 'Venue' } },
    })) });
  });
  const signal = new AbortController().signal;
  const first = await scholarWorks('A1', 1, signal), next = await scholarWorks('A1', 2, signal);
  const result = uniqueWorks([...first.records, ...next.records]);
  assert.deepEqual(result.map(item => item.id), ['W1', 'W2', 'W4']);
  assert.equal(result[0].paper.doi, '10.1234/first');
  assert.equal(result[0].paper.source, 'OpenAlex');
  assert.equal(result[0].paper.journal, 'Venue');
});
