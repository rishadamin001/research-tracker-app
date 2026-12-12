import test from 'node:test';
import assert from 'node:assert/strict';
import { createProject, paperSchema, projectSchema } from '../src/lib/model';
import { createBackup, parseBackupFile } from '../src/lib/backup';
import { exportReferences } from '../src/lib/reference-exchange';
import { changeWritingBody, currentCitationPaper, currentWritingStudio, draftBibliography, linkWritingEvidence, manuscriptMarkdown, manuscriptReferencePapers, prepareWritingCitationGroup, refreshWritingCitation, writingEvidenceState, writingReviewPrompts, writingSections, writingStudioSchema } from '../src/lib/writing-studio';
import { getSchema } from '@tiptap/core';
import { manuscriptContent, manuscriptExtensions, manuscriptSource } from '../src/components/writing/manuscript-editor-content';
import { readDraftCitation } from '../src/lib/citation-markers';
import { styledManuscriptMarkdown } from '../src/lib/csl-bibliography';
import { proposeManuscriptOutline } from '../src/lib/manuscript-journey';

test('the visual editor round-trips existing manuscript source and only recognizes known citation markers', () => {
  const source = [
    '  Leading space and **strong with *italic* inside** [1], plus [87].  ',
    '### Heading', '> A quoted statement', '* Bulleted item', '* Second item', '3. Numbered item', '4. Another item',
    '', '| Measure | Result |', '| --- | --- |', '| **Frequency** | 42 |',
    '', 'Escaped \\[1], _author emphasis_ and <original markup>.', 'Older text with tabs\tand trailing space ', '',
  ].join('\n');
  const doc = getSchema(manuscriptExtensions).nodeFromJSON(manuscriptContent(source, new Set([1])));
  assert.equal(manuscriptSource(doc.toJSON()), source);
  const markerNumbers: number[] = [];
  doc.descendants(node => { if (node.type.name === 'atlasCitation') markerNumbers.push(...readDraftCitation(node.attrs.marker).map(part => part.number)); });
  assert.deepEqual(markerNumbers, [1]);
});
import { manuscriptDocx } from '../src/lib/writing-docx';

const at = '2026-11-08T03:00:00.000Z';

test('conditioned outlines adapt to the objective while keeping previously named sections and identifiers', () => {
  const project = fixture();
  const setup = { kind: 'Technical research', title: '', author: '', context: '', readiness: '', output: '', guidance: 'guided', objective: 'Evaluate an algorithm' } as const;
  const first = proposeManuscriptOutline(project, setup);
  assert.ok(first.some(section => section.title === 'Benchmarks and evaluation metrics'));
  project.writingStudio = { ...currentWritingStudio(project), setup, outline: first };
  const revised = proposeManuscriptOutline(project, { ...setup, objective: 'Compare architectures' });
  assert.deepEqual(revised.slice(0, first.length), first);
  assert.ok(revised.some(section => section.title === 'Architecture trade-offs'));
});

test('grouped source locators, compatible table markup and linked references survive backup and APA export', async () => {
  const project = fixture();
  project.papers.push(paperSchema.parse({ ...project.papers[0], id: 'paper-b', title: 'Another campus study', doi: '10.1234/campus-b',
    authors: 'Li Chen', year: 2024, evidenceClaims: [] }));
  const sources = [{ paperId: 'paper-a', locator: '4', label: 'page' }, { paperId: 'paper-b', label: 'section', locator: 'Methods' }] as const;
  const group = prepareWritingCitationGroup(project, sources);
  assert.equal(group.marker, '[1, p. 4; 2, § Methods]');
  const source = ['Table 1. Counts', '| Campus | Visits |', '| :--- | ---: |', '| East | 17 |', 'Earlier studies ' + group.marker].join('\n');
  project.writingStudio = group.writingStudio;
  const changed = { ...project, ...changeWritingBody(project, 'results', source) };
  const restored = (await parseBackupFile(JSON.stringify(await createBackup([changed])))).projects[0];
  assert.deepEqual(restored.writingStudio, changed.writingStudio);
  assert.equal(manuscriptSource(getSchema(manuscriptExtensions).nodeFromJSON(manuscriptContent(source, group.numbers)).toJSON()), source);
  const styled = styledManuscriptMarkdown(restored, 'apa');
  assert.match(styled, /Example, 2025, p\. 4/);
  assert.match(styled, /Chen, 2024, Section Methods/);
  assert.ok(Buffer.from(manuscriptDocx('Counts', styled)).includes(Buffer.from('<w:jc w:val="right"/>')));
  assert.throws(() => prepareWritingCitationGroup(project, [sources[0], sources[0]]), /already includes/);
});

test('an edited outline with a custom section, style and located citation survives backup', async () => {
  let project = fixture();
  const sectionId = `custom-${crypto.randomUUID()}` as const;
  project.writingStudio = {
    ...currentWritingStudio(project),
    outline: [{ id: sectionId, title: 'Evidence & limitations' }, ...writingSections(project).map(({ id, title }) => ({ id, title }))],
    citationStyle: 'apa',
    setup: { kind: 'Qualitative research', title: 'Campus access', author: 'Ada Example', context: '', readiness: 'Revising', output: 'Thesis', guidance: 'concise',
      materials: { papers: ['paper-a'], evidence: ['paper-a:' + project.papers[0].evidenceClaims![0].id], notes: [] } },
  };
  project = { ...project, ...changeWritingBody(project, sectionId, '**Draft** ') };
  project = { ...project, ...linkWritingEvidence(project, sectionId, 'paper-a', project.papers[0].evidenceClaims![0].id, undefined, undefined, at).patch };
  const restored = (await parseBackupFile(JSON.stringify(await createBackup([project])))).projects[0];
  assert.deepEqual(restored.writingStudio, project.writingStudio);
  assert.equal(restored.manuscript, project.manuscript);
  assert.match(manuscriptMarkdown(restored), /^# Campus access\n\nAda Example\n\n## Evidence & limitations\n\n\*\*Draft\*\*/);
});
function fixture() {
  const project = createProject('Commuter study');
  project.studyType = 'qualitative';
  project.manuscript = 'Earlier argument and unparsed citations remain verbatim.';
  project.papers = [paperSchema.parse({ id: 'paper-a', doi: '10.1234/commuters', title: 'Commuter access', authors: 'Ada Example', year: 2025,
    journal: 'Journal of Examples', url: 'https://example.org/source', oa: null, source: 'RIS', decision: 'include', reason: 'Relevant setting',
    evidenceClaims: [{ id: crypto.randomUUID(), claimType: 'finding', claimText: 'Travel time shaped access.', evidenceLevel: 'full_text', locator: 'Results, page 4',
      interpretation: 'May affect available study time.', uncertainty: 'One campus only.', reviewStatus: 'reviewed', reviewedAt: at, createdAt: at, gapRole: 'supports' }] })];
  return project;
}

test('located insertion retains legacy text and exports numbered bibliography plus inspectable support', async () => {
  let project = fixture();
  project = { ...project, ...changeWritingBody(project, 'results', 'Observed pattern: ') };
  const result = linkWritingEvidence(project, 'results', 'paper-a', project.papers[0].evidenceClaims![0].id, undefined, undefined, at);
  project = { ...project, ...result.patch };
  assert.equal(project.manuscript, 'Earlier argument and unparsed citations remain verbatim.');
  assert.match(project.writingStudio!.sections[0].body, /Travel time shaped access\. \[1\] \(Results, page 4\)/);
  assert.equal(project.writingStudio!.evidenceLinks[0].interpretation, 'May affect available study time.');
  assert.equal(project.writingStudio!.citations[0].sourceSnapshot.authors, 'Ada Example');
  assert.equal(writingReviewPrompts(project).some(prompt => prompt.sectionId === 'results'), false);
  assert.doesNotMatch(manuscriptMarkdown(project), /One campus only/);
  const markdown = manuscriptMarkdown(project, undefined, true);
  for (const phrase of ['Findings and themes', 'Ada Example', '10.1234/commuters', 'Results, page 4', 'One campus only.', project.manuscript]) assert.ok(markdown.includes(phrase));
  assert.equal(manuscriptReferencePapers(project)[0].notes, '');
  const restored = await parseBackupFile(JSON.stringify(await createBackup([project])));
  assert.deepEqual(restored.projects[0].writingStudio, project.writingStudio);
  assert.equal(restored.projects[0].manuscript, project.manuscript);
});

test('cited journal type survives backup restore and the reference can export without its source', async () => {
  let project = fixture();
  project.papers[0] = { ...project.papers[0], source: 'OpenAlex', workType: 'article', venueType: 'journal' };
  project = { ...project, ...linkWritingEvidence(project, 'introduction', 'paper-a', undefined, undefined, undefined, at).patch };
  const restored = (await parseBackupFile(JSON.stringify(await createBackup([project])))).projects[0];
  const snapshot = restored.writingStudio!.citations[0].sourceSnapshot;
  assert.equal(snapshot.workType, 'article');
  assert.equal(snapshot.venueType, 'journal');
  const references = manuscriptReferencePapers({ ...restored, papers: [] });
  assert.match(exportReferences(references, 'ris'), /^TY  - JOUR\r\n/);
  assert.match(exportReferences(references, 'bibtex'), /^@article\{atlas-1,/);
});

test('older citations use the type from a unique source match while retaining their saved metadata', () => {
  let project = fixture();
  project = { ...project, ...linkWritingEvidence(project, 'introduction', 'paper-a', undefined, undefined, undefined, at).patch };
  project.papers[0] = { ...project.papers[0], workType: 'article', venueType: 'journal' };
  const legacy = projectSchema.parse(JSON.parse(JSON.stringify(project)));
  const legacyCitation = legacy.writingStudio!.citations[0];
  assert.equal(writingReviewPrompts(legacy).some(prompt => prompt.id === `${legacyCitation.id}-metadata-changed`), false);

  legacy.papers[0] = { ...legacy.papers[0], title: 'Current library title' };
  const [reference] = manuscriptReferencePapers(legacy);
  assert.equal(reference.title, 'Commuter access');
  assert.match(exportReferences([reference], 'ris'), /^TY  - JOUR\r\n/);
  assert.equal(legacyCitation.sourceSnapshot.venueType, undefined);
  assert.equal(writingReviewPrompts(legacy).some(prompt => prompt.id === `${legacyCitation.id}-metadata-changed`), true);

  const duplicate = { ...legacy.papers[0], venueType: 'conference' };
  legacy.papers.push(duplicate);
  assert.match(exportReferences(manuscriptReferencePapers(legacy), 'ris'), /^TY  - GEN\r\n/);
});

test('partial citation types borrow missing fields only when the current source corroborates them', () => {
  let project = fixture();
  project.papers[0] = { ...project.papers[0], workType: 'article' };
  project = { ...project, ...linkWritingEvidence(project, 'introduction', 'paper-a', undefined, undefined, undefined, at).patch };

  project.papers[0] = { ...project.papers[0], venueType: 'journal' };
  assert.equal(manuscriptReferencePapers(project)[0].venueType, 'journal');

  project.papers[0] = { ...project.papers[0], workType: 'conference-paper', venueType: 'conference' };
  const [reference] = manuscriptReferencePapers(project);
  assert.equal(reference.workType, 'article');
  assert.equal(reference.venueType, undefined);
  assert.match(exportReferences([reference], 'ris'), /^TY  - JOUR\r\n/);
});

test('changed, removed and excluded evidence stays exportable and produces review prompts', () => {
  let project = fixture();
  project = { ...project, ...linkWritingEvidence(project, 'discussion', 'paper-a', project.papers[0].evidenceClaims![0].id, undefined, undefined, at).patch };
  const snapshot = project.writingStudio!.evidenceLinks[0];
  project.papers[0] = { ...project.papers[0], decision: 'exclude', isRetracted: true,
    evidenceClaims: [{ ...project.papers[0].evidenceClaims![0], locator: 'Corrected page 5', reviewStatus: 'needs_review' }] };
  const issues = writingEvidenceState(project, snapshot).issues.join(' ');
  assert.match(issues, /excluded/); assert.match(issues, /retracted/); assert.match(issues, /changed after insertion/); assert.match(issues, /not been marked reviewed/);
  project.papers = [];
  assert.match(writingReviewPrompts(project).map(item => item.detail).join(' '), /no longer saved/);
  assert.match(draftBibliography(project), /Ada Example/);
  assert.match(manuscriptMarkdown(project), /Results, page 4/);
  assert.equal(manuscriptReferencePapers(project)[0].title, 'Commuter access');
});

test('pathway changes preserve section bodies and missing metadata/markers remain explicit', () => {
  let project = fixture();
  project.papers[0] = { ...project.papers[0], authors: '', year: null, journal: '' };
  project = { ...project, ...linkWritingEvidence(project, 'introduction', 'paper-a', undefined, undefined, undefined, at).patch };
  project = { ...project, ...changeWritingBody(project, 'results', 'A comparison across records. [99]') };
  project.studyType = 'literature';
  assert.equal(writingSections(project).find(item => item.id === 'results')?.title, 'Included evidence and synthesis');
  assert.equal(project.writingStudio!.sections.find(item => item.id === 'results')?.body, 'A comparison across records. [99]');
  const prompts = writingReviewPrompts(project).map(item => item.detail).join(' ');
  assert.match(prompts, /\[99\]/); assert.match(prompts, /incomplete author, year or venue/); assert.match(prompts, /No located source evidence/);
  assert.match(draftBibliography(project), /Author not supplied \(n\.d\.\)/);
  assert.match(draftBibliography(project), /Venue not supplied/);
});

test('repeated DOI citations share a bibliography number while each evidence link retains its actual record', () => {
  let project = fixture();
  const second = { ...project.papers[0], id: 'paper-b', doi: 'https://doi.org/10.1234/COMMUTERS', evidenceClaims: [{ ...project.papers[0].evidenceClaims![0], id: crypto.randomUUID(), claimText: 'Another retained note.', locator: 'Page 6' }] };
  project.papers.push(second);
  project = { ...project, ...linkWritingEvidence(project, 'results', 'paper-a', project.papers[0].evidenceClaims![0].id, undefined, undefined, at).patch };
  project = { ...project, ...linkWritingEvidence(project, 'discussion', 'paper-b', second.evidenceClaims[0].id, undefined, undefined, at).patch };
  assert.equal(project.writingStudio!.citations.length, 1);
  assert.equal(project.writingStudio!.evidenceLinks[1].paperId, 'paper-b');
  assert.deepEqual(writingEvidenceState(project, project.writingStudio!.evidenceLinks[1]).issues, []);
  assert.equal(project.writingStudio!.citations[0].number, 1);
});

test('length, missing-claim and duplicate-identifier guards do not mutate draft or references', () => {
  const project = fixture();
  const before = JSON.stringify(project);
  assert.throws(() => linkWritingEvidence(project, 'results', 'paper-a', crypto.randomUUID()), /no longer available/);
  const long = { ...project, ...changeWritingBody(project, 'results', 'x'.repeat(20000)) };
  assert.throws(() => linkWritingEvidence(long, 'results', 'paper-a', undefined), /too long/);
  assert.equal(JSON.stringify(project), before);
  const once = linkWritingEvidence(project, 'results', 'paper-a', undefined, undefined, undefined, at).patch.writingStudio!;
  assert.equal(writingStudioSchema.safeParse({ ...once, citations: [once.citations[0], once.citations[0]] }).success, false);
  assert.equal(projectSchema.parse(project).writingStudio, undefined);
  assert.deepEqual(currentWritingStudio(project), { sections: [], citations: [], evidenceLinks: [] });
});

test('DOCX export is a local OOXML package with escaped Unicode text and draft citation content', () => {
  const bytes = manuscriptDocx('Draft <&>', '# Draft <&>\n\n## Findings\nCafé α [1] <source> & evidence.\uFFFE\uFFFF\n\n## Draft bibliography\n[1] Example (2025).');
  assert.equal(new DataView(bytes.buffer).getUint32(0, true), 0x04034b50);
  const text = new TextDecoder().decode(bytes);
  for (const part of ['[Content_Types].xml', '_rels/.rels', 'word/document.xml', 'word/styles.xml', 'docProps/core.xml']) assert.ok(text.includes(part));
  assert.match(text, /Café α \[1\] &lt;source&gt; &amp; evidence\./);
  assert.match(text, /w:pStyle w:val="Heading1"/);
  assert.match(text, /Draft &lt;&amp;&gt;/);
  assert.equal(text.includes('\uFFFE'), false);
  assert.equal(text.includes('\uFFFF'), false);
  assert.equal(new DataView(bytes.buffer).getUint32(bytes.length - 22, true), 0x06054b50);
});

test('ambiguous source and claim identifiers cannot insert the wrong record or change the draft', () => {
  const project = fixture();
  const claimId = project.papers[0].evidenceClaims![0].id;
  project.papers.push({ ...project.papers[0], title: 'Unrelated legacy record', doi: '10.1234/another' });
  const original = JSON.stringify(project);
  assert.throws(() => linkWritingEvidence(project, 'results', 'paper-a', claimId), /More than one saved source/);
  assert.equal(JSON.stringify(project), original);
  project.papers.pop();
  project.papers[0].evidenceClaims!.push({ ...project.papers[0].evidenceClaims![0], claimText: 'Conflicting duplicate note.' });
  const beforeDuplicateClaim = JSON.stringify(project);
  assert.throws(() => linkWritingEvidence(project, 'results', 'paper-a', claimId), /More than one evidence note/);
  assert.equal(JSON.stringify(project), beforeDuplicateClaim);
});

test('reused source IDs do not silently replace bibliography identity and citation prompts target their section', () => {
  let project = fixture();
  project = { ...project, ...linkWritingEvidence(project, 'introduction', 'paper-a', undefined, undefined, undefined, at).patch };
  const citation = project.writingStudio!.citations[0];
  project.papers = [{ ...project.papers[0], doi: '10.1234/different-work', title: 'Different work' }];
  assert.equal(currentCitationPaper(project, citation), undefined);
  assert.throws(() => refreshWritingCitation(project, citation.id), /no longer saved/);
  const sourcePrompt = writingReviewPrompts(project).find(prompt => prompt.id === `${citation.id}-source`);
  assert.equal(sourcePrompt?.sectionId, 'introduction');
  assert.match(draftBibliography(project), /Commuter access/);
  let located = fixture();
  located = { ...located, ...linkWritingEvidence(located, 'results', 'paper-a', located.papers[0].evidenceClaims![0].id, undefined, undefined, at).patch };
  located.papers = [{ ...located.papers[0], doi: '10.1234/different-work' }];
  const state = writingEvidenceState(located, located.writingStudio!.evidenceLinks[0]);
  assert.equal(state.paper, undefined);
  assert.match(state.issues.join(' '), /no longer saved/);
});


test('Word export preserves a Markdown table and inline emphasis', () => {
  const bytes = manuscriptDocx('Test', '# Test\n\n**Bold** and *italic*\n\n| Group | Count |\n| --- | ---: |\n| A | 12 |');
  const content = new TextDecoder().decode(bytes);
  assert.match(content, /<w:tbl>/);
  assert.match(content, /<w:tblHeader\/>/);
  assert.match(content, /<w:b\/>.*>Bold</);
  assert.match(content, /<w:i\/>.*>italic</);
  assert.match(content, /<w:tc>.*>12</);
});

test('nested academic headings preserve section identity and citation locators through editing and backup', async () => {
  const project = fixture();
  const group = prepareWritingCitationGroup(project, [{ paperId: 'paper-a', label: 'page', locator: '12' }]);
  project.writingStudio = group.writingStudio;
  const source = [
    '### Data collection',
    '#### Sampling strategy',
    'We used the campus register ' + group.marker + '.',
    '##### Inclusion criteria',
    'Participants had access to the archives.',
    '#### Interview protocol',
    'Interviews followed a common guide.',
  ].join('\n');
  const schema = getSchema(manuscriptExtensions);
  const editor = schema.nodeFromJSON(manuscriptContent(source, group.numbers));
  editor.check();
  const body = manuscriptSource(editor.toJSON());
  assert.equal(body, source);
  const updated = { ...project, ...changeWritingBody(project, 'methods', body) };
  const backup = JSON.stringify(await createBackup([updated]));
  const restored = (await parseBackupFile(backup)).projects[0];
  assert.deepEqual(restored.writingStudio, updated.writingStudio);
  const section = restored.writingStudio!.sections.find(item => item.id === 'methods')!;
  const reopened = schema.nodeFromJSON(manuscriptContent(section.body, group.numbers));
  assert.ok(reopened.eq(editor));
  const levels: number[] = [];
  reopened.descendants(node => {
    if (node.type.name === 'heading') levels.push(node.attrs.level);
  });
  assert.deepEqual(levels, [3, 4, 5, 4]);
  assert.ok(manuscriptMarkdown(restored).includes(source));
});
