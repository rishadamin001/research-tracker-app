import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { firstJourneyPaper, freshJourney, journeyQuestions, mergeJourneyProject, parseJourney, questionDirections, recordJourneySearch, reviseJourney, toggleJourneyPaper } from '../src/lib/atlas-journey';
import { beginnerSearchRecord } from '../src/lib/beginner-exploration';
import { createProject, paperSchema } from '../src/lib/model';

test('legacy goal and plan fields remain readable for transferring older drafts', () => {
  const cases = [['Explore experiences', 'people'], ['Identify related factors', 'comparison'], ['Compare alternatives', 'comparison'],
    ['Build a solution', 'users'], ['Evaluate a system', 'users'], ['Review existing research', 'coverage'],
    ['Understand a problem', 'angle'], ['Investigate an open question', 'angle'], ['Still exploring', 'angle'], ['Custom goal', 'angle']];
  for (const [goal, direction] of cases) {
    const questions = journeyQuestions({ goal: [goal] });
    const ids = questions.map(question => question.id);
    assert.equal(ids.length, new Set(ids).size);
    assert.deepEqual(ids.slice(0, 5), ['interest', 'topic', 'goal', 'papers', direction]);
    assert.equal(ids.at(-1), 'plan');
    assert.ok(questionDirections({ goal: [goal] }).length > 1);
  }
});

test('one eligible provider record per Journey draft, regardless of reload, edits, paging or removal', () => {
  const paper = paperSchema.parse({ id: 'oa:1', title: 'A study', authors: '', year: null, doi: '10.1234/abcd',
    journal: '', url: '', oa: null, source: 'OpenAlex', decision: 'include', reason: 'Old decision' });
  const another = { ...paper, id: 'oa:2', doi: null };
  const time = new Date().toISOString();
  const item = beginnerSearchRecord({ id: crypto.randomUUID(), provider: 'OpenAlex', mode: 'anonymous-first-page',
    userQuery: 'study', executedQuery: 'study', filters: [], supportedOperators: [], unsupportedOperators: [],
    startedAt: time, completedAt: time, pageSize: 20, cursorState: 'not-requested',
    pages: [{ page: 1, requestedAt: time }], providerDocsDate: '2026-11-09', resultIds: ['oa:1', 'oa:2'] });
  const invalid = [{ ...paper, isRetracted: true }, { ...paper, title: 'Untitled work' }, { ...paper, id: 'demo' }, { ...paper, source: 'Example' }];
  assert.equal(firstJourneyPaper(item, invalid), undefined);
  const empty = recordJourneySearch(freshJourney(), item, firstJourneyPaper(item, []));
  assert.equal(empty.papers.length, 0);
  const draft = recordJourneySearch(empty, item, firstJourneyPaper(item, [...invalid, paper, another]));
  assert.equal(draft.papers.length, 1);
  assert.equal(draft.papers[0].decision, 'unreviewed');
  assert.equal(draft.papers[0].reason, '');
  assert.deepEqual(recordJourneySearch(draft, item, another).papers, draft.papers);
  const removed = toggleJourneyPaper(draft, { ...paper, id: 'other-provider', doi: '10.1234/ABCD' });
  const resumed = parseJourney(JSON.parse(JSON.stringify(removed)))!;
  assert.equal(resumed.firstPaperHandled, true);
  assert.equal(recordJourneySearch(reviseJourney(resumed, 'topic', ['New']), item, paper).papers.length, 0);
  assert.equal(recordJourneySearch(freshJourney(), item, another).papers[0].id, another.id);
  const manual = toggleJourneyPaper(freshJourney(), another);
  assert.deepEqual(recordJourneySearch(manual, item, paper).papers, manual.papers);
});

test('dependent choices reset while unrelated answers, manual draft and saved papers stay', () => {
  const paper = paperSchema.parse({ id: 'oa:1', title: 'Fixture', authors: '', year: null, doi: null, journal: '', url: '', oa: null, source: 'Fixture' });
  const draft = { ...freshJourney(), step: 'plan', papers: [paper], answers: {
    interest: ['Health & pharmacy'], topic: ['student wellbeing'], goal: ['Explore experiences'], people: ['Students'],
    access: ['Interviews'], context: ['A local community'], question: ['My draft'], title: ['My title'], suggestion: ['Old prompt'],
  } };
  const updated = reviseJourney(draft, 'goal', ['Build a solution']);
  assert.equal(updated.answers.people, undefined);
  assert.equal(updated.answers.access, undefined);
  assert.equal(updated.answers.suggestion, undefined);
  assert.deepEqual(updated.answers.context, draft.answers.context);
  assert.deepEqual(updated.answers.question, draft.answers.question);
  assert.deepEqual(parseJourney(JSON.parse(JSON.stringify(updated))), updated);
});

test('existing project transfer is additive and deduplicates papers while preserving prior research', () => {
  const project = createProject('Existing project');
  const source = paperSchema.parse({ id: 'oa:1', title: 'Fixture', authors: '', year: null, doi: '10.1234/abcd', journal: '', url: '', oa: null, source: 'Fixture', notes: 'Existing notes' });
  project.question = 'Committed question';
  project.papers = [source];
  const draft = { ...freshJourney(), papers: [{ ...source, id: 'crossref:1', notes: '' }],
    answers: { title: ['New title'], topic: ['Student wellbeing'], question: ['Draft'] } };
  const updated = mergeJourneyProject(project, draft);
  assert.equal(updated.title, project.title);
  assert.equal(updated.question, project.question);
  assert.equal(updated.questionDraft, undefined);
  assert.equal(updated.topic, 'Student wellbeing');
  assert.deepEqual(updated.papers, project.papers);
  assert.deepEqual(mergeJourneyProject(updated, draft), updated);
});
