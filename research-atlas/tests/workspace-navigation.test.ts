import test from 'node:test';
import assert from 'node:assert/strict';
import { createProject, paperSchema } from '../src/lib/model';
import { updateProject } from '../src/lib/workflow';
import { nextUsefulAction, primaryDestination, projectTab } from '../src/lib/workspace-navigation';
test('legacy project routes map into the coherent workspace without dropping their stage', () => {
  assert.equal(projectTab('data'), 'methods'); assert.equal(projectTab('topic'), 'question');
  assert.equal(primaryDestination('publication'), 'roadmap'); assert.equal(primaryDestination('conferences'), 'publish-hub');
});
test('next action follows actual research state and prioritizes upstream review', () => {
  const p = createProject(); assert.equal(nextUsefulAction(p)[0].target, 'question');
  p.question = 'How do students choose a study space?'; assert.equal(nextUsefulAction(p)[0].target, 'discover');
  p.papers.push(paperSchema.parse({ id:'a', title:'Housing', authors:'A', year:2024, doi:null, url:'', oa:null, journal:'J', source:'fixture' }));
  assert.equal(nextUsefulAction(p)[0].target, 'screen'); p.needsReview = ['methods']; assert.equal(nextUsefulAction(p)[0].target, 'methods');
});
test('Companion stays bounded, recommends writing after evidence, and reprioritizes a changed question', () => {
  const project = createProject();
  project.question = 'How do students choose a study space?';
  project.papers.push(paperSchema.parse({
    id: 'fixture', title: 'Study spaces', authors: 'A', year: 2024, doi: null, url: '', oa: null,
    journal: 'J', source: 'fixture', decision: 'include', reason: 'Matches the question',
  }));
  const pending = nextUsefulAction(project);
  assert.equal(pending[0].id, 'record-evidence');
  assert.equal(pending[0].paperId, 'fixture');
  assert.ok(pending.length <= 3);
  project.papers[0].finding = 'Students choose quiet spaces';
  project.papers[0].locator = 'p. 8';
  assert.equal(nextUsefulAction(project)[0].id, 'write');
  const revised = updateProject(project, { question: 'How do first-year students choose study spaces?' });
  assert.equal(nextUsefulAction(revised)[0].id, 'question-review');
  assert.equal(revised.papers[0].finding, project.papers[0].finding);
  assert.equal(nextUsefulAction(createProject())[0].id, 'question');
});
