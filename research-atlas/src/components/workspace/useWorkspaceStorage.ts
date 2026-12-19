import { useEffect, useRef, useState } from 'react';

import type { ScholarBookmark } from '@/lib/scholar-bookmarks';
import { type Project } from '@/lib/model';
import { type RetainedReference } from '@/lib/atlas-library';
import { loadWorkspace, saveWorkspace, subscribeWorkspace, WorkspaceConflictError } from '@/lib/storage';

export function useWorkspaceStorage(evidenceEditingRef: React.RefObject<boolean>, setNotice: (message: string) => void) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [retained, setRetained] = useState<RetainedReference[]>([]);
  const [bookmarks, setBookmarks] = useState<ScholarBookmark[]>([]);
  const [active, setActive] = useState('');
  const [ready, setReady] = useState(false);
  const [saveState, setSaveState] = useState('Opening local workspace…');
  const [storageConflict, setStorageConflict] = useState(false);
  const [storageOperation, setStorageOperation] = useState(false);
  const [recoveryRaw, setRecoveryRaw] = useState('');
  const saveQueue = useRef(Promise.resolve());
  const loadFailed = useRef(false);
  const saveRevision = useRef(0);
  const diskRevision = useRef(0);
  const savedLocalRevision = useRef(0);
  const writeBlocked = useRef(false);
  useEffect(() => {
    let live = true;
    loadWorkspace().then(workspace => {
      if (!live) return;
      const records = workspace.projects;
      diskRevision.current = workspace.revision;
      if (workspace.recovery) { writeBlocked.current = true; setRecoveryRaw(workspace.recovery.rawJson); setNotice(workspace.recovery.message); }
      setProjects(records);
      setRetained(workspace.retained ?? []);
      setBookmarks(workspace.bookmarks ?? []);
      let remembered: string | null = null;
      try { remembered = sessionStorage.getItem('atlas-active'); } catch { /* Session selection is optional. */ }
      setActive(records.find(record => record.id === remembered)?.id ?? records[0]?.id ?? '');
      setSaveState(workspace.recovery ? 'Recovery mode — saving paused' : 'Saved on this device');
      setReady(true);
    }).catch(() => {
      if (!live) return;
      loadFailed.current = true;
      setSaveState('Local storage unavailable');
      setNotice('Your workspace could not be opened. Changes in this session can be downloaded as a backup.');
      setReady(true);
    });
    return () => { live = false; };
  }, [setNotice]);

  useEffect(() => {
    if (!ready || loadFailed.current || writeBlocked.current || saveRevision.current === savedLocalRevision.current) return;
    const revision = saveRevision.current;
    saveQueue.current = saveQueue.current.catch(() => {}).then(async () => {
      if (writeBlocked.current) return;
      diskRevision.current = await saveWorkspace(projects, diskRevision.current, retained, bookmarks);
      savedLocalRevision.current = revision;
    }).then(() => {
      if (writeBlocked.current) return;
      if (revision === saveRevision.current) setSaveState('Saved on this device');
    }).catch(error => {
      if (error instanceof WorkspaceConflictError) { writeBlocked.current = true; setStorageConflict(true); setSaveState('Another tab saved changes — saving paused'); return; }
      if (revision === saveRevision.current) setSaveState('Could not save. Download a backup.');
    });
  }, [projects, retained, bookmarks, ready]);

  useEffect(() => {
    if (!ready) return;
    return subscribeWorkspace(event => {
    if (event.revision <= diskRevision.current || loadFailed.current) return;
    writeBlocked.current = true;
    setStorageConflict(true);
    setSaveState('Another tab saved changes — saving paused');
    });
  }, [ready]);

  useEffect(() => {
    if (!ready) return;
    const warn = (event: BeforeUnloadEvent) => {
      if (saveRevision.current === savedLocalRevision.current && !evidenceEditingRef.current) return;
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [ready, evidenceEditingRef]);

  function selectProject(id: string) {
    if (evidenceEditingRef.current) { setNotice('Save or cancel your open edits before switching projects.'); return; }
    setActive(id);
    try { sessionStorage.setItem('atlas-active', id); } catch { /* Session selection is optional. */ }
  }

  async function applySync(before: Project, after: Project) {
    if (writeBlocked.current || loadFailed.current || saveRevision.current !== savedLocalRevision.current ||
        !projects.includes(before) || before.id !== after.id || evidenceEditingRef.current) {
      throw Error('Finish your local changes and check for updates again.');
    }
    const next = projects.map(item => item === before ? after : item);
    setStorageOperation(true);
    try {
      // Advance the account link only after the IndexedDB transaction commits.
      diskRevision.current = await saveWorkspace(next, diskRevision.current, retained);
      setProjects(next);
    } catch (error) {
      if (error instanceof WorkspaceConflictError) {
        writeBlocked.current = true;
        setStorageConflict(true);
        setSaveState('Another tab saved changes — saving paused');
      }
      throw error;
    } finally { setStorageOperation(false); }
  }

  function markDirty() {
    ++saveRevision.current;
    setSaveState(writeBlocked.current ? 'Saving paused — keep a recovery backup' : loadFailed.current ? 'Local storage unavailable' : 'Saving…');
  }

  return {
    projects, setProjects, retained, setRetained, bookmarks, setBookmarks, active, ready, saveState, setSaveState,
    storageConflict, setStorageConflict, storageOperation, setStorageOperation, recoveryRaw,
    setRecoveryRaw, loadFailed, saveRevision, diskRevision, savedLocalRevision, writeBlocked,
    selectProject, markDirty, applySync
  };
}
