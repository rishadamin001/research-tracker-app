import assert from 'node:assert/strict';
import test from 'node:test';
import { parseReferences, serializeReferences } from '../src/lib/manager-exchange';
import { referenceTypes, type Reference } from '../src/lib/reference-manager';

const chapter: Reference = {
  id: 'seed', type: 'chapter', title: 'বাংলা {A} & B: 50% #1_2', journal: 'Public Science',
  authors: [{ family: 'আক্তার', given: 'জাহান' }, { literal: 'Research, Health and Welfare' }],
  editors: [{ family: 'de Silva', given: 'Rosa' }, { literal: 'বাংলাদেশ গবেষণা পরিষদ' }],
  volume: 'II', issue: '1', pages: '12-15', edition: '3', date: '2020-02', accessed: '2024-02-29',
  doi: '10.1234/abc_01', pmid: '1632', isbn: '978-1-4028-9462-6', publisher: 'Example Press',
  url: 'https://example.org/book?q=section&lang=bn', source: 'Crossref', retrieved: '2024-03-01T02:03:04Z',
};

test('RIS imports typed fields and incomplete dates, and retains good records after a broken entry', () => {
  const { items, errors } = parseReferences('\uFEFF' + [
    'TY  - JOUR', 'TI  - Missing end',
    'TY  - JOUR', 'TI  - A test', '      of water', 'AU  - García, Elena', 'AU  - Food and Health Agency',
    'PY  - 2021/3//', 'JF  - Water Research', 'SP  - e11', 'EP  - e13', 'AN  - 12345', 'DB  - PubMed',
    'DO  - https://doi.org/10.1234/Test_1', 'SN  - 1111-222X', 'ER  -',
    'TY  - BOOK', 'TI  - Undated book', 'ER  -',
    'TY  - FOO', 'TI  - Unsupported type', 'ER  -',
  ].join('\r\n'), 'ris');
  assert.equal(items.length, 2);
  assert.equal(errors.length, 2);
  assert.match(errors[0], /Record 1.*ER/);
  assert.match(errors[1], /Record 4.*type/);
  assert.equal(items[0].title, 'A test of water');
  assert.equal(items[0].journal, 'Water Research');
  assert.equal(items[0].date, '2021-03');
  assert.equal(items[0].pmid, '12345');
  assert.equal(items[0].doi, '10.1234/test_1');
  assert.equal(items[0].pages, 'e11-e13');
  assert.equal(items[0].isbn, undefined);
  assert.deepEqual(items[0].authors, [{ family: 'García', given: 'Elena' }, { literal: 'Food and Health Agency' }]);
  assert.equal(items[1].date, undefined);
  assert.deepEqual(items[1].authors, []);
});

test('BibTeX shares macros across entries, isolates syntax errors and preserves bundled names', () => {
  const { items, errors } = parseReferences([
    '@string{publisher = "River" # " Press"}',
    '@book{b, title = {{River} Ecology}, author = {Roy, Rita and {Soil and Water Lab}}, year = 2002, month = sep, publisher = publisher}',
    '@article{bad, title = {unclosed',
    '@phdthesis{t, title = {Thesis}, school = publisher, author = {Anna van der Meer}, year = {2021}}',
    '@inproceedings{p, title = "A paper", booktitle = "Example Meeting", editor = "Khan, T."}',
  ].join('\n'), 'bibtex');
  assert.equal(errors.length, 1);
  assert.match(errors[0], /Record 2.*delimiter/);
  assert.deepEqual(items.map(r => r.type), ['book', 'thesis', 'paper-conference']);
  assert.equal(items[0].title, 'River Ecology');
  assert.equal(items[0].date, '2002-09');
  assert.deepEqual(items[0].authors, [{ family: 'Roy', given: 'Rita' }, { literal: 'Soil and Water Lab' }]);
  assert.equal(items[1].publisher, 'River Press');
  assert.equal(items[1].date, '2021');
  assert.deepEqual(items[1].authors, [{ family: 'van der Meer', given: 'Anna' }]);
  assert.equal(items[2].journal, 'Example Meeting');
  assert.deepEqual(items[2].editors, [{ family: 'Khan', given: 'T.' }]);
});

test('CSL JSON reads numeric fields, separate access dates and free-standing objects without trusting IDs', () => {
  const record = {
    id: 'constructor', type: 'dataset', title: 'Survey', author: [{ literal: 'বাংলাদেশ পরিসংখ্যান ব্যুরো' }],
    issued: { 'date-parts': [[2019]] }, accessed: { 'date-parts': [[2020, 2, 29]] }, PMID: 1313, volume: 2,
  };
  const { items, errors } = parseReferences(JSON.stringify(record), 'csl');
  assert.deepEqual(errors, []);
  assert.notEqual(items[0].id, 'constructor');
  assert.equal(items[0].date, '2019');
  assert.equal(items[0].accessed, '2020-02-29');
  assert.equal(items[0].pmid, '1313');
  assert.equal(items[0].volume, '2');
  assert.deepEqual(items[0].authors, record.author);
  const again = parseReferences(JSON.stringify([record, record]), 'csl');
  assert.equal(again.items.length, 2);
  assert.notEqual(again.items[0].id, again.items[1].id);
});

test('CSL preview exposes invalid records, rejects unsafe inputs, and preserves the valid record', () => {
  const base = { type: 'book', title: 'Book' };
  const bad = [
    { title: '<img src=x onerror=alert(1)>' }, { author: [{ literal: '<script>' }] },
    { URL: 'javascript:alert(1)' }, { URL: 'data:text/html,hello' }, { URL: 'https://user:pass@example.org/' },
    { issued: { 'date-parts': [[2023, 2, 29]] } }, { issued: { 'date-parts': [[2000], [2001]] } },
    { issued: { 'date-parts': [[2022, {}]] } }, { author: ['plain string'] }, { volume: {} },
    { DOI: 'bad' }, { PMID: 'abc' }, { type: 'constructor' }, { ['__proto__']: { polluted: true } },
  ];
  const input = [null, {}, ...bad.map(fields => ({ ...base, ...fields })), base];
  const { items, errors } = parseReferences(JSON.stringify(input), 'csl');
  assert.equal(items.length, 1);
  assert.equal(errors.length, input.length - 1);
  assert.equal('polluted' in {}, false);
  assert.match(parseReferences('[bad', 'csl').errors[0], /JSON/);
  assert.match(parseReferences('@article{a,title={Paper},url={javascript:bad}}', 'bibtex').errors[0], /url/);
  assert.match(parseReferences('TY  - BOOK\nTI  - <script>\nER  -', 'ris').errors[0], /markup/);
});

test('identifier URLs support duplicate review without assigning arbitrary numbers as PMIDs', () => {
  const { items } = parseReferences([
    'TY  - JOUR', 'TI  - Indexed', 'AN  - https://europepmc.org/article/MED/1234', 'ER  -',
    'TY  - JOUR', 'TI  - Indexed too', 'UR  - https://pubmed.ncbi.nlm.nih.gov/1234/', 'ER  -',
    'TY  - JOUR', 'TI  - Other database', 'AN  - 1234', 'ER  -',
  ].join('\n'), 'ris');
  assert.deepEqual(items.map(r => r.pmid), ['1234', '1234', undefined]);
});

test('sparse references never gain a month, author or identifier on export', () => {
  const book: Reference = { id: '1', title: 'Untitled series', type: 'book', authors: [], date: '2004', source: 'Manual' };
  for (const format of ['ris', 'bibtex', 'csl'] as const) {
    const { items: [item], errors } = parseReferences(serializeReferences([book], format), format);
    assert.deepEqual(errors, []);
    assert.equal(item.date, '2004');
    assert.deepEqual(item.authors, []);
    assert.equal(item.pmid, undefined);
    assert.equal(item.doi, undefined);
    assert.equal(item.pages, undefined);
  }
});

test('all export formats preserve type, names, identifiers, date precision and Unicode', () => {
  const batch = referenceTypes.map((type, i) => ({ ...chapter, type, id: String(i) }));
  for (const format of ['ris', 'bibtex', 'csl'] as const) {
    const output = serializeReferences(batch, format);
    const { items, errors } = parseReferences(output, format);
    assert.deepEqual(errors, []);
    assert.equal(items.length, batch.length);
    items.forEach((ref, i) => assert.deepEqual({ ...ref, id: String(i) }, batch[i], format + ' ' + ref.type));
  }
  const ris = serializeReferences([chapter], 'ris');
  assert.match(ris, /^TY  - CHAP/);
  assert.match(ris, /SP  - 12\r\nEP  - 15/);
  const bib = serializeReferences([chapter], 'bibtex');
  assert.match(bib, /^@incollection\{atlas-1/);
  assert.match(bib, /booktitle = \{Public Science\}/);
  assert.match(bib, /and \{Research, Health and Welfare\}/);
  const csl = JSON.parse(serializeReferences([chapter], 'csl'))[0];
  assert.deepEqual(csl.issued, { 'date-parts': [[2020, 2]] });
  assert.deepEqual(csl.editor, chapter.editors);
  assert.equal(csl['container-title'], chapter.journal);
  assert.equal(csl.source, undefined);
});

test('import limits account for UTF-8 bytes, record counts and cumulative macro expansion', () => {
  assert.match(parseReferences('ব'.repeat(350_000), 'ris').errors[0], /1 MB/);
  assert.match(parseReferences(JSON.stringify(Array(2001).fill({})), 'csl').errors[0], /2,?000/);
  const macros = ['@string{a={sample}}', ...Array(18).fill('@string{a=a#a}')];
  assert.match(parseReferences(macros.join('\n'), 'bibtex').errors[0], /expanded/);
});

test('exports reject unsafe URLs and escape record injection, TeX commands and HTML', () => {
  const malicious = { ...chapter, title: 'Record\nER  -\nTY  - BOOK\nTI  - \\input{payload} <script>' };
  assert.equal(serializeReferences([malicious], 'ris').match(/^TY  -/gm)?.length, 1);
  assert.doesNotMatch(serializeReferences([malicious], 'bibtex'), /\\input\{/);
  assert.doesNotMatch(serializeReferences([malicious], 'csl'), /<script>/);
  assert.throws(() => serializeReferences([{ ...chapter, url: 'file:///test' }], 'csl'), /url/);
});
