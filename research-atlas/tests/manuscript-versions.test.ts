import test from 'node:test';
import assert from 'node:assert/strict';
import { createProject, paperSchema, projectSchema, versionLimit } from '../src/lib/model';
import { compareVersion, restoreVersion, saveVersion } from '../src/lib/manuscript-versions';
import { createBackup, parseBackupFile } from '../src/lib/backup';
import { paperResults } from '../src/components/discovery/paperResults';

test('a full 2,000-paper project retains independent drafts through backup and recovery', async () => {
  const project = createProject('Large review');
  project.papers = Array.from({ length: 2000 }, (_, i) => paperSchema.parse({
    id: String(i), title: 'Study ' + i, authors: 'Example', year: 2025, doi: null,
    journal: 'Journal', url: 'https://example.org/', oa: null, source: 'RIS',
  }));
  const result = paperResults(project.papers, [project.papers[1999]], null, true, 'original');
  assert.equal(result.libraryFull, true);
  assert.equal(result.visible.length, 0);
  project.manuscript = 'Original';
  project.writingStudio = { sections: [{ id: 'methods', body: 'A'.repeat(20000) }], citations: [], evidenceLinks: [] };
  project.manuscriptVersions = saveVersion(project, 'Before review');
  project.writingStudio.sections[0].body = 'Changed';
  project.manuscript = '';
  const [loaded] = (await parseBackupFile(JSON.stringify(await createBackup([project])))).projects;
  const version = loaded.manuscriptVersions![0];
  assert.deepEqual(compareVersion(loaded, version).map(change => change.id), ['methods', 'legacy']);
  const copy = restoreVersion(loaded, version);
  assert.notEqual(copy.id, loaded.id);
  assert.equal(copy.manuscript, 'Original');
  assert.equal(copy.writingStudio?.sections[0].body.length, 20000);
  assert.equal(copy.manuscriptVersions, undefined);
  assert.equal(loaded.writingStudio?.sections[0].body, 'Changed');
  assert.deepEqual(copy.papers, project.papers);
});

test('versions stay bounded without silently deleting old drafts', () => {
  const project = createProject();
  assert.throws(() => saveVersion(project, '  '));
  for (let i = 0; i < versionLimit; i++) project.manuscriptVersions = saveVersion(project, 'Draft ' + i);
  assert.throws(() => saveVersion(project, 'Overflow'));
  assert.equal(project.manuscriptVersions?.at(-1)?.name, 'Draft 0');
  assert.equal(projectSchema.safeParse({ ...project, manuscriptVersions: Array(2).fill(project.manuscriptVersions![0]) }).success, false);
});
