import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fingerprintPdf, pageNoteLength, readReaderPageNotes, ReaderNoteConflictError, reviseReaderPageNote } from '../src/lib/reader-notes';

const digest = 'a'.repeat(64);
const replacement = 'b'.repeat(64);

test('PDF byte identity is stable and changes when a file is replaced', async () => {
  const data = (value: string) => new TextEncoder().encode(value).buffer;
  const original = await fingerprintPdf(data('%PDF-1.7\n'));
  assert.match(original, /^[a-f0-9]{64}$/);
  assert.equal(original, await fingerprintPdf(data('%PDF-1.7\n')));
  assert.notEqual(original, await fingerprintPdf(data('%PDF-1.7\n%replacement')));
});

test('edits and deletion affect only one page of one exact PDF', () => {
  const first = reviseReaderPageNote(undefined, { digest, page: 1, text: ' First page ' });
  const second = reviseReaderPageNote(first.record, { digest, page: 2, text: 'Second page' });
  const other = reviseReaderPageNote(second.record, { digest: replacement, page: 1, text: 'New PDF' });
  const edited = reviseReaderPageNote(other.record, { digest, page: 1, expectedRevision: first.saved!.revision, text: 'Edited' });
  assert.deepEqual(readReaderPageNotes(edited.record).map(note => note.text), ['Second page', 'New PDF', 'Edited']);
  const removed = reviseReaderPageNote(edited.record, { digest, page: 1, expectedRevision: edited.saved!.revision, text: null });
  assert.deepEqual(removed.record.notes.map(note => [note.digest, note.page]), [[digest, 2], [replacement, 1]]);
  assert.equal(first.saved?.text, 'First page');
});

test('rejects stale writes, oversized edits, and unreadable records without overwriting', () => {
  const first = reviseReaderPageNote(undefined, { digest, page: 1, text: 'Saved elsewhere' });
  assert.throws(() => reviseReaderPageNote(first.record, { digest, page: 1, text: null }), ReaderNoteConflictError);
  assert.throws(() => reviseReaderPageNote(first.record, { digest, page: 1, text: 'Stale draft' }), ReaderNoteConflictError);
  assert.throws(() => reviseReaderPageNote(first.record, { digest, page: 2, text: 'a'.repeat(pageNoteLength + 1) }));
  assert.throws(() => reviseReaderPageNote({ version: 2, notes: [] }, { digest, page: 2, text: 'New draft' }), /original records were preserved/);
  assert.throws(() => readReaderPageNotes({ ...first.record, notes: [first.saved, first.saved] }), /original records were preserved/);
  assert.equal(first.record.notes[0].text, 'Saved elsewhere');
});

test('the note budget permits edits and deletions at capacity', () => {
  const { saved } = reviseReaderPageNote(undefined, { digest, page: 1, text: 'Saved note' });
  const full = { version: 1, notes: Array.from({ length: 200 }, (_, index) => ({ ...saved!, page: index + 1 })) };
  assert.throws(() => reviseReaderPageNote(full, { digest: replacement, page: 1, text: 'Extra note' }), /200 saved page notes/);
  const edited = reviseReaderPageNote(full, { digest, page: 1, expectedRevision: saved!.revision, text: 'Edited note' });
  assert.equal(edited.record.notes.length, 200);
  const removed = reviseReaderPageNote(edited.record, { digest, page: 1, expectedRevision: edited.saved!.revision, text: null });
  assert.equal(removed.record.notes.length, 199);
});
