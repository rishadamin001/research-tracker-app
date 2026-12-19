import test from 'node:test';
import assert from 'node:assert/strict';
import { createBackup, parseBackupFile } from '../src/lib/backup';
import { createEncryptedBackup, openEncryptedBackup } from '../src/lib/encrypted-backup';
import { bookmarkKey, mergeScholarBookmarks, scholarBookmarksSchema } from '../src/lib/scholar-bookmarks';
import { decodeWorkspace } from '../src/lib/storage';

const savedAt = '2026-12-19T10:00:00.000Z';
const name = 'Same name';
const ror = 'https://ror.org/05wv2vq37';

test('bookmarks normalize identifiers and reconcile an explicit institutional mapping', () => {
  const records = scholarBookmarksSchema.parse([
    { kind: 'researcher', id: 'https://openalex.org/A1', name, savedAt, topics: [], affiliations: [] },
    { kind: 'researcher', id: 'a1', name, savedAt, topics: [], affiliations: [] },
    { kind: 'researcher', id: 'A2', name, savedAt, topics: [], affiliations: [] },
    { kind: 'institution', ror: ror + '/', name, savedAt },
    { kind: 'institution', openAlex: 'https://openalex.org/I3', name, savedAt },
    { kind: 'institution', openAlex: 'I4', name, savedAt },
  ]);
  assert.deepEqual(records.map(bookmarkKey), ['A1', 'A2', ror, 'I3', 'I4']);
  const link = scholarBookmarksSchema.parse([{ kind: 'institution', ror, openAlex: 'I3', name, savedAt }]);
  const merged = mergeScholarBookmarks(records, link);
  assert.deepEqual(merged.map(bookmarkKey), ['A1', 'A2', ror, 'I4']);
  assert.deepEqual(merged[2], { ...records[2], openAlex: 'I3', country: undefined, city: undefined });
  assert.throws(() => scholarBookmarksSchema.parse([{ kind: 'institution', name, savedAt }]));
});

test('local records and portable encrypted backups support a bookmark-only Library', async () => {
  const bookmarks = scholarBookmarksSchema.parse([
    { kind: 'researcher', id: 'A1', name, savedAt, topics: ['Urban ecology'], affiliations: [] },
    { kind: 'institution', ror, name, savedAt, city: 'Dhaka' },
  ]);
  const envelope = await createBackup([], { bookmarks });
  assert.equal(envelope.backupVersion, 5);
  const plain = await parseBackupFile(JSON.stringify(envelope));
  assert.deepEqual(plain.bookmarks, bookmarks);
  assert.equal(plain.manifest.scholarBookmarkCount, 2);
  const encrypted = await createEncryptedBackup([], 'synthetic passphrase for tests', { bookmarks });
  assert.deepEqual((await openEncryptedBackup(encrypted, 'synthetic passphrase for tests')).bookmarks, bookmarks);
  assert.deepEqual(decodeWorkspace({ schemaVersion: 8, revision: 5, projects: [], bookmarks }).bookmarks, bookmarks);
  assert.equal(decodeWorkspace({ schemaVersion: 8, revision: 5, projects: [] }).bookmarks, undefined);
  assert.equal((await parseBackupFile(JSON.stringify(await createBackup([])))).bookmarks, undefined);
});
