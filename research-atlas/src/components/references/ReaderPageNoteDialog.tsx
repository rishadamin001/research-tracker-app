import {useStudyLabels,useStudyText} from '@/components/guided/studyLabels';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { pageNoteLength, ReaderNoteConflictError, type ReaderPageNote } from '@/lib/reader-notes';
import { download, loadLibraryPageNotes, saveLibraryPageNote } from '@/lib/storage';

export function ReaderPageNoteDialog({ referenceKey, digest, page, fileName, close }: {
  referenceKey: string; digest: string; page: number; fileName: string; close: () => void;
}) {
  const studyLabel=useStudyLabels();
  const localize=useStudyText();
  const field = useRef<HTMLTextAreaElement>(null);
  const keepButton = useRef<HTMLButtonElement>(null);
  const [notes, setNotes] = useState<ReaderPageNote[]>();
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<'discard' | 'delete'>();
  const [conflict, setConflict] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const current = notes?.find(note => note.page === page);
  const dirty = draft.trim() !== (current?.text ?? '');

  useEffect(() => {
    let active = true;
    void loadLibraryPageNotes(referenceKey, digest).then(saved => {
      if (!active) return;
      setNotes(saved);
      setDraft(saved.find(note => note.page === page)?.text ?? '');
    }).catch(() => { if (active) setError('Could not open saved page notes.'); });
    return () => { active = false; };
  }, [referenceKey, digest, page, loadAttempt]);

  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = '';
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  useLayoutEffect(() => { if (confirm) keepButton.current?.focus(); }, [confirm]);

  function reload() {
    setNotes(undefined);
    setConfirm(undefined);
    setConflict(false);
    setNotice('');
    setError('');
    setLoadAttempt(value => value + 1);
  }

  async function save(text: string | null) {
    if (!notes || busy || conflict) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const saved = await saveLibraryPageNote(referenceKey, { digest, page, expectedRevision: current?.revision, text });
      setNotes(previous => [...(previous ?? []).filter(note => note.page !== page), ...(saved ? [saved] : [])]);
      setDraft(saved?.text ?? '');
      setNotice(saved ? 'Note saved on this device.' : 'Page note deleted.');
      field.current?.focus({ preventScroll: true });
    } catch (failure) {
      setConflict(failure instanceof ReaderNoteConflictError);
      setError(failure instanceof Error ? failure.message : 'Could not save the page note.');
    } finally {
      setConfirm(undefined);
      setBusy(false);
    }
  }

  return <AtlasDialog title={'Page ' + page + ' note'} sheet onClose={() => {
    if (!busy) {
      if (dirty) setConfirm('discard');
      else close();
    }
  }}>
    <p className="muted">{studyLabel("Page notes stay on this device with this copy of the PDF.")}</p>
    {notes ? <form className="reader-note-form" onSubmit={event => { event.preventDefault(); if (dirty && draft.trim()) void save(draft); }}>
      <label className="field"><span>{studyLabel("Note for page")} {page}</span><textarea ref={field} rows={4} maxLength={pageNoteLength} value={draft}
        placeholder={studyLabel("Record a finding, question or reminder.")}
        onChange={event => { setDraft(event.target.value); setNotice(''); setConfirm(undefined); }} readOnly={busy} /></label>
      {confirm && <div className="reader-note-confirm" role="group" aria-label={studyLabel("Confirm note action")}>
        <p>{studyLabel(confirm === 'discard' ? 'Discard your unsaved edits?' : dirty ? 'Delete this page note and discard your edits?' : 'Delete the saved note on this page?')}</p>
        <div className="button-row">
          <button type="button" ref={keepButton} className="button secondary small" onClick={() => { setConfirm(undefined); field.current?.focus(); }}>{studyLabel("Keep editing")}</button>
          <button type="button" className="button danger small" disabled={busy}
            onClick={() => { if (confirm === 'discard') close(); else void save(null); }}>
            {studyLabel(confirm === 'discard' ? 'Discard edits' : 'Delete note')}
          </button>
        </div>
      </div>}
      <div className="button-row">
        <button className="button small" type="submit" disabled={busy || conflict || !dirty || !draft.trim()}>{studyLabel("Save note")}</button>
        {current && confirm !== 'delete' && <button type="button" className="text-button danger" disabled={busy || conflict}
          onClick={() => setConfirm('delete')}>{studyLabel("Delete page note")}</button>}
        {notes.length > 0 && <button type="button" className="text-button" onClick={() => download(
          'atlas-page-notes.txt',
          [fileName, ...notes.slice().sort((a, b) => a.page - b.page).map(note => 'Page ' + note.page + '\n' + note.text)].join('\n\n'),
        )}>{studyLabel("Download saved notes")}</button>}
      </div>
    </form> : !error && <p role="status">{studyLabel("Loading page notes…")}</p>}
    {notice && <p role="status">{localize(notice)}</p>}
    {error && <p role="alert">{localize(error)}</p>}
    {conflict && <button type="button" className="button secondary small" onClick={reload}>{studyLabel("Discard edits and load saved note")}</button>}
    {!notes && error && <button type="button" className="button secondary small" onClick={reload}>{studyLabel("Retry loading notes")}</button>}
  </AtlasDialog>;
}
