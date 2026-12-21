import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { lookupReference } from '../src/lib/reference-lookup';

const lookup = (value: string) => lookupReference(value, new AbortController().signal);
let now = Date.now();
function clock(t: TestContext) {
  now += 700_000;
  t.mock.method(Date, 'now', () => now);
}
const work = {
  DOI: '10.1234/Example', title: ['<i>আলো</i> &amp; water'], type: 'journal-article',
  author: [{ family: 'খান', given: 'সালমা' }, { name: 'Research Group' }],
  published: { 'date-parts': [[2024, 2]] }, 'container-title': ['Example Journal'], ISSN: ['0028-0836'],
};
const article = {
  source: 'MED', id: '12345', pmid: '12345', title: 'Example',
  authorList: { author: [{ collectiveName: 'The Group' }] },
  journalInfo: { journal: { title: 'Sample journal', issn: '0028-0836' }, volume: '5' },
};

test('rejects unsafe or incomplete input before contacting a provider', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({}));
  for (const value of ['', '0', 'PMID: 1234 AND SECRET', '10.1000/', '10.1000/...', '10.1234/a?token=secret',
    'https://unrelated.example.org/10.1234/a', '10.1234/<script>', '10.1234/' + 'a'.repeat(320)]) {
    await assert.rejects(lookup(value), /manually/);
  }
  await assert.rejects(lookupReference('123', AbortSignal.abort()), { name: 'AbortError' });
  assert.equal(fetch.mock.callCount(), 0);
});

test('Crossref sends one normalized DOI, preserves creators and date precision and isolates cached drafts', async t => {
  clock(t);
  const fetch = t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    assert.equal(decodeURIComponent(url), 'https://api.crossref.org/works/10.1234/example');
    assert.equal(options.referrerPolicy, 'no-referrer');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.redirect, 'error');
    return Response.json({ message: work });
  });
  const draft = await lookup('https://doi.org/10.1234/EXAMPLE');
  assert.equal(draft.doi, '10.1234/example');
  assert.equal(draft.title, 'আলো & water');
  assert.equal(draft.source, 'Crossref');
  assert.ok(draft.retrieved);
  assert.equal(draft.date, '2024-02');
  assert.deepEqual(draft.authors, [{ family: 'খান', given: 'সালমা' }, { literal: 'Research Group' }]);
  draft.authors.length = 0;
  const cached = await lookup('doi: 10.1234/example');
  assert.equal(cached.authors.length, 2);
  assert.notEqual(cached.id, draft.id);
  assert.equal(cached.retrieved, draft.retrieved);
  assert.equal(fetch.mock.callCount(), 1);
  now += 600_001;
  await lookup('10.1234/example');
  assert.equal(fetch.mock.callCount(), 2);
});

test('Europe PMC restricts the query to one MED result and resolves bare or prefixed PMIDs', async t => {
  clock(t);
  const fetch = t.mock.method(globalThis, 'fetch', async (url: string) => {
    const request = new URL(url);
    assert.equal(request.origin, 'https://www.ebi.ac.uk');
    assert.equal(request.searchParams.get('query'), 'EXT_ID:12345 AND SRC:MED');
    assert.equal(request.searchParams.get('pageSize'), '1');
    assert.equal(request.searchParams.get('resultType'), 'core');
    return Response.json({ hitCount: 1, resultList: { result: [article] } });
  });
  const item = await lookup('PMID: 12345');
  assert.equal(item.pmid, '12345');
  assert.equal(item.source, 'Europe PMC');
  assert.equal(item.journal, 'Sample journal');
  assert.equal(item.volume, '5');
  assert.equal(item.date, undefined);
  assert.deepEqual(item.authors, [{ literal: 'The Group' }]);
  assert.equal((await lookup('12345')).pmid, item.pmid);
  assert.equal(fetch.mock.callCount(), 1);
});

test('mismatches, ambiguous results, missing titles, unsafe metadata and oversized responses fail closed', async t => {
  clock(t);
  const input = '10.1234/example';
  const cases: [string, Response][] = [
    [input, Response.json({ message: { ...work, DOI: '10.1234/mismatch' } })],
    [input, Response.json({ message: { ...work, title: [] } })],
    [input, Response.json({ message: { ...work, publisher: '<img src=x onerror=alert()>' } })],
    [input, Response.json({ message: work }, { headers: { 'Content-Length': '2000000' } })],
    [input, Response.json({ message: work, extra: 'x'.repeat(1_000_001) })],
    ['12345', Response.json({ hitCount: 2, resultList: { result: [article] } })],
    ['12345', Response.json({ hitCount: 1, resultList: { result: [{ ...article, source: 'PMC' }] } })],
    ['12345', Response.json({ hitCount: 1, resultList: { result: [{ ...article, pmid: '999' }] } })],
    ['67890', Response.json({ hitCount: 1, resultList: { result: [article] } })],
  ];
  let reply: Response;
  const fetch = t.mock.method(globalThis, 'fetch', async () => reply);
  for (const [identifier, response] of cases) {
    now += 1_000;
    reply = response;
    await assert.rejects(lookup(identifier), /exact match.*manually/);
  }
  assert.equal(fetch.mock.callCount(), cases.length);
});

test('throttles to one request per second, honors Retry-After and avoids leaking response details', async t => {
  clock(t);
  let status = 404;
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response('Private response', {
    status, headers: { 'Retry-After': '20' },
  }));
  await assert.rejects(lookup('123'), /no match/);
  now += 999;
  await assert.rejects(lookup('124'), /busy/);
  assert.equal(fetch.mock.callCount(), 1);
  now++;
  status = 429;
  await assert.rejects(lookup('124'), /limited requests/);
  now += 19_999;
  await assert.rejects(lookup('124'), /busy/);
  assert.equal(fetch.mock.callCount(), 2);
  now++;
  status = 500;
  await assert.rejects(lookup('124'), { message: 'Europe PMC could not be reached. Try again later or add the reference manually.' });
  assert.equal(fetch.mock.callCount(), 3);
});

test('cancel and timeout both stop a pending response and release the provider slot', async t => {
  clock(t);
  const user = new AbortController(), timeout = new AbortController();
  t.mock.method(AbortSignal, 'timeout', () => timeout.signal);
  let canceled = 0;
  t.mock.method(globalThis, 'fetch', async () => new Response(new ReadableStream({ cancel() { canceled++; } })));
  const first = lookupReference('12345', user.signal);
  await assert.rejects(lookup('12346'), /busy/);
  user.abort();
  await assert.rejects(first, { name: 'AbortError' });
  now += 1_000;
  const second = lookup('12345');
  await Promise.resolve();
  timeout.abort();
  await assert.rejects(second, /timed out/);
  assert.equal(canceled, 2);
});
