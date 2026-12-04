import { useEffect, useState } from 'react';
import { loadLibraryPdf, saveLibraryPdf } from '@/lib/storage';
import { locatorPage } from '@/lib/library-pdf';

export function LibraryPdf({ referenceKey, locator, manage = false, onAttached }: { referenceKey: string; locator?: string; manage?: boolean; onAttached?: () => void }) {
  const [file, setFile] = useState<{ name: string; url: string }>();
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
      setFile({ name: pdf.name, url });
    }).catch(() => { if (live && manage) setError('Could not open the saved PDF.'); });
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [referenceKey, revision, manage]);

  async function change(pdf?: File) {
    setBusy(true);
    setError('');
    try {
      await saveLibraryPdf(referenceKey, pdf);
      if (pdf) onAttached?.();
      setRevision(value => value + 1);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not save the PDF.');
    } finally { setBusy(false); }
  }

  const page = locator && locatorPage(locator);
  if (!manage && !file) return null;
  return <div>
    {file && <a className="text-button" href={file.url + (page ? `#page=${page}` : '')} target="_blank" rel="noopener">
      {page ? `Open saved PDF at page ${page}` : manage ? `Open PDF: ${file.name}` : 'Open saved PDF'}
    </a>}
    {manage && <>
      {file && <a className="text-button" href={file.url} download={file.name}>Download saved PDF</a>}
      <label className="field"><span>{file ? 'Replace PDF' : 'Attach PDF'}</span><input type="file" accept=".pdf,application/pdf" disabled={busy} onChange={event => {
        const pdf = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (pdf) void change(pdf);
      }} /></label>
      {file && <button type="button" className="text-button danger" disabled={busy} onClick={() => void change()}>Remove PDF attachment</button>}
      <p className="muted">PDFs stay in this browser. Keep a separate copy of each file.</p>
      {error && <p role="alert">{error}</p>}
    </>}
  </div>;
}
