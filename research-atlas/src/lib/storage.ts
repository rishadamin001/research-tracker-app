import { readReaderPageNotes, reviseReaderPageNote, type ReaderNoteEdit, type ReaderPageNote } from './reader-notes';
import { scholarBookmarksSchema, type ScholarBookmark } from './scholar-bookmarks';
import { referenceManagerSchema, type ReferenceManager } from './reference-manager';
import { retainDeletedProjectReferences, retainedReferencesSchema, type RetainedReference } from './atlas-library';
import { backupSchema, projectSchema, type Project } from './model';
export const snapshotLimit = 8;
export const snapshotBudgetBytes = 10_000_000;
// Older clients must refuse workspaces with Reference Manager data.
export const workspaceFormatVersion = 9;
const optionalManager = referenceManagerSchema.optional();
const snapshotInterval = 60_000;
const noticeKey = 'atlas-workspace-revision';
const channelName = 'atlas-workspace-changes';
const tabId = crypto.randomUUID();
export type WorkspaceNotice = { revision: number; updatedAt: string; tabId: string };
export type WorkspaceRecovery = { invalidProjectCount: number; message: string; rawJson: string };
type WorkspaceRecords = { projects: Project[]; retained?: RetainedReference[]; bookmarks?: ScholarBookmark[]; manager?: ReferenceManager };
export type WorkspaceState = WorkspaceRecords & { revision: number; recovery?: WorkspaceRecovery };
export type WorkspaceSnapshot = WorkspaceRecords & { id: string; createdAt: string; revision: number; reason: 'automatic' | 'manual' | 'before-restore'; rawRecovery?: string };
export type SnapshotSummary = Omit<WorkspaceSnapshot, keyof WorkspaceRecords | 'rawRecovery'> & { projectCount: number; referenceCount: number; bookmarkCount: number; recoveryIncluded: boolean };
export class WorkspaceConflictError extends Error {
  constructor(readonly currentRevision: number) { super('Another tab saved a newer workspace. Download your current work before loading the latest saved copy.'); this.name = 'WorkspaceConflictError'; }
}
export class WorkspaceRecoveryRequiredError extends Error {
  constructor() { super('Some saved records need recovery. Automatic saving is paused to preserve the original records.'); this.name = 'WorkspaceRecoveryRequiredError'; }
}
export function decodeWorkspace(raw: unknown): WorkspaceState {
  if (raw === undefined) return { projects: [], revision: 0 };
  if (!raw || typeof raw !== 'object' || !('schemaVersion' in raw) || ![1, 2, 3, 4, 5, 6, 7, 8, workspaceFormatVersion].includes(Number(raw.schemaVersion)) || typeof raw.schemaVersion !== 'number' || !('projects' in raw) || !Array.isArray(raw.projects) || raw.projects.length > 100) throw Error('Saved workspace format could not be read. No stored records have been changed.');
  const revision = 'revision' in raw ? raw.revision : 0;
  if (!Number.isSafeInteger(revision) || Number(revision) < 0) throw Error('Saved workspace revision is invalid. No stored records have been changed.');
  const projects: Project[] = [], ids = new Set<string>();
  let invalidProjectCount = 0;
  for (const item of raw.projects) {
    const parsed = projectSchema.safeParse(item);
    if (!parsed.success || ids.has(parsed.data.id)) { invalidProjectCount++; continue; }
    projects.push(parsed.data); ids.add(parsed.data.id);
  }
  const retained = 'retained' in raw ? retainedReferencesSchema.parse(raw.retained) : undefined;
  const bookmarks = 'bookmarks' in raw ? scholarBookmarksSchema.parse(raw.bookmarks) : undefined;
  const manager = optionalManager.safeParse('manager' in raw ? raw.manager : undefined);
  const state: WorkspaceState = { projects, revision: Number(revision), ...(bookmarks && { bookmarks }),
    ...(retained && { retained }), ...(manager.data && { manager: manager.data }) };
  if (invalidProjectCount || !manager.success) {
    const problem = [invalidProjectCount ? `${invalidProjectCount} saved project records could not be opened.` : '',
      manager.success ? '' : 'Reference Manager records could not be opened.'].filter(Boolean).join(' ');
    state.recovery = { invalidProjectCount, rawJson: JSON.stringify(raw, null, 2),
      message: `${problem} Valid projects remain available. Saving is paused to preserve the original records. Download the original recovery file or restore a checked snapshot.` };
  }
  return state;
}
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('research-atlas', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('workspace');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(Error('Another Research Atlas tab is blocking local storage. Close that tab and retry.'));
  });
}
async function readRecord(key: string): Promise<unknown> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('workspace', 'readonly');
    const request = tx.objectStore('workspace').get(key);
    let result: unknown;
    request.onsuccess = () => { result = request.result; };
    tx.oncomplete = () => { db.close(); resolve(result); };
    tx.onabort = () => { db.close(); reject(tx.error ?? request.error); };
  });
}
export async function loadWorkspace(): Promise<WorkspaceState> { return decodeWorkspace(await readRecord('projects')); }
export async function loadProjects(): Promise<Project[]> { const result = await loadWorkspace(); if (result.recovery) throw new WorkspaceRecoveryRequiredError(); return result.projects; }
function notifyWorkspace(revision: number) {
  const notice: WorkspaceNotice = { revision, updatedAt: new Date().toISOString(), tabId };
  if (typeof window === 'undefined') return;
  try { if (typeof BroadcastChannel !== 'undefined') { const channel = new BroadcastChannel(channelName); channel.postMessage(notice); channel.close(); } } catch { /* Notifications must never invalidate a committed save. */ }
  try { localStorage.setItem(noticeKey, JSON.stringify(notice)); } catch { /* Atomic revision checks still prevent overwrites. */ }
}
export function subscribeWorkspace(listener: (notice: WorkspaceNotice) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const receive = (raw: unknown) => {
    if (!raw || typeof raw !== 'object' || !('revision' in raw) || !Number.isSafeInteger(raw.revision) || Number(raw.revision) < 0 || !('tabId' in raw) || typeof raw.tabId !== 'string' || raw.tabId === tabId || !('updatedAt' in raw) || typeof raw.updatedAt !== 'string') return;
    listener(raw as WorkspaceNotice);
  };
  let channel: BroadcastChannel | undefined;
  try { if (typeof BroadcastChannel !== 'undefined') channel = new BroadcastChannel(channelName); } catch { /* Fall back to storage events and atomic revision checks. */ }
  if (channel) channel.onmessage = event => receive(event.data);
  const storage = (event: StorageEvent) => {
    if (event.key !== noticeKey || !event.newValue || event.newValue.length > 1000) return;
    try { receive(JSON.parse(event.newValue)); } catch { /* Ignore unrelated or malformed notifications. */ }
  };
  window.addEventListener('storage', storage);
  return () => { channel?.close(); window.removeEventListener('storage', storage); };
}
function readSnapshots(raw: unknown): WorkspaceSnapshot[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap(item => {
    if (!item || typeof item !== 'object' || typeof item.id !== 'string' || typeof item.createdAt !== 'string' || !Number.isFinite(Date.parse(item.createdAt)) || !Number.isSafeInteger(item.revision) || item.revision < 0 || !['automatic', 'manual', 'before-restore'].includes(item.reason)) return [];
    const parsed = backupSchema.safeParse({ schemaVersion: 1, exportedAt: item.createdAt, projects: item.projects });
    const retained = retainedReferencesSchema.optional().safeParse(item.retained);
    const bookmarks = scholarBookmarksSchema.optional().safeParse(item.bookmarks);
    const manager = optionalManager.safeParse(item.manager);
    if (!parsed.success || !retained.success || !bookmarks.success || !manager.success) return [];
    return [{ id: item.id, createdAt: item.createdAt, revision: item.revision, reason: item.reason,
      projects: parsed.data.projects, ...(retained.data && { retained: retained.data }),
      ...(bookmarks.data && { bookmarks: bookmarks.data }), ...(manager.data && { manager: manager.data }),
      ...(typeof item.rawRecovery === 'string' ? { rawRecovery: item.rawRecovery } : {}) } as WorkspaceSnapshot];
  });
}
export function boundedSnapshots(snapshots: WorkspaceSnapshot[]): WorkspaceSnapshot[] {
  const selected: WorkspaceSnapshot[] = [];
  let bytes = 0;
  for (const snapshot of snapshots.slice().reverse()) {
    const size = new TextEncoder().encode(JSON.stringify(snapshot)).length;
    if (size > snapshotBudgetBytes || selected.length >= snapshotLimit || bytes + size > snapshotBudgetBytes) continue;
    selected.push(snapshot); bytes += size;
  }
  return selected.reverse();
}
function snapshotOf(state: WorkspaceState, reason: WorkspaceSnapshot['reason']): WorkspaceSnapshot {
  return { id: crypto.randomUUID(), createdAt: new Date().toISOString(), revision: state.revision, projects: state.projects,
    retained: state.retained, bookmarks: state.bookmarks, manager: state.manager, reason,
    ...(state.recovery ? { rawRecovery: state.recovery.rawJson } : {}) };
}
export function appendSnapshot(snapshots: WorkspaceSnapshot[], snapshot: WorkspaceSnapshot, requireRetention: boolean) {
  const next = boundedSnapshots([...snapshots, snapshot]);
  if (requireRetention && !next.some(item => item.id === snapshot.id)) throw Error('The current workspace exceeds the local snapshot budget. Download a portable backup before reducing its size or restoring through import. Nothing was replaced.');
  return next;
}
export type ProjectMutation = { kind: 'remove'; id: string } | { kind: 'rename'; id: string; title: string };

export function activeProjectId(projects: Project[], remembered: string | null) {
  return projects.find(item => item.id === remembered)?.id ?? projects[0]?.id ?? '';
}

// Only derive the edit from the workspace read inside the revision-checked transaction.
export function prepareProjectMutation(current: WorkspaceState, action: ProjectMutation, snapshots: WorkspaceSnapshot[]) {
  if (current.recovery) throw new WorkspaceRecoveryRequiredError();
  const target = current.projects.find(item => item.id === action.id);
  if (!target) throw Error('This project is no longer available. Refresh the workspace and try again.');
  if (action.kind === 'rename') {
    const title = action.title.trim();
    if (!title || title.length > 200) throw Error('Enter a project title of 1 to 200 characters.');
    const projects = title === target.title ? current.projects : current.projects.map(item =>
      item === target ? { ...item, title, updatedAt: new Date().toISOString() } : item);
    return { projects, retained: current.retained };
  }
  if (action.kind !== 'remove') throw Error('Unknown project action. Nothing was changed.');
  // Always capture the exact pre-delete revision, even within the automatic snapshot interval.
  const requiredSnapshots = appendSnapshot(snapshots, snapshotOf(current, 'manual'), true);
  const projects = current.projects.filter(item => item.id !== target.id);
  const retained = retainDeletedProjectReferences(current.retained ?? [], target, projects);
  return { projects, retained, requiredSnapshots };
}

type Mutation = Partial<WorkspaceRecords> & { expectedRevision: number; snapshotOnly?: boolean; restoreId?: string; clearSnapshots?: boolean; projectAction?: ProjectMutation };
async function writeWorkspace({ projects, retained, bookmarks, manager, expectedRevision, snapshotOnly, restoreId, clearSnapshots, projectAction }: Mutation): Promise<WorkspaceState> {
  const validated = projects === undefined ? undefined : backupSchema.parse({ schemaVersion: 1, exportedAt: new Date().toISOString(), projects }).projects;
  const validatedReferences = retained === undefined ? undefined : retainedReferencesSchema.parse(retained);
  const validatedBookmarks = bookmarks === undefined ? undefined : scholarBookmarksSchema.parse(bookmarks);
  const validatedManager = optionalManager.parse(manager);
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('workspace', 'readwrite'), store = tx.objectStore('workspace');
    const currentRequest = store.get('projects'), snapshotsRequest = store.get('snapshots');
    let failure: unknown, result: WorkspaceState, changed = false, applied = false;
    const apply = () => {
      if (applied || currentRequest.readyState !== 'done' || snapshotsRequest.readyState !== 'done') return;
      applied = true;
      try {
        const current = decodeWorkspace(currentRequest.result);
        if (current.revision !== expectedRevision) throw new WorkspaceConflictError(current.revision);
        if (clearSnapshots) { store.delete('snapshots'); result = current; return; }
        const snapshots = readSnapshots(snapshotsRequest.result), restored = restoreId ? snapshots.find(item => item.id === restoreId) : undefined;
        if (restoreId && !restored) throw Error('That snapshot is no longer available. Refresh the snapshot list.');
        if (current.recovery && !restoreId && !snapshotOnly) throw new WorkspaceRecoveryRequiredError();
        const mutation = projectAction && prepareProjectMutation(current, projectAction, snapshots);
        const nextProjects = mutation?.projects ?? restored?.projects ?? validated ?? current.projects;
        const nextRetained = restored ? (restored.retained ?? []) : (mutation?.retained ?? validatedReferences ?? current.retained ?? []);
        const nextBookmarks = restored ? (restored.bookmarks ?? []) : (validatedBookmarks ?? current.bookmarks ?? []);
        // Restoring a pre-manager snapshot replaces all records. A project-only edit keeps them.
        const nextManager = restored ? restored.manager : validatedManager ?? current.manager;
        if (snapshotOnly) {
          const snapshot = snapshotOf(current, 'manual'), next = appendSnapshot(snapshots, snapshot, true);
          store.put(next, 'snapshots'); result = current; return;
        }
        if (!restoreId && JSON.stringify(current.projects) === JSON.stringify(nextProjects)
          && JSON.stringify(current.retained ?? []) === JSON.stringify(nextRetained)
          && JSON.stringify(current.bookmarks ?? []) === JSON.stringify(nextBookmarks)
          && (nextManager === current.manager || JSON.stringify(current.manager) === JSON.stringify(nextManager))) { result = current; return; }
        const last = snapshots.at(-1);
        const shouldSnapshot = !!restoreId || ((current.projects.length > 0 || current.retained?.length || current.bookmarks?.length || current.manager) && (!last || Date.now() - Date.parse(last.createdAt) >= snapshotInterval));
        if (mutation?.requiredSnapshots) store.put(mutation.requiredSnapshots, 'snapshots');
        else if (shouldSnapshot) store.put(appendSnapshot(snapshots, snapshotOf(current, restoreId ? 'before-restore' : 'automatic'), !!restoreId), 'snapshots');
        if (current.revision >= Number.MAX_SAFE_INTEGER) throw Error('The workspace revision limit was reached. Export a portable backup before continuing.');
        const revision = current.revision + 1;
        const hasWritingMaterials = nextProjects.some(project => project.writingStudio?.setup?.materials || project.writingStudio?.journeyDraft?.setup.materials);
        const hasTools = nextProjects.some(p => p.dailyObjectives || p.contradictions || p.submissions ||
          p.writingStudio?.comments || p.manuscriptVersions?.some(v => v.writingStudio?.comments));
        // Even after an older restore, the before-restore snapshot may contain manager records.
        const schemaVersion = nextManager || currentRequest.result?.schemaVersion === workspaceFormatVersion
          ? workspaceFormatVersion : hasTools ? 8 : nextProjects.some(p => p.manuscriptVersions?.length) ? 7 : hasWritingMaterials ? 6 : nextRetained.length ? 5 : 4;
        store.put({ schemaVersion, ...(nextRetained.length ? { retained: nextRetained } : {}),
          ...(nextBookmarks.length ? { bookmarks: nextBookmarks } : {}), ...(nextManager && { manager: nextManager }),
          exportedAt: new Date().toISOString(), projects: nextProjects, revision }, 'projects');
        changed = true; result = { revision, projects: nextProjects, retained: nextRetained, bookmarks: nextBookmarks, manager: nextManager };
      } catch (error) { failure = error; tx.abort(); }
    };
    currentRequest.onsuccess = apply; snapshotsRequest.onsuccess = apply;
    tx.oncomplete = () => { db.close(); if (changed) notifyWorkspace(result.revision); resolve(result); };
    tx.onabort = () => { db.close(); reject(failure ?? tx.error ?? Error('Local save failed. Keep this tab open and download a recovery backup.')); };
  });
}
export function commitProjectMutation(projectAction: ProjectMutation, expectedRevision: number) {
  return writeWorkspace({ projectAction, expectedRevision });
}
export async function saveWorkspace(projects: Project[], expectedRevision: number, retained?: RetainedReference[], bookmarks?: ScholarBookmark[], manager?: ReferenceManager): Promise<number> {
  return (await writeWorkspace({ projects, retained, bookmarks, manager, expectedRevision })).revision;
}
export async function saveProjects(projects: Project[]) { const current = await loadWorkspace(); await saveWorkspace(projects, current.revision); }
export async function captureWorkspaceSnapshot(expectedRevision: number): Promise<void> { await writeWorkspace({ expectedRevision, snapshotOnly: true }); }
export async function clearWorkspaceSnapshots(expectedRevision: number): Promise<void> { await writeWorkspace({ expectedRevision, clearSnapshots: true }); }
export async function listWorkspaceSnapshots(): Promise<SnapshotSummary[]> {
  return readSnapshots(await readRecord('snapshots')).map(({ projects, retained, bookmarks, manager, rawRecovery, ...summary }) => ({
    ...summary, projectCount: projects.length, bookmarkCount: bookmarks?.length ?? 0,
    referenceCount: (manager?.standalone.length ?? 0) + (retained?.length ?? 0) + projects.reduce((sum, item) => sum + item.papers.length, 0),
    recoveryIncluded: !!rawRecovery })).reverse();
}
export async function loadWorkspaceSnapshot(id: string): Promise<WorkspaceSnapshot> { const snapshot = readSnapshots(await readRecord('snapshots')).find(item => item.id === id); if (!snapshot) throw Error('That snapshot is unavailable or could not be validated.'); return snapshot; }
export async function restoreWorkspaceSnapshot(id: string, expectedRevision: number): Promise<WorkspaceState> { return writeWorkspace({ expectedRevision, restoreId: id }); }
export function download(name: string, body: string, type = 'text/plain') { const url = URL.createObjectURL(new Blob([body], { type })); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }

const maxLibraryPdfBytes = 25 * 1024 * 1024;

export async function loadLibraryPdf(key: string): Promise<File | undefined> {
  const record = await readRecord(`library-pdf:${key}`);
  if (record instanceof File && record.size <= maxLibraryPdfBytes) return record;
  if (record instanceof Blob && record.size <= maxLibraryPdfBytes) return new File([record], 'attachment.pdf', { type: 'application/pdf' });
  if (record && typeof record === 'object' && 'name' in record && 'bytes' in record &&
      (!('version' in record) || record.version === 1) && typeof record.name === 'string' &&
      record.bytes instanceof ArrayBuffer && record.bytes.byteLength <= maxLibraryPdfBytes) {
    return new File([record.bytes], record.name, { type: 'application/pdf' });
  }
  return undefined;
}

type LibraryPdfAttachment = { version: 1; name: string; bytes: ArrayBuffer };
const readerNotesKey = (referenceKey: string) => 'library-pdf-notes:' + referenceKey;

export async function saveLibraryPdf(key: string, file?: File): Promise<void> {
  let attachment: LibraryPdfAttachment | undefined;
  if (file) {
    if (file.size > maxLibraryPdfBytes) throw Error('Choose a PDF up to 25 MB.');
    const bytes = await file.arrayBuffer();
    if (new TextDecoder().decode(new Uint8Array(bytes, 0, Math.min(5, bytes.byteLength))) !== '%PDF-') throw Error('Choose a valid PDF file.');
    // WebKit can reject file-picker-backed Blobs in IndexedDB. Store their copied bytes.
    attachment = { version: 1, name: file.name, bytes };
  }
  await writeLibraryPdf(key, attachment);
}

export function removeLibraryReferenceFiles(key: string): Promise<void> {
  return writeLibraryPdf(key, undefined, true);
}

async function writeLibraryPdf(key: string, attachment?: LibraryPdfAttachment, removeNotes = false): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('workspace', 'readwrite');
    const store = tx.objectStore('workspace');
    const record = `library-pdf:${key}`;
    if (attachment) store.put(attachment, record);
    else store.delete(record);
    if (removeNotes) store.delete(readerNotesKey(key));
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onabort = () => { db.close(); reject(tx.error ?? Error('Could not save the PDF on this device.')); };
  });
}

export async function loadLibraryPageNotes(referenceKey: string, digest: string) {
  return readReaderPageNotes(await readRecord(readerNotesKey(referenceKey)))
    .filter(note => note.digest === digest).sort((a, b) => a.page - b.page);
}

export async function saveLibraryPageNote(referenceKey: string, edit: ReaderNoteEdit) {
  const db = await openDB();
  return new Promise<ReaderPageNote | undefined>((resolve, reject) => {
    const tx = db.transaction('workspace', 'readwrite');
    const store = tx.objectStore('workspace');
    const key = readerNotesKey(referenceKey);
    const attachment = store.getKey('library-pdf:' + referenceKey);
    const request = store.get(key);
    let result: ReaderPageNote | undefined;
    let failure: unknown;
    request.onsuccess = () => {
      try {
        if (!attachment.result) throw Error('The PDF was removed. Attach it again to save this note.');
        const { record, saved } = reviseReaderPageNote(request.result, edit);
        result = saved;
        if (record.notes.length) store.put(record, key);
        else store.delete(key);
      } catch (error) { failure = error; tx.abort(); }
    };
    tx.oncomplete = () => { db.close(); resolve(result); };
    tx.onabort = () => { db.close(); reject(failure ?? tx.error ?? Error('The page note could not be saved on this device.')); };
  });
}
