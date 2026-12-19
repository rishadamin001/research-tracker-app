import {useStudyLabels} from '@/components/guided/studyLabels';
import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { loadLibraryPdf, saveLibraryPdf } from '@/lib/storage';
import { locatorPage } from '@/lib/library-pdf';

const AtlasPdfPage = lazy(() => import('./AtlasPdfPage'));

class ReaderBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed
      ? <p role="alert">Atlas Reader is unavailable. You can download the original PDF.</p>
      : this.props.children;
  }
}

export function LibraryPdf({ referenceKey, locator, manage = false, inline = false, onAttached }: { referenceKey: string; locator?: string; manage?: boolean; inline?: boolean; onAttached?: () => void }) {
  const studyLabel=useStudyLabels();
  const [file, setFile] = useState<{ pdf: File; url: string; key: string }>();
  const [readerOpen, setReaderOpen] = useState(false);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    let url: string | undefined;
    loadLibraryPdf(referenceKey).then(pdf => {
      if (!live) return;
      if (!pdf) { setFile(undefined); return; }
      url = URL.createObjectURL(pdf);
      setFile({ pdf, url, key: referenceKey });
    }).catch(() => { if (live && manage) setError('Could not open the saved PDF.'); });
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [referenceKey, revision, manage]);

  async function change(pdf?: File) {
    setBusy(true);
    setError('');
    try {
      await saveLibraryPdf(referenceKey, pdf);
      setReaderOpen(false);
      setFile(undefined);
      if (pdf) onAttached?.();
      setRevision(value => value + 1);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not save the PDF.');
    } finally { setBusy(false); }
  }

  const page = locator ? locatorPage(locator) : undefined;
  const attached = file?.key === referenceKey ? file : undefined;
  if (!manage && !attached) return null;
  const reader = attached && <ReaderBoundary key={attached.url}><Suspense fallback={<p role="status">Loading Atlas Reader…</p>}>
    <AtlasPdfPage key={page ?? 1} file={attached.pdf} referenceKey={referenceKey} initialPage={page} />
  </Suspense></ReaderBoundary>;
  return <div>
    {attached && <>
      <button type="button" className="button secondary small" aria-expanded={inline ? readerOpen : undefined}
        aria-haspopup={!inline ? 'dialog' : undefined} disabled={busy} onClick={() => setReaderOpen(open => !open)}>
        {readerOpen && inline ? 'Close Atlas Reader' : page ? 'Read in Atlas Reader at page ' + page : 'Read in Atlas Reader'}
      </button>
      {' '}<a className="text-button" href={attached.url + (page ? `#page=${page}` : '')} target="_blank" rel="noopener">
        {page ? `Open saved PDF at page ${page}` : manage ? `Open PDF: ${attached.pdf.name}` : 'Open saved PDF'}
      </a>
      {readerOpen && (inline ? reader : <AtlasDialog title="Atlas Reader" onClose={() => setReaderOpen(false)}>
        <p>{attached.pdf.name}</p>{reader}
        <a className="text-button" href={attached.url} download={attached.pdf.name}>{studyLabel("Download original PDF")}</a>
      </AtlasDialog>)}
    </>}
    {manage && <>
      {attached && <a className="text-button" href={attached.url} download={attached.pdf.name}>{studyLabel("Download saved PDF")}</a>}
      <label className="field"><span>{attached ? 'Replace PDF' : 'Attach PDF'}</span><input type="file" accept=".pdf,application/pdf" disabled={busy} onChange={event => {
        const pdf = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (pdf) void change(pdf);
      }} /></label>
      {attached && <button type="button" className="text-button danger" disabled={busy} onClick={() => void change()}>{studyLabel("Remove PDF attachment")}</button>}
      <p className="muted">PDFs up to 25 MB stay in this browser. Download PDFs and page notes separately to keep copies.</p>
      {error && <p role="alert">{error}</p>}
    </>}
  </div>;
}
