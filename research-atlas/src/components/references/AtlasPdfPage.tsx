import {useStudyLabels,useStudyText} from '@/components/guided/studyLabels';
import { ReaderHighlights } from './ReaderHighlights';
import { useEffect, useRef, useState } from 'react';
import { AnnotationMode, getDocument, GlobalWorkerOptions, type PDFDocumentProxy, type RenderTask } from 'pdfjs-dist/legacy/build/pdf.mjs';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url&no-inline';
import { fingerprintPdf } from '@/lib/reader-notes';
import { ReaderPageNoteDialog } from './ReaderPageNoteDialog';
import './atlas-pdf-page.css';

GlobalWorkerOptions.workerSrc = workerUrl;

const maxCanvasEdge = 1600;

export default function AtlasPdfPage({ file, referenceKey, initialPage }: { file: File; referenceKey: string; initialPage?: number }) {
  const studyLabel=useStudyLabels();
  const localize=useStudyText();
  const [document, setDocument] = useState<PDFDocumentProxy>();
  const [digest, setDigest] = useState<string>();
  const [notePage, setNotePage] = useState<number>();
  const [requested, setRequested] = useState(initialPage ?? 1);
  const [split, setSplit] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [rendered, setRendered] = useState<{ page: number; text?: string; error?: string }>();
  const surface = useRef<HTMLDivElement>(null);
  const total = document?.numPages ?? 0;
  const pageNumber = Math.max(1, Math.min(requested, total || requested));
  const pageReady = rendered?.page === pageNumber && !rendered.error;

  useEffect(() => {
    let active = true;
    let task: ReturnType<typeof getDocument> | undefined;
    void file.arrayBuffer().then(async data => {
      if (!active) return;
      // Start hashing before PDF.js transfers ownership of the buffer to its worker.
      void fingerprintPdf(data).then(value => { if (active) setDigest(value); }).catch(() => { if (active) setDigest(''); });
      task = getDocument({
        data, enableXfa: false, useWasm: false, useSystemFonts: true, disableFontFace: true,
        maxImageSize: 16_000_000, canvasMaxAreaInBytes: 32_000_000,
      });
      const pdf = await task.promise;
      if (active) setDocument(pdf);
    }).catch((error: unknown) => {
      if (!active) return;
      setLoadError(error instanceof Error && error.name === 'PasswordException'
        ? 'This PDF is password protected. Open the original file to unlock it.'
        : 'Atlas Reader could not open this PDF. Try opening the original file.');
    });
    return () => { active = false; void task?.destroy().catch(() => {}); };
  }, [file]);

  useEffect(() => {
    if (!document) return;
    const container = surface.current!;
    let active = true;
    let task: RenderTask | undefined;
    let releasePage: (() => void) | undefined;
    const canvas = window.document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    void document.getPage(pageNumber).then(async page => {
      if (!active) return;
      releasePage = () => { page.cleanup(); };
      const dimensions = page.getViewport({ scale: 1 });
      const scale = maxCanvasEdge / Math.max(dimensions.width, dimensions.height);
      const viewport = page.getViewport({ scale });
      canvas.width = Math.max(1, Math.ceil(viewport.width));
      canvas.height = Math.max(1, Math.ceil(viewport.height));
      task = page.render({ canvas, viewport, annotationMode: AnnotationMode.DISABLE });
      await task.promise;
      if (!active) return;
      container.replaceChildren(canvas);
      setRendered({ page: pageNumber });
      const content = await page.getTextContent().catch(() => undefined);
      if (!active) return;
      const text = (content?.items ?? []).flatMap(item => 'str' in item ? [item.str + (item.hasEOL ? '\n' : ' ')] : []).join('').trim();
      setRendered({ page: pageNumber, text: text.slice(0, 30_000) });
    }).catch(() => {
      if (active) setRendered({ page: pageNumber, error: 'This page could not be displayed. Try another page or open the original file.' });
    });
    return () => {
      active = false; task?.cancel(); releasePage?.(); container.replaceChildren();
      canvas.width = 0; canvas.height = 0;
    };
  }, [document, pageNumber]);

  function goToPage(page: number) {
    setRendered(undefined);
    setRequested(page);
  }

  if (loadError) return <p role="alert">{loadError}</p>;
  return <>
    {total > 0 && <div className="atlas-reader-controls" role="group" aria-label={studyLabel("PDF page controls")}>
      <button type="button" className="button secondary small" disabled={pageNumber <= 1} onClick={() => goToPage(pageNumber - 1)}>{studyLabel("Previous")}</button>
      <form key={pageNumber} onSubmit={event => {
        event.preventDefault();
        const selected = Number(new FormData(event.currentTarget).get('page'));
        if (Number.isSafeInteger(selected) && selected >= 1 && selected <= total && selected !== pageNumber) goToPage(selected);
      }}>
        <label>{studyLabel("Page")} <input name="page" aria-label={studyLabel("PDF page")} type="number" min={1} max={total} required defaultValue={pageNumber} /> / {total}</label>
        <button type="submit" className="button secondary small">{studyLabel("Go")}</button>
      </form>
      <button type="button" className="button secondary small" disabled={pageNumber >= total} onClick={() => goToPage(pageNumber + 1)}>{studyLabel("Next")}</button>
      <button type="button" className="button secondary small" disabled={!pageReady || !digest} aria-haspopup="dialog"
        onClick={() => setNotePage(pageNumber)}>{studyLabel("Page note")}</button>
      <button type="button" className="button secondary small" aria-pressed={split} onClick={() => setSplit(!split)}>{studyLabel("Split reading")}</button>
      <button type="button" className="button secondary small" aria-label={studyLabel("Zoom PDF")}  aria-pressed={zoom} onClick={() => setZoom(value => !value)}>{studyLabel("Zoom")}</button>
    </div>}
    {total > 0 && initialPage && initialPage > total && <p className="muted">Page {initialPage} is outside this PDF. The last available page is shown.</p>}
    <div className="reader-spread" data-split={split}>
    <div ref={surface} className="atlas-reader-page" data-zoom={zoom} hidden={!pageReady} tabIndex={zoom && pageReady ? 0 : undefined} role="img" aria-label={studyLabel('PDF page')+' ' + pageNumber} />
    {pageReady && rendered.text && digest && <ReaderHighlights key={digest + ':' + pageNumber} text={rendered.text}
      split={split} storageKey={'atlas-highlight:' + referenceKey + ':' + digest + ':' + pageNumber} />}
    </div>
    {digest === '' && <p className="muted">{studyLabel("Page notes are unavailable because the file could not be identified.")}</p>}
    {rendered?.error ? <p role="alert">{localize(rendered.error)}</p> : !pageReady && <p role="status">{studyLabel(total ? 'Rendering PDF page…' : 'Opening PDF…')}</p>}
    {notePage !== undefined && digest && <ReaderPageNoteDialog referenceKey={referenceKey} digest={digest}
      page={notePage} fileName={file.name} close={() => setNotePage(undefined)} />}
    {pageReady && (!rendered.text || !digest) && <details key={pageNumber}><summary>{studyLabel("Page text")}</summary>{rendered.text ? <p className="atlas-reader-text">{rendered.text}</p> : <p className="muted">{studyLabel(rendered.text === undefined ? 'Loading page text…' : 'No selectable text available on this page.')}</p>}</details>}
  </>;
}
