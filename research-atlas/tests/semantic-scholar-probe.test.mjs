import assert from 'node:assert/strict';
import { test } from 'node:test';
import { summarize } from '../scripts/probe-scholarly-apis.mjs';

test('Semantic Scholar feasibility probe validates a bounded search and DOI detail response', () => {
  const paper = { paperId: 'a'.repeat(40), title: 'Example paper', year: 2025,
    externalIds: { DOI: '10.1145/3706598.3713664' }, referenceCount: 8, authors: [{ name: 'Example author' }] };
  assert.deepEqual(summarize({ label: 'Semantic Scholar search', status: 200, body: { total: 8, next: 2, data: [paper] } }),
    { label: 'Semantic Scholar search', status: 200, total: 8, returned: 1, next: 2 });
  assert.equal(summarize({ label: 'Semantic Scholar DOI lookup', body: paper }).doiMatches, true);
  assert.equal(summarize({ label: 'Semantic Scholar DOI lookup', body: { paperId: paper.paperId } }).doiMatches, false);
  assert.throws(() => summarize({ label: 'Semantic Scholar search', body: { total: 2, data: [{ paperId: 'bad-id' }] } }));
});

test('Semantic Scholar quota and browser failures remain observable without treating them as empty results', () => {
  const blocked = { label: 'Semantic Scholar search', status: 429, retryAfter: '60' };
  const unreadable = { label: 'Semantic Scholar search', error: 'TypeError' };
  assert.deepEqual(summarize(blocked), blocked);
  assert.deepEqual(summarize(unreadable), unreadable);
});
