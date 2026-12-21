import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import type { ScholarBookmark } from '@/lib/scholar-bookmarks';
import type { ReferenceManager } from '@/lib/reference-manager';
import { type Project } from '@/lib/model';
import { retainDeletedProjectReferences, type RetainedReference } from '@/lib/atlas-library';
import { activeProjectId, commitProjectMutation, loadWorkspace, saveWorkspace, subscribeWorkspace, WorkspaceConflictError, type ProjectMutation } from '@/lib/storage';

export function useWorkspaceStorage(evidenceEditingRef: React.RefObject<boolean>, setNotice: (message: string) => void) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [retained, setRetained] = useState<RetainedReference[]>([]);
  const [bookmarks, setBookmarks] = useState<ScholarBookmark[]>([]);
  const [manager, setManager] = useState<ReferenceManager>();
  const [active, setActive] = useState('');
  const [ready, setReady] = useState(false);
  const [saveState, setSaveState] = useState('Opening local workspace…');
  const [storageConflict, setStorageConflict] = useState(false);
  const [storageOperation, setBusy] = useState(false);
  const busy = useRef(false);
  const latestProjects = useRef(projects);
  useLayoutEffect(() => { latestProjects.current = projects; }, [projects]);
  function setStorageOperation(value: boolean) {
    // Lock synchronously so two submissions in a single render cannot both start.
    busy.current = value;
    setBusy(value);
  }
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
      setManager(workspace.manager);
      let remembered: string | null = null;
      try { remembered = sessionStorage.getItem('atlas-active'); } catch { /* Session selection is optional. */ }
      setActive(activeProjectId(records, remembered));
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
    if (!ready || storageOperation || loadFailed.current || writeBlocked.current || saveRevision.current === savedLocalRevision.current) return;
    const revision = saveRevision.current;
    saveQueue.current = saveQueue.current.catch(() => {}).then(async () => {
      if (writeBlocked.current) return;
      diskRevision.current = await saveWorkspace(projects, diskRevision.current, retained, bookmarks, manager);
      savedLocalRevision.current = revision;
    }).then(() => {
      if (writeBlocked.current) return;
      if (revision === saveRevision.current) setSaveState('Saved on this device');
    }).catch(error => {
      if (error instanceof WorkspaceConflictError) { writeBlocked.current = true; setStorageConflict(true); setSaveState('Another tab saved changes — saving paused'); return; }
      if (revision === saveRevision.current) setSaveState('Could not save. Download a backup.');
    });
  }, [projects, retained, bookmarks, manager, ready, storageOperation]);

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
      if (!busy.current && saveRevision.current === savedLocalRevision.current && !evidenceEditingRef.current) return;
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

  async function mutateProject(action: ProjectMutation) {
    if (busy.current) throw Error('Another workspace change is in progress. Please wait.');
    if (!ready || loadFailed.current || writeBlocked.current) throw Error('Resolve the local storage or recovery issue before changing a project.');
    if (evidenceEditingRef.current) throw Error('Save or cancel your open edits before changing this project.');
    const target = projects.find(item => item.id === action.id);
    if (!target || latestProjects.current !== projects) throw Error('The project list changed. Open the project menu again.');
    setStorageOperation(true);
    try {
      await saveQueue.current;
      if (writeBlocked.current || saveRevision.current !== savedLocalRevision.current) {
        throw Error('Your latest changes have not been saved. Check storage and keep a backup before trying again.');
      }
      const result = await commitProjectMutation(action, diskRevision.current);
      diskRevision.current = result.revision;
      // Preserve unrelated edits that finished while IndexedDB was committing. Their
      // autosave resumes with the new revision when the operation lock is released.
      if (action.kind === 'remove') {
        setProjects(items => items.filter(item => item.id !== action.id));
        setRetained(items => items === retained ? result.retained ?? [] :
          retainDeletedProjectReferences(items, target, result.projects));
        if (active === action.id) selectProject(activeProjectId(result.projects, active));
      } else {
        const renamed = result.projects.find(item => item.id === action.id)!;
        setProjects(items => items.map(item => item.id === action.id ?
          { ...item, title: renamed.title, updatedAt: renamed.updatedAt } : item));
      }
      return result;
    } catch (error) {
      if (error instanceof WorkspaceConflictError) {
        writeBlocked.current = true;
        setStorageConflict(true);
        setSaveState('Another tab saved changes — saving paused');
      }
      if (error instanceof DOMException) throw Error(action.kind === 'remove'
        ? 'Could not save the recovery snapshot and delete the project. Nothing was removed. Check available storage and try again.'
        : 'Could not save the new title. Check available storage and try again.');
      throw error;
    } finally { setStorageOperation(false); }
  }

  async function applySync(before: Project, after: Project) {
    if (busy.current || latestProjects.current !== projects || writeBlocked.current || loadFailed.current || saveRevision.current !== savedLocalRevision.current ||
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
    projects, setProjects, retained, setRetained, bookmarks, setBookmarks, manager, setManager, active, ready, saveState, setSaveState,
    storageConflict, setStorageConflict, storageOperation, setStorageOperation, recoveryRaw,
    setRecoveryRaw, loadFailed, saveRevision, diskRevision, savedLocalRevision, writeBlocked,
    selectProject, markDirty, applySync, mutateProject
  };
}
