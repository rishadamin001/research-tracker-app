import assert from 'node:assert/strict';
import test from 'node:test';
import { createBackup, parseBackupFile } from '../src/lib/backup';
import { createEncryptedBackup, openEncryptedBackup } from '../src/lib/encrypted-backup';
import { createProject, paperSchema } from '../src/lib/model';
import { type ReferenceManager } from '../src/lib/reference-manager';
import { scholarBookmarksSchema } from '../src/lib/scholar-bookmarks';
import { decodeWorkspace, prepareProjectMutation, WorkspaceRecoveryRequiredError } from '../src/lib/storage';

const manager: ReferenceManager = {
  version: 1,
  standalone: [{ id: 'sample', title: 'জলবায়ু', type: 'book', authors: [{ literal: 'ঢাকা বিশ্ববিদ্যালয়' }], source: 'Manual' }],
  corrections: [{ key: 'doi:10.1234/example', patch: { title: 'Corrected title' }, clear: ['issue'] }],
  collections: [{ id: 'reading', name: 'পাঠতালিকা', keys: ['doi:10.1234/example', 'sample'] }],
};

test('a manager-only backup preserves Unicode, links, corrections and collections, and checks their integrity', async () => {
  const backup = await createBackup([], { manager });
  assert.equal(backup.backupVersion, 6);
  const restored = await parseBackupFile(JSON.stringify(backup));
  assert.deepEqual(restored.manager, manager);
  assert.equal(restored.manifest.standaloneReferenceCount, 1);
  assert.equal(restored.manifest.paperCount, 0);
  await assert.rejects(parseBackupFile(JSON.stringify(backup).replace('Corrected title', 'Changed')), /integrity check failed/);
  await assert.rejects(parseBackupFile(JSON.stringify({ ...backup, manager: { ...manager, version: 2 } })), /not a valid/);
  await assert.rejects(parseBackupFile(JSON.stringify({ schemaVersion: 1, exportedAt: backup.createdAt, projects: [], manager })), /invalid Library/);
  const legacy = await createBackup([createProject()]);
  assert.equal(legacy.backupVersion, 3);
  assert.equal((await parseBackupFile(JSON.stringify(legacy))).manager, undefined);
});

test('encrypted backups preserve reference records alongside retained papers and bookmarks', async () => {
  const bookmarks = scholarBookmarksSchema.parse([{ kind: 'institution', name: 'Example', openAlex: 'I123', savedAt: '2026-12-19T10:00:00.000Z' }]);
  const retained = [{ key: manager.corrections[0].key, paper: paperSchema.parse({
    id: 'existing', doi: '10.1234/example', title: 'Original metadata', authors: 'Author', year: 2025,
    journal: 'Journal', source: 'RIS', url: 'https://example.org', oa: null,
  }) }];
  const bytes = await createEncryptedBackup([], 'synthetic test passphrase', { manager, retained, bookmarks });
  const restored = await openEncryptedBackup(bytes, 'synthetic test passphrase');
  assert.deepEqual(restored.manager, manager);
  assert.deepEqual(restored.bookmarks, bookmarks);
  assert.equal(restored.retained?.[0].paper.title, 'Original metadata');
  assert.equal(restored.manifest.backupVersion, 6);
  assert.equal(restored.manifest.retainedReferenceCount, 1);
  assert.equal(restored.manifest.standaloneReferenceCount, 1);
});

test('the mandatory pre-delete snapshot keeps manager records and legacy workspaces stay free of them', () => {
  const project = createProject('Project');
  const legacy = decodeWorkspace({ schemaVersion: 8, revision: 2, projects: [project] });
  assert.equal(legacy.manager, undefined);
  const current = decodeWorkspace({ schemaVersion: 9, ...legacy, manager });
  const change = prepareProjectMutation(current, { kind: 'remove', id: project.id }, []);
  assert.deepEqual(change.requiredSnapshots?.at(-1)?.manager, manager);
  assert.deepEqual(current.manager, manager);
  assert.equal(change.projects.length, 0);
});

test('a malformed manager pauses writes and retains a recovery copy and all readable projects', () => {
  const project = createProject('Keep this project');
  const raw = { schemaVersion: 9, revision: 12, projects: [project], manager: { ...manager,
    standalone: [{ ...manager.standalone[0], url: 'javascript:alert(1)' }] } };
  const current = decodeWorkspace(raw);
  assert.deepEqual(current.projects, [project]);
  assert.equal(current.manager, undefined);
  assert.deepEqual(JSON.parse(current.recovery!.rawJson), raw);
  assert.throws(() => prepareProjectMutation(current, { kind: 'remove', id: project.id }, []), WorkspaceRecoveryRequiredError);
});
