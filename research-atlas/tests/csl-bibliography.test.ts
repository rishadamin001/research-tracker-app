import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import sourceData from '../src/assets/csl/sources.json';
import { citationCslReference, formatCslBibliography, styledManuscriptMarkdown, type CslReference } from '../src/lib/csl-bibliography';
import { parseCrossrefResults, parseEuropePmcResults } from '../src/lib/additional-search';
import { createBackup, parseBackupFile } from '../src/lib/backup';
import { createProject, paperSchema } from '../src/lib/model';
import { parseWorks } from '../src/lib/providers';
import { currentWritingStudio, linkWritingEvidence } from '../src/lib/writing-studio';

const article: CslReference = {
  id: 'airflow', type: 'article-journal', title: 'Measured airflow in small laboratories',
  authors: [{ family: 'Karim', given: 'Mina A.' }, { family: 'Chen', given: 'Li' }],
  issued: [2024, 5], containerTitle: 'Journal of Laboratory Design', containerTitleShort: 'J. Lab. Des.',
  volume: '12', issue: '3', pages: '120-128', doi: '10.1000/example',
};

const nlmExample: CslReference = {
  id: 'nlm-example', type: 'article-journal', title: 'Solid-organ transplantation in HIV-infected patients',
  authors: [{ family: 'Halpern', given: 'Scott D.' }, { family: 'Ubel', given: 'Peter A.' }, { family: 'Caplan', given: 'Arthur L.' }],
  issued: [2002, 7, 25], containerTitle: 'New England Journal of Medicine', containerTitleShort: 'N Engl J Med',
  volume: '347', issue: '4', pages: '284-287',
};

test('APA 7 follows the journal article pattern and sorts by author without losing reference IDs', () => {
  const entries = formatCslBibliography('apa', [article, nlmExample]);
  assert.deepEqual(entries.map(entry => entry.id), [nlmExample.id, article.id]);
  assert.equal(entries[1].text, 'Karim, M. A., & Chen, L. (2024). Measured airflow in small laboratories. Journal of Laboratory Design, 12(3), 120–128. https://doi.org/10.1000/example');
});

test('IEEE follows the journal article pattern and numbers the supplied citation order', () => {
  const entries = formatCslBibliography('ieee', [article, nlmExample]);
  assert.deepEqual(entries.map(entry => entry.id), [article.id, nlmExample.id]);
  assert.equal(entries[0].text, '[1] M. A. Karim and L. Chen, “Measured airflow in small laboratories,” J. Lab. Des., vol. 12, no. 3, pp. 120–128, May 2024, doi: 10.1000/example.');
  assert.match(entries[1].text, /^\[2\] S\. D\. Halpern/);
});

test('Vancouver matches the NLM standard journal example with a numbered prefix and typographic range', () => {
  const entries = formatCslBibliography('vancouver', [nlmExample, article]);
  assert.deepEqual(entries.map(entry => entry.id), [nlmExample.id, article.id]);
  assert.equal(entries[0].text, '1. Halpern SD, Ubel PA, Caplan AL. Solid-organ transplantation in HIV-infected patients. N Engl J Med. 2002 Jul 25;347(4):284–7.');
  assert.match(entries[1].text, /^2\. Karim MA, Chen L\./);
});

test('the cited Crossref record retains NLM journal formatting through a portable backup', async () => {
  // NLM's standard journal example supplies names, date, issue and pages:
  // https://www.nlm.nih.gov/bsd/uniform_requirements.html
  const { papers: [paper] } = await parseCrossrefResults({ message: { 'total-results': 1, items: [{
    DOI: '10.1000/nlm-fixture', title: [nlmExample.title], type: 'journal-article',
    author: [{ given: 'Scott D.', family: 'Halpern' }, { given: 'Peter A.', family: 'Ubel' }, { given: 'Arthur L.', family: 'Caplan' }],
    published: { 'date-parts': [[2002, 7, 25]] }, 'container-title': [nlmExample.containerTitle],
    'short-container-title': [nlmExample.containerTitleShort], volume: '347', issue: '4', page: '284-287',
  }] } });
  const project = { ...createProject('Production bibliography fixture'), papers: [paper] };
  const linked = { ...project, ...linkWritingEvidence(project, 'introduction', paper.id, undefined).patch };
  const [restored] = (await parseBackupFile(JSON.stringify(await createBackup([linked])))).projects;
  const [citation] = currentWritingStudio(restored).citations;
  const withoutSavedPaper = { ...restored, papers: [] };
  const reference = citationCslReference(withoutSavedPaper, citation);
  assert.deepEqual(reference.authors, nlmExample.authors);
  assert.deepEqual(reference.issued, nlmExample.issued);
  assert.equal(reference.volume, nlmExample.volume);
  assert.equal(reference.issue, nlmExample.issue);
  assert.equal(reference.pages, nlmExample.pages);
  assert.equal(reference.containerTitleShort, nlmExample.containerTitleShort);
  const [entry] = formatCslBibliography('vancouver', [reference]);
  assert.ok(entry.text.startsWith('1. Halpern SD, Ubel PA, Caplan AL. Solid-organ transplantation in HIV-infected patients. N Engl J Med. 2002 Jul 25;347(4):284–7.'));
});

test('OpenAlex keeps separate display names in citation order without inferring name components', () => {
  const [paper] = parseWorks({ results: [{
    id: 'https://openalex.org/W1234', display_name: 'A fixture article', doi: null, publication_year: 2024,
    publication_date: '2024-05-08', biblio: { volume: '2', issue: '1', first_page: '4', last_page: '12' },
    authorships: [{ author: { display_name: 'Nguyễn Văn An' } }, { author: { display_name: 'University Data Group' } }],
  }] });
  const project = { ...createProject('OpenAlex bibliography fixture'), papers: [paper] };
  const linked = { ...project, ...linkWritingEvidence(project, 'introduction', paper.id, undefined).patch };
  const reference = citationCslReference(linked, currentWritingStudio(linked).citations[0]);
  assert.deepEqual(reference.authors, [{ literal: 'Nguyễn Văn An' }, { literal: 'University Data Group' }]);
  assert.deepEqual(reference.issued, [2024, 5, 8]);
  assert.deepEqual([reference.volume, reference.issue, reference.pages], ['2', '1', '4-12']);
});

test('Europe PMC keeps all explicitly supplied compact initials and group authors', async () => {
  const { papers: [paper] } = await parseEuropePmcResults({ hitCount: 1, resultList: { result: [{
    id: '4321', source: 'MED', title: 'A metadata formatting example', pubYear: '2025',
    journalInfo: { journal: { title: 'Example Research Journal' } },
    authorList: { author: [
      { firstName: 'MA', initials: 'MA', lastName: 'Karim', fullName: 'Karim MA' },
      { collectiveName: 'Campus Data Group' },
    ] },
  }] } });
  const project = { ...createProject('Europe PMC bibliography fixture'), papers: [paper] };
  const linked = { ...project, ...linkWritingEvidence(project, 'introduction', paper.id, undefined).patch };
  const reference = citationCslReference(linked, currentWritingStudio(linked).citations[0]);
  assert.deepEqual(reference.authors, [{ family: 'Karim', given: 'M. A.' }, { literal: 'Campus Data Group' }]);
  assert.match(formatCslBibliography('vancouver', [reference])[0].text, /^1\. Karim MA, Campus Data Group\./);
});

test('preserves literal author strings and missing dates in plain-text output', () => {
  const organization: CslReference = {
    id: '__proto__', type: 'report', title: 'Archive of daylight data',
    authors: [{ literal: 'North Research Center, Data Office' }], publisher: 'Test Publisher',
  };
  const missingAuthor: CslReference = { id: 'none', type: 'article-journal', title: 'Missing byline', containerTitle: 'Study Notes' };
  assert.deepEqual(formatCslBibliography('apa', [organization, missingAuthor]), [
    { id: 'none', text: 'Missing byline. (n.d.). Study Notes.' },
    { id: '__proto__', text: 'North Research Center, Data Office. (n.d.). Archive of daylight data. Test Publisher.' },
  ]);
  assert.deepEqual(formatCslBibliography('apa', []), []);
  assert.throws(() => formatCslBibliography('apa', [organization, organization]), /distinct identifier/);
});

test('the bundled data reproduces the pinned upstream XML bytes', () => {
  const hashes = {
    apa: '3917def5fc951b104d64216c3373096042368b9704ba269ca83c14ebaba889fc',
    ieee: 'b4c7619fc16c45a31e4cc3271eab94ffe83192d3b4c7fc729470a3b459448de3',
    vancouver: '492f7935df42054b33d515f7275122f419780df990ea35925dcbbff0fecf1137',
    locale: 'ac864c7c21166b4390d82c31792cdc509400727fa0060b43d8aa17e07f9cb079',
  };
  for (const name of Object.keys(sourceData) as (keyof typeof sourceData)[]) {
    assert.equal(createHash('sha256').update(sourceData[name].join('\n')).digest('hex'), hashes[name], name);
  }
});


test('Word export uses the selected citation style and the order of first mention', () => {
  const project = createProject('Styled export');
  project.papers = ['Karim', 'Halpern'].map((author, index) => paperSchema.parse({
    id: author, title: `Source by ${author}`, authors: author, year: 2024 + index, journal: 'Fixture Journal',
    source: 'RIS', doi: null, url: 'https://example.org', oa: null,
  }));
  Object.assign(project, linkWritingEvidence(project, 'introduction', 'Karim', undefined).patch);
  Object.assign(project, linkWritingEvidence(project, 'introduction', 'Halpern', undefined).patch);
  project.writingStudio!.sections[0].body = 'First [2], second [1], again [2], unknown [99].';
  const apa = styledManuscriptMarkdown(project, 'apa');
  assert.match(apa, /First \(Halpern, 2025\), second \(Karim, 2024\), again \(Halpern, 2025\), unknown \[99\]/);
  const ieee = styledManuscriptMarkdown(project, 'ieee');
  assert.match(ieee, /First \[1\], second \[2\], again \[1\]/);
  assert.match(ieee, /\[1\].*Source by Halpern/);
  assert.match(styledManuscriptMarkdown(project, 'vancouver'), /First \(1\), second \(2\), again \(1\)/);
});
