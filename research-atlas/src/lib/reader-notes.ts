import { z } from 'zod';

export const pageNoteLength = 4000;
const pageNoteLimit = 200;
const digestSchema = z.string().regex(/^[a-f0-9]{64}$/);
const pageSchema = z.number().int().min(1).max(Number.MAX_SAFE_INTEGER);
const revisionSchema = z.uuid();
const noteSchema = z.strictObject({
  digest: digestSchema,
  page: pageSchema,
  revision: revisionSchema,
  text: z.string().trim().min(1).max(pageNoteLength),
});
const recordSchema = z.strictObject({
  version: z.literal(1),
  notes: z.array(noteSchema).max(pageNoteLimit),
}).refine(record => new Set(record.notes.map(note => note.digest + ':' + note.page)).size === record.notes.length);

export type ReaderPageNote = z.infer<typeof noteSchema>;
export type ReaderNoteEdit = Pick<ReaderPageNote, 'digest' | 'page'> & { expectedRevision?: string; text: string | null };

export class ReaderNoteConflictError extends Error {
  constructor() {
    super('This page note changed in another tab. Copy your edits before loading the saved note.');
    this.name = 'ReaderNoteConflictError';
  }
}

export function readReaderPageNotes(value: unknown): ReaderPageNote[] {
  if (value === undefined) return [];
  const parsed = recordSchema.safeParse(value);
  if (!parsed.success) throw new Error('Saved page notes could not be read. Their original records were preserved.');
  return parsed.data.notes;
}

export function reviseReaderPageNote(value: unknown, { digest, page, expectedRevision, text }: ReaderNoteEdit) {
  digestSchema.parse(digest);
  pageSchema.parse(page);
  const notes = readReaderPageNotes(value);
  const previous = notes.find(note => note.digest === digest && note.page === page);
  if (previous?.revision !== expectedRevision) throw new ReaderNoteConflictError();
  const remaining = notes.filter(note => note !== previous);
  const saved = text === null ? undefined : noteSchema.parse({ digest, page, text, revision: crypto.randomUUID() });
  if (saved && remaining.length >= pageNoteLimit) {
    throw new Error('This reference has 200 saved page notes. Delete a note before adding another.');
  }
  return { record: { version: 1 as const, notes: saved ? [...remaining, saved] : remaining }, saved };
}

export async function fingerprintPdf(bytes: ArrayBuffer) {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}
