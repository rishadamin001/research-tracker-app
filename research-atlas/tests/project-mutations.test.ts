import assert from 'node:assert/strict';
import { test } from 'node:test';
import { collectLibrary } from '../src/lib/atlas-library';
import { createProject, paperSchema } from '../src/lib/model';
import { activeProjectId, decodeWorkspace, prepareProjectMutation, snapshotBudgetBytes,
  WorkspaceRecoveryRequiredError, type WorkspaceSnapshot } from '../src/lib/storage';

function paper(id: string, doi: string) {
  return paperSchema.parse({ id, doi, title: 'Fixture paper', authors: 'Author', year: 2025,
    journal: 'Example journal', source: 'OpenAlex', url: 'https://example.org', oa: null });
}

function fixture() {
  const a = createProject('Matching titles'), b = createProject('Matching titles');
  a.papers = [paper('shared', '10.1234/shared'), { ...paper('unique', '10.1234/unique'),
    notes: 'Private project notes', decision: 'include', finding: 'Private finding' }];
  b.papers = [{ ...paper('shared-copy', 'https://doi.org/10.1234/SHARED'), notes: 'Other notes' }];
  b.lessons = ['companion-search'];
  b.manuscript = 'Keep this draft';
  const savedAt = new Date().toISOString();
  return decodeWorkspace({ schemaVersion: 8, revision: 13, projects: [a, b],
    retained: [{ key: 'doi:10.1234/earlier', paper: paper('earlier', '10.1234/earlier') }],
    bookmarks: [
      { kind: 'researcher', name: 'Example person', id: 'A123', savedAt, affiliations: [], topics: [] },
      { kind: 'institution', name: 'Example institution', openAlex: 'I123', savedAt },
    ] });
}

test('deletion uses the ID, keeps existing Library records and retains only newly unlinked metadata', () => {
  const current = fixture(), [a, b] = current.projects;
  const before = structuredClone(current);
  const change = prepareProjectMutation(current, { kind: 'remove', id: a.id }, []);
  assert.deepEqual(change.projects, [b]);
  assert.deepEqual(current, before);
  assert.equal(activeProjectId(change.projects, a.id), b.id);
  assert.equal(activeProjectId(change.projects, b.id), b.id);
  const library = collectLibrary(change.projects, change.retained);
  assert.equal(library.length, 3);
  const shared = library.find(item => item.key === 'doi:10.1234/shared')!;
  assert.equal(shared.links.length, 1);
  assert.equal(shared.paper.notes, 'Other notes');
  assert.deepEqual(change.retained?.map(record => record.key).sort(), ['doi:10.1234/earlier', 'doi:10.1234/unique']);
  const unique = library.find(item => item.key === 'doi:10.1234/unique')!;
  assert.equal(unique.paper.notes, '');
  assert.equal(unique.paper.finding, '');
  assert.equal(unique.paper.decision, 'unreviewed');
});

test('inactive deletion preserves a non-first selection, last deletion selects Home and a repeat fails', () => {
  const current = fixture(), [a, b] = current.projects;
  const third = createProject('Third');
  const inactive = prepareProjectMutation({ ...current, projects: [third, a, b] }, { kind: 'remove', id: a.id }, []);
  assert.equal(activeProjectId(inactive.projects, b.id), b.id);
  const action = { kind: 'remove' as const, id: b.id };
  const last = prepareProjectMutation({ ...current, projects: [b] }, action, []);
  assert.equal(activeProjectId(last.projects, b.id), '');
  assert.equal(last.projects.length, 0);
  assert.throws(() => prepareProjectMutation({ ...current, ...last }, action, []), /no longer available/);
});

test('a recent automatic snapshot never replaces the exact pre-delete revision with bookmarks and notes', () => {
  const current = fixture();
  const recent: WorkspaceSnapshot = { id: 'previous', createdAt: new Date().toISOString(),
    projects: [], revision: 12, reason: 'automatic' };
  const change = prepareProjectMutation(current, { kind: 'remove', id: current.projects[0].id }, [recent]);
  assert.equal(change.requiredSnapshots?.length, 2);
  const copy = change.requiredSnapshots!.at(-1)!;
  assert.equal(copy.revision, 13);
  assert.equal(copy.bookmarks?.length, 2);
  assert.deepEqual(decodeWorkspace({ schemaVersion: 8, ...copy }), current);
});

test('oversize pre-delete snapshot blocks deletion and leaves records intact', () => {
  const current = fixture(), project = current.projects[0];
  const notes = 'x'.repeat(20_000);
  project.papers = Array.from({ length: Math.ceil(snapshotBudgetBytes / notes.length) },
    (_, index) => ({ ...project.papers[0], id: String(index), notes }));
  assert.throws(() => prepareProjectMutation(current, { kind: 'remove', id: project.id }, []), /snapshot budget/);
  assert.equal(current.projects.length, 2);
  assert.equal(current.revision, 13);
  assert.equal(current.projects[0].papers[0].notes, notes);
});

test('rename targets one ID, trims Unicode titles, and rejects blank, too long or missing targets', () => {
  const current = fixture(), [a, b] = current.projects;
  const action = { kind: 'rename' as const, id: b.id, title: '  গবেষণার খসড়া  ' };
  const change = prepareProjectMutation(current, action, []);
  assert.equal(change.projects[0], a);
  assert.deepEqual(change.projects[1], { ...b, title: action.title.trim(), updatedAt: change.projects[1].updatedAt });
  assert.equal(change.retained, current.retained);
  assert.equal(change.requiredSnapshots, undefined);
  assert.equal(prepareProjectMutation(current, { ...action, title: b.title }, []).projects, current.projects);
  for (const title of ['   ', 'x'.repeat(201)]) {
    assert.throws(() => prepareProjectMutation(current, { ...action, title }, []), /title/);
  }
  assert.throws(() => prepareProjectMutation(current, { ...action, id: 'stale' }, []), /no longer available/);
});

test('identical IDs trigger recovery and block both mutations', () => {
  const item = createProject('Ambiguous');
  const current = decodeWorkspace({ schemaVersion: 8, projects: [item, item] });
  assert.throws(() => prepareProjectMutation(current, { kind: 'remove', id: item.id }, []), WorkspaceRecoveryRequiredError);
  assert.throws(() => prepareProjectMutation(current, { kind: 'rename', id: item.id, title: 'New' }, []), WorkspaceRecoveryRequiredError);
});
