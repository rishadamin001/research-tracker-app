import {useGuided} from '@/components/guided/context';
import {useStudyLabels,useStudyText} from '@/components/guided/studyLabels';
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Download, FileUp } from 'lucide-react';
import type { Paper, Project } from '@/lib/model';
import { exportReferences, parseReferenceFile, projectReferenceLimit, referenceFileLimit, reviewReferenceImport, type ReferenceFormat } from '@/lib/reference-exchange';
import { download } from '@/lib/storage';
import './reference-exchange.css';
import { pageSize } from './reference-page-size';
import { ReferenceDetails } from './ReferenceDetails';
import { ReferencePageButtons } from './ReferencePageButtons';
import { ReferenceTransferGuides } from './ReferenceTransferGuides';

type Preview = ReturnType<typeof parseReferenceFile> & { fileName: string };

export function ReferenceExchange({ project, onImport, importOnlyOpen, library = false }: { project: Pick<Project, 'title' | 'papers'>; onImport: (papers: Paper[]) => void; importOnlyOpen?: boolean; library?: boolean }) {
  const studyLabel=useStudyLabels();
  const ui=useStudyText();
  const {bn}=useGuided();
  const [open, setOpen] = useState(false);
  const importOpen = importOnlyOpen ?? open;
  const importInput = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<Preview>();
  const [includeMatches, setIncludeMatches] = useState<Set<string>>(() => new Set());
  const [excludeNew, setExcludeNew] = useState<Set<string>>(() => new Set());
  const [importPage, setImportPage] = useState(0);
  const [exactPage, setExactPage] = useState(0);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [exportSelection, setExportSelection] = useState<Set<string> | null>(null);
  const [exportQuery, setExportQuery] = useState('');
  const [exportPage, setExportPage] = useState(0);

  const reviewed = useMemo(() => preview && reviewReferenceImport(preview.papers, project.papers), [preview, project.papers]);
  const accepted = reviewed?.additions.filter(({ paper, similar }) => similar ? includeMatches.has(paper.id) : !excludeNew.has(paper.id)) ?? [];
  const possibleCount = reviewed?.additions.filter(item => item.similar).length ?? 0;
  const available = library ? Infinity : projectReferenceLimit - project.papers.length;
  const importPages = Math.ceil((reviewed?.additions.length ?? 0) / pageSize);
  const exactPages = Math.ceil((reviewed?.duplicates ?? 0) / pageSize);
  const visibleImportPage = Math.min(importPage, Math.max(0, importPages - 1));
  const visibleExactPage = Math.min(exactPage, Math.max(0, exactPages - 1));
  const matching = useMemo(() => {
    const query = exportQuery.trim().toLocaleLowerCase();
    return project.papers.filter(paper => [paper.title, paper.authors, paper.doi, paper.journal, ...(paper.tags ?? [])]
      .some(value => value?.toLocaleLowerCase().includes(query)));
  }, [exportQuery, project.papers]);
  const exportPages = Math.ceil(matching.length / pageSize);
  const visibleExportPage = Math.min(exportPage, Math.max(0, exportPages - 1));
  const chosen = exportSelection === null ? project.papers : project.papers.filter(paper => exportSelection.has(paper.id));
  const seed = chosen.length === 1 ? chosen[0] : undefined;

  useEffect(() => {
    if (importOpen) importInput.current?.focus();
  }, [importOpen]);

  function clearPreview() {
    setPreview(undefined);
    setIncludeMatches(new Set());
    setExcludeNew(new Set());
    setImportPage(0);
    setExactPage(0);
  }

  async function readFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    clearPreview();
    setError('');
    setNotice('');
    const format = /\.ris$/i.test(file.name) ? 'ris' : /\.bib(?:tex)?$/i.test(file.name) ? 'bibtex' : undefined;
    if (!format) { setError('Choose a .ris, .bib, or .bibtex file.'); return; }
    if (file.size > referenceFileLimit) { setError('Choose a reference file under 1 MB.'); return; }
    setReading(true);
    try {
      const content = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
      setPreview({ ...parseReferenceFile(content, format), fileName: file.name });
    } catch (failure) {
      setError(failure instanceof TypeError ? 'Save the reference file with UTF-8 encoding and try again.'
        : failure instanceof Error ? failure.message : 'Atlas could not read this reference file.');
    } finally { setReading(false); }
  }

  function exportFile(format: ReferenceFormat) {
    if (!chosen.length) return;
    download(`references.${format === 'ris' ? 'ris' : 'bib'}`, exportReferences(chosen, format), 'text/plain;charset=utf-8');
  }

  function importAccepted() {
    if (!accepted.length || accepted.length > available) return;
    onImport([...project.papers, ...accepted.map(item => item.paper)]);
    setNotice(`${accepted.length} ${accepted.length === 1 ? 'reference added' : 'references added'} to ${project.title}.`);
    clearPreview();
  }

  if (importOnlyOpen === false) return null;
  return <section className="panel reference-exchange" aria-label={ui("Reference exchange")}>
    <h2>{importOnlyOpen ? (bn?`${project.title} প্রকল্পে সূত্র আনুন`:`Import references into ${project.title}`) : ui('Import and export references')}</h2>
    {importOnlyOpen === undefined && <>
    <p>{bn?<><strong>{project.title}</strong> ও অন্য গবেষণা সরঞ্জামের মধ্যে সূত্রের তথ্য আদান-প্রদান করুন। নোট, বাছাইয়ের সিদ্ধান্ত ও খসড়া নিতে প্রকল্পের ব্যাকআপ ব্যবহার করুন।</>:<>Move citation metadata between <strong>{project.title}</strong> and another research tool. Use a project backup to move notes, screening decisions and drafts.</>}</p>
    <div className="button-row">
      <button type="button" className="button secondary" aria-expanded={open} onClick={() => setOpen(value => !value)}><FileUp size={16} aria-hidden="true" /> {ui("Import reference file")}</button>
      <button type="button" className="button secondary" disabled={!project.papers.length} aria-expanded={exportSelection !== null} onClick={() => setExportSelection(value => value === null ? new Set() : null)}>
        {ui(exportSelection === null ? 'Choose references to export' : 'Export the whole project instead')}
      </button>
    </div>
    {exportSelection !== null && <fieldset className="planner-checks reference-options">
      <legend>{studyLabel("References to export")}</legend>
      <label className="field"><span>{studyLabel("Filter export references")}</span><input type="search" maxLength={300} value={exportQuery} onChange={event => { setExportQuery(event.target.value); setExportPage(0); }} placeholder={ui("Title, author, DOI, publication or tag")} /></label>
      <p role="status">{chosen.length} of {project.papers.length} selected · {matching.length} match the filter</p>
      <div className="button-row">
        <button type="button" className="button secondary small" disabled={!matching.length} onClick={() => setExportSelection(ids => new Set([...(ids ?? []), ...matching.map(paper => paper.id)]))}>{studyLabel("Select all matching references")}</button>
        <button type="button" className="button secondary small" disabled={!chosen.length} onClick={() => setExportSelection(new Set())}>{studyLabel("Clear selection")}</button>
      </div>
      {matching.slice(visibleExportPage * pageSize, (visibleExportPage + 1) * pageSize).map(paper => <label className="reference-select" key={paper.id}>
        <input type="checkbox" aria-label={`Export ${paper.title}${paper.doi ? ` (DOI ${paper.doi})` : ''}`} checked={exportSelection.has(paper.id)} onChange={event => {
          const next = new Set(exportSelection);
          if (event.target.checked) next.add(paper.id);
          else next.delete(paper.id);
          setExportSelection(next);
        }} />
        <span><strong>{paper.title}</strong><ReferenceDetails paper={paper} /></span>
      </label>)}
      <ReferencePageButtons name="Export reference pages" page={visibleExportPage} total={exportPages} onChange={setExportPage} />
    </fieldset>}
    <div className="button-row reference-export-actions">
      <button type="button" className="button secondary" disabled={!chosen.length} onClick={() => exportFile('ris')}><Download size={16} aria-hidden="true" /> {ui("Export RIS")}</button>
      <button type="button" className="button secondary" disabled={!chosen.length} onClick={() => exportFile('bibtex')}><Download size={16} aria-hidden="true" /> {ui("Export BibTeX")}</button>
    </div>
    <ReferenceTransferGuides seed={seed} />
    </>}
    {importOpen && <div className="recommendation">
      <p>Choose a UTF-8 RIS or BibTeX file up to 1 MB. Atlas reads it on this device.</p>
      <label className="field"><span>RIS or BibTeX file</span><input ref={importInput} type="file" accept=".ris,.bib,.bibtex" disabled={reading} onChange={readFile} /></label>
      {reading && <p role="status">Opening the reference file…</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {preview && reviewed && <section aria-label={ui("Reference import preview")}>
        <h3>{studyLabel("Preview reference import")}</h3>
        <p><strong>{preview.fileName}</strong> → {project.title}</p>
        <p role="status">{accepted.length} ready to add · {reviewed.duplicates} exact matches skipped · {preview.skipped} without titles skipped</p>
        {reviewed.additions.length > 0 && <fieldset className="planner-checks reference-options">
          <legend>{studyLabel("Choose which references to add")}</legend>
          <p>New references are selected. Review the {possibleCount} possible {possibleCount === 1 ? 'duplicate' : 'duplicates'} and select any versions you want to keep separately.</p>
          {reviewed.additions.slice(visibleImportPage * pageSize, (visibleImportPage + 1) * pageSize).map(({ paper, similar, similarOrigin }) => <div key={paper.id} className="reference-review">
            <label className="reference-select">
              <input type="checkbox" checked={similar ? includeMatches.has(paper.id) : !excludeNew.has(paper.id)}
                aria-label={`${similar ? 'Keep' : 'Add'} ${paper.title}${similar ? ' as a separate reference' : ''}${paper.doi ? ` (DOI ${paper.doi})` : ''}`}
                onChange={event => {
                  const checked = event.target.checked;
                  const change = similar ? setIncludeMatches : setExcludeNew;
                  change(values => {
                    const next = new Set(values);
                    if (similar ? checked : !checked) next.add(paper.id);
                    else next.delete(paper.id);
                    return next;
                  });
                }} />
              <span><strong>{paper.title}</strong><ReferenceDetails paper={paper} /></span>
            </label>
            {similar && <div className="reference-match">
              <strong>Possible match {similarOrigin === 'project' ? 'in this project' : 'earlier in this file'}</strong>
              <span className="reference-detail">{similar.title}</span>
              <ReferenceDetails paper={similar} />
            </div>}
          </div>)}
          <ReferencePageButtons name="Import reference pages" page={visibleImportPage} total={importPages} onChange={setImportPage} />
        </fieldset>}
        {reviewed.duplicates > 0 && <details className="reference-transfer">
          <summary>{studyLabel("Review skipped exact matches")}</summary>
          <p>Matching identifiers are kept as one reference. Atlas keeps the existing project copy or the first occurrence in this file.</p>
          {reviewed.exactMatches.slice(visibleExactPage * pageSize, (visibleExactPage + 1) * pageSize).map(({ paper, match, by }, index) => <div key={index} className="reference-review reference-exact">
            <div><strong>{paper.title}</strong><ReferenceDetails paper={paper} /></div>
            <div className="reference-match"><strong>Same {by} {match.origin === 'project' ? 'in this project' : 'earlier in this file'}</strong><span className="reference-detail">{match.paper.title}</span><ReferenceDetails paper={match.paper} /></div>
          </div>)}
          <ReferencePageButtons name="Exact match pages" page={visibleExactPage} total={exactPages} onChange={setExactPage} />
        </details>}
        {accepted.length > available && <p className="error" role="alert">This project has room for {available} more references. Select fewer references or use another project.</p>}
        <div className="button-row">
          <button type="button" className="button" disabled={!accepted.length || accepted.length > available} onClick={importAccepted}>{library ? 'Add references to Library' : 'Add references to project'}</button>
          <button type="button" className="button secondary" onClick={clearPreview}>{studyLabel("Cancel reference import")}</button>
        </div>
      </section>}
    </div>}
    {notice && <p role="status">{notice}</p>}
  </section>;
}
