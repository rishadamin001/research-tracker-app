import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import additional from '../src/assets/csl/reference-styles.json';
import shared from '../src/assets/csl/sources.json';
import { canFormatNarrative, formatReferences, referenceStyles } from '../src/lib/reference-csl';
import type { Reference } from '../src/lib/reference-manager';

const article: Reference = {
  id: 'airflow', type: 'article-journal', title: 'Measured airflow in small laboratories',
  authors: [{ family: 'Karim', given: 'Mina A.' }], date: '2024-05', journal: 'Journal of Laboratory Design',
  volume: '12', issue: '3', pages: '120-128', doi: '10.1000/example', source: 'Demonstration metadata',
};
const other: Reference = {
  ...article, id: 'cooling', title: 'Cooling in small laboratories', authors: [{ family: 'Chen', given: 'Li' }],
};

test('each offline style has its verified independent CSL ID, revision, credits and checksum', () => {
  const notices = readFileSync(new URL('../docs/CSL-SOURCES.md', import.meta.url), 'utf8');
  const files = { ...shared, ...additional };
  for (const { id } of referenceStyles) {
    const xml = files[id].join('\n');
    const canonical = xml.match(/<id>http:\/\/www.zotero.org\/styles\/([^<]+)<\/id>/)?.[1];
    assert.ok(canonical && notices.includes('/' + canonical + '.csl)'), id);
    assert.ok(notices.includes(createHash('sha256').update(xml).digest('hex')), id);
    assert.match(xml, /<author>/);
    assert.match(xml, /<updated>\d{4}-\d\d-\d\d/);
    assert.match(xml, /creativecommons.org\/licenses\/by-sa\/3.0\//);
    assert.doesNotMatch(xml, /rel="independent-parent"/);
  }
});

test('a standalone passage in each pinned style, with no provenance leaking into MLA', () => {
  const expected = {
    apa: '(Karim, 2024, p. 42)',
    mla: '(Karim 42)',
    'chicago-author-date': '(Karim 2024, 42)',
    'chicago-notes': 'Mina A. Karim, “Measured Airflow in Small Laboratories,” Journal of Laboratory Design 12, no. 3 (2024): 42, https://doi.org/10.1000/example.',
    vancouver: '(1)',
    ieee: '[1, p. 42]',
    harvard: '(Karim, 2024, p. 42)',
    ama: '1(p42)',
    acs: '1',
  };
  const snapshot = structuredClone(article);
  assert.deepEqual(referenceStyles.map(s => s.id), Object.keys(expected));
  for (const { id } of referenceStyles) {
    const output = formatReferences(id, [article], { airflow: { locator: '42' } });
    assert.equal(output.citation, expected[id], id);
    assert.match(output.bibliography, /Measured airflow in small laboratories/i);
    assert.doesNotMatch(output.bibliography, /Demonstration metadata/);
    assert.match(output.bibliographyHtml, /^<p>.*<\/p>$/);
    if (id === 'ama' || id === 'acs') assert.equal(output.citationHtml, '<sup>' + expected[id] + '</sup>');
  }
  assert.deepEqual(article, snapshot);
});

test('standalone clusters isolate numeric order, sorted bibliographies, year disambiguation and note history', () => {
  const numeric = formatReferences('ieee', [article, other]);
  assert.equal(numeric.citation, '[1], [2]');
  assert.match(numeric.bibliography, /^\[1\] M\. A\. Karim.*\n\n\[2\] L\. Chen/);
  assert.match(formatReferences('ieee', [other, article]).bibliographyHtml, /^<p>\[1\] L\. Chen/);
  const alpha = formatReferences('apa', [article, other]);
  assert.equal(alpha.citation, '(Chen, 2024; Karim, 2024)');
  assert.match(alpha.bibliography, /^Chen, L\. .*?\n\nKarim, M\. A\./);
  const sameYear = formatReferences('apa', [article, { ...other, authors: article.authors }]);
  assert.match(sameYear.bibliography, /\(2024a\).*?\n\n.*?\(2024b\)/);
  assert.equal(formatReferences('apa', [article]).citation, '(Karim, 2024)');
  const note = formatReferences('chicago-notes', [article]);
  assert.match(note.citationHtml, /^Mina A\. Karim,.*<i>Journal of Laboratory Design<\/i>/);
  assert.deepEqual(formatReferences('chicago-notes', [article]), note);
});

test('locator labels, affixes and narrative mode follow processor support', () => {
  const options = { airflow: { label: 'chapter' as const, locator: '3', prefix: 'see', suffix: 'for details' } };
  assert.equal(formatReferences('apa', [article], options).citation, '(see Karim, 2024, Chapter 3 for details)');
  const section = { airflow: { label: 'section' as const, locator: '4' } };
  assert.equal(formatReferences('apa', [article], section, 'narrative').citation, 'Karim (2024, Section 4)');
  for (const id of ['chicago-author-date', 'harvard']) {
    assert.equal(formatReferences(id, [article], {}, 'narrative').citation, 'Karim (2024)');
  }
  assert.equal(canFormatNarrative('apa', [article], options), false);
  assert.equal(canFormatNarrative('apa', [article, other]), false);
  assert.equal(canFormatNarrative('apa', [{ ...article, authors: [...article.authors, ...other.authors] }]), false);
  assert.throws(() => formatReferences('ieee', [article], {}, 'narrative'), /narrative/);
});

test('incomplete records preserve Bangla literal authors and omit invented publication details', () => {
  const report: Reference = {
    id: '__proto__', title: 'Archive of daylight data', type: 'report',
    authors: [{ literal: 'ভাষা গবেষণা দল' }], source: 'Manual',
  };
  const output = formatReferences('apa', [report]);
  assert.equal(output.citation, '(ভাষা গবেষণা দল, n.d.)');
  assert.equal(output.bibliography, 'ভাষা গবেষণা দল. (n.d.). Archive of daylight data.');
  assert.equal(output.bibliographyHtml, '<p>ভাষা গবেষণা দল. (n.d.). <i>Archive of daylight data</i>.</p>');
  assert.equal(formatReferences('apa', [{ ...report, authors: [] }]).bibliography, 'Archive of daylight data. (n.d.).');
});

test('clipboard HTML permits only simple emphasis, superscripts, subscripts and paragraphs', () => {
  const item = { ...article, title: 'A < B & <svg onload=alert(1)>', journal: '<script>alert(2)</script>' };
  const output = formatReferences('apa', [item], {
    airflow: { prefix: '<iframe src="javascript:alert(3)">', suffix: '<img src=x onerror=alert(4)>', locator: '2</p>' },
  });
  for (const html of [output.citationHtml, output.bibliographyHtml]) {
    assert.doesNotMatch(html.replace(/<\/?(p|i|em|b|sup|sub)>/g, ''), /[<>]/);
  }
  assert.match(output.bibliographyHtml, /A &#60; B &#38;/);
  assert.match(output.bibliography, /A < B &/);
  assert.throws(() => formatReferences('apa', [{ ...article, url: 'javascript:alert(1)' }]));
  assert.throws(() => formatReferences('apa', [article], { airflow: { locator: '1'.repeat(501) } }), /500/);
  assert.throws(() => formatReferences('__proto__', [article]), /style/);
  assert.throws(() => formatReferences('apa', [article, article]), /once/);
  assert.deepEqual(formatReferences('apa', []), { citation: '', citationHtml: '', bibliography: '', bibliographyHtml: '' });
});
