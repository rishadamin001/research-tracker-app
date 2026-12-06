import assert from 'node:assert/strict';
import { test } from 'node:test';
import { manuscriptWordCount } from '../src/components/writing/manuscript-editor-content';
import { formatManuscriptTable } from '../src/lib/manuscript-table';

test('counts manuscript text while ignoring empty table structure and grouped citation metadata', () => {
  const citations = new Set([1, 2]);
  const empty = formatManuscriptTable([['', ''], ['', ''], ['', '']], ['left', 'right']);
  assert.equal(manuscriptWordCount('QA regression: Campus study spaces.\n\n' + empty, citations), 5);
  assert.equal(manuscriptWordCount(empty, citations), 0);
  assert.equal(manuscriptWordCount('**Study** [1, p. 17; 2, § Materials and Methods].', citations), 1);
  assert.equal(manuscriptWordCount('## Findings\n1. Campus **study**\n> Notes\n\n' +
    formatManuscriptTable([['Group', 'Visits'], ['East campus', '17']], ['left', 'right']), citations), 9);
  assert.equal(manuscriptWordCount('**Co**design and students’ notes', citations), 4);
});
