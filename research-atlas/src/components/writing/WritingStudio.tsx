import { useRef, useState } from 'react';
import { ArrowRight, Bold, Download, FileText, Heading3, Italic, Link2, List, ListOrdered, Quote, Redo2, Undo2 } from 'lucide-react';
import type { Paper, Project } from '@/lib/model';
import { download } from '@/lib/storage';
import { exportReferences } from '@/lib/reference-exchange';
import { styledManuscriptMarkdown, type CslBibliographyStyle } from '@/lib/csl-bibliography';
import { manuscriptDocx } from '@/lib/writing-docx';
import { changeWritingBody, citationSourceUrl, currentWritingStudio, draftBibliography, linkWritingEvidence, manuscriptMarkdown, manuscriptReferencePapers, refreshWritingCitation, writingBody, writingEvidenceState, writingReviewPrompts, writingSections, type WritingSelection, type WritingSectionId, type WritingTarget } from '@/lib/writing-studio';
import { External } from '@/components/shared/External';
import { FormattedBibliography } from './FormattedBibliography';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { DiscoverPapers } from '@/components/discovery/DiscoverPapers';
import { PaperPreview } from '@/components/discovery/PaperPreview';
import { ResearchNotebook } from '@/components/evidence/ResearchNotebook';
import { PublicationIdentity } from '@/components/shared/publication/PublicationIdentity';
import { QuartileBadge } from '@/components/shared/publication/QuartileBadge';
import { ManuscriptSetupDialog } from './ManuscriptSetup';
import { ManuscriptPreview } from './ManuscriptPreview';
import { ManuscriptGuide } from './ManuscriptGuide';
import { ManuscriptOutline } from './ManuscriptOutline';
import { useMobileViewport } from '@/components/workspace/mobileViewport';
import './writing-studio.css';

type Props = { project: Project; update: (patch: Partial<Project>) => void; interfaceMode?: 'guided' | 'expert'; initialSelection?: WritingSelection; onNote?: (paperId?: string) => void; saveState?: string; onEditingChange?: (editing: boolean) => void };
const evidenceLabels = { metadata: 'Metadata only', abstract: 'Abstract', full_text: 'Full text', user_observation: 'Author observation' } as const;
const deskTools = { sources: 'Sources', evidence: 'Evidence', notes: 'Notes', guide: 'Guide', search: 'Find papers', review: 'Review' } as const;
type DeskTool = keyof typeof deskTools;

export function WritingStudio({ project, update, interfaceMode = 'guided', initialSelection, onNote, saveState, onEditingChange }: Props) {
  const mobile = useMobileViewport();
  const [desk, setDesk] = useState<DeskTool>('sources');
  const [visited, setVisited] = useState<DeskTool[]>(['sources']);
  const [showDesk, setShowDesk] = useState(true);
  const [showOutline, setShowOutline] = useState(!mobile);
  const [showSetup, setShowSetup] = useState(false);
  const [preview, setPreview] = useState<string>();
  const [paperPreview, setPaperPreview] = useState<Paper>();
  const [insertNote, setInsertNote] = useState<string>();
  const [sourceFilter, setSourceFilter] = useState('all');
  const [evidenceQuery, setEvidenceQuery] = useState('');
  const [manuscriptQuery, setManuscriptQuery] = useState('');
  const history = useRef(new Map<WritingSectionId, { past: string[]; future: string[] }>());
  const [docxError, setDocxError] = useState('');
  const [sectionId, setSectionId] = useState<WritingSectionId>('introduction');
  const [paperId, setPaperId] = useState(initialSelection?.paperId ?? '');
  const [claimId, setClaimId] = useState(initialSelection?.claimId ?? '');
  const [sourceQuery, setSourceQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [showLegacy, setShowLegacy] = useState(Boolean(project.manuscript.trim()));
  const [showAllLinks, setShowAllLinks] = useState(false);
  const [target, setTarget] = useState<WritingTarget>('introduction');
  const editor = useRef<HTMLTextAreaElement>(null), legacyEditor = useRef<HTMLTextAreaElement>(null);
  const cursor = useRef<{ target: WritingTarget; start: number; end: number } | null>(null);
  const studio = currentWritingStudio(project), sections = writingSections(project);
  const docxStyle = studio.citationStyle ?? 'draft';
  const section = sections.find(item => item.id === sectionId)!;
  const paperMatches = project.papers.filter(paper => paper.id === paperId);
  const selectedPaper = paperId.trim() && paperMatches.length === 1 ? paperMatches[0] : undefined;
  const claimMatches = selectedPaper?.evidenceClaims?.filter(claim => claim.id === claimId) ?? [];
  const selectedClaim = claimMatches.length === 1 ? claimMatches[0] : undefined;
  const query = sourceQuery.trim().toLocaleLowerCase();
  const cited = new Set(studio.citations.map(citation => citation.paperId));
  const sourceMatches = project.papers.filter(paper =>
    (!query || [paper.title, paper.authors, paper.doi, paper.journal].some(value => value?.toLocaleLowerCase().includes(query))) &&
    (sourceFilter === 'all' || sourceFilter === 'recent' || (sourceFilter === 'included' && paper.decision === 'include') ||
      (sourceFilter === 'evidence' && Boolean(paper.evidenceClaims?.length)) ||
      (sourceFilter === 'cited' && cited.has(paper.id)) || (sourceFilter === 'uncited' && !cited.has(paper.id))));
  if (sourceFilter === 'recent') sourceMatches.reverse();
  const sourceOptions = sourceMatches.slice(0, 100);
  if (selectedPaper && !sourceOptions.includes(selectedPaper)) sourceOptions.unshift(selectedPaper);
  const prompts = writingReviewPrompts(project);
  const currentLinks = studio.evidenceLinks.filter(link => link.sectionId === sectionId);
  const links = showAllLinks ? currentLinks : currentLinks.slice(-20);
  const filled = sections.filter(item => writingBody(project, item.id).trim()).length;
  const body = writingBody(project, sectionId);
  const undo = history.current.get(sectionId);
  const words = body.trim().match(/\S+/g)?.length ?? 0;
  const manuscriptTitle = studio.setup?.title || project.title;

  function save(patch: Partial<Project>) { update(patch); setNotice(''); }
  function openDesk(tool: DeskTool, focus = false) {
    setDesk(tool); setShowDesk(true);
    setVisited(current => current.includes(tool) ? current : [...current, tool]);
    if (focus) requestAnimationFrame(() => document.getElementById('manuscript-desk')?.focus());
  }
  function editBody(text: string) {
    if (text === body) return;
    const patch = changeWritingBody(project, sectionId, text);
    history.current.set(sectionId, { past: [...(undo?.past ?? []), body].slice(-30), future: [] });
    save(patch);
  }
  function restoreEdit(direction: 'undo' | 'redo') {
    if (!undo) return;
    const text = direction === 'undo' ? undo.past.pop() : undo.future.pop();
    if (text === undefined) return;
    (direction === 'undo' ? undo.future : undo.past).push(body);
    save(changeWritingBody(project, sectionId, text));
    cursor.current = null;
    requestAnimationFrame(() => editor.current?.focus());
  }
  function insertText(prefix: string, suffix = '', block = false, wrap = false) {
    const selected = cursor.current?.target === sectionId ? cursor.current : null;
    let start = selected?.start ?? body.length;
    const end = selected?.end ?? start;
    if (block) start = body.lastIndexOf('\n', start - 1) + 1;
    const next = body.slice(0, start) + prefix + (wrap || block ? body.slice(start, end) : '') + suffix + body.slice(end);
    try {
      editBody(next);
      const position = start + prefix.length + (wrap || block ? end - start : 0);
      cursor.current = { target: sectionId, start: position, end: position };
      requestAnimationFrame(() => { editor.current?.focus(); editor.current?.setSelectionRange(position, position); });
    } catch (error) { setNotice(error instanceof Error ? error.message : 'The text could not be inserted.'); }
  }
  function openSection(id: WritingTarget) {
    if (id === 'legacy') { setShowLegacy(true); setTarget('legacy'); requestAnimationFrame(() => legacyEditor.current?.focus()); }
    else { setSectionId(id); setTarget(id); setShowAllLinks(false); requestAnimationFrame(() => editor.current?.focus()); }
    cursor.current = null;
  }
  function insert(withEvidence: boolean, source = paperId, evidence = claimId) {
    try {
      const position = cursor.current?.target === target ? cursor.current : null;
      const result = linkWritingEvidence(project, target, source, withEvidence ? evidence : undefined, position?.start, position?.end);
      update(result.patch);
      if (target !== 'legacy') history.current.delete(target);
      setNotice(withEvidence ? 'Source summary and citation inserted. The evidence location and review snapshot are linked below.' : 'Numbered citation inserted and its bibliography record saved.');
      requestAnimationFrame(() => {
        const field = target === 'legacy' ? legacyEditor.current : editor.current;
        field?.focus(); field?.setSelectionRange(result.cursor, result.cursor);
      });
      cursor.current = { target, start: result.cursor, end: result.cursor };
    } catch (error) { setNotice(error instanceof Error ? error.message : 'The insertion could not be completed.'); }
  }
  function exportMarkdown() {
    return docxStyle === 'draft' ? manuscriptMarkdown(project) : styledManuscriptMarkdown(project, docxStyle);
  }
  function exportDocx() {
    setDocxError('');
    try {
      const bytes = manuscriptDocx(manuscriptTitle, exportMarkdown());
      const url = URL.createObjectURL(new Blob([bytes.slice().buffer], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'manuscript-draft.docx';
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setDocxError(error instanceof Error ? error.message : 'Could not export the Word draft.');
    }
  }
  const hasDraft = Boolean(project.manuscript.trim() || filled);
  function focusExports() {
    const heading = document.getElementById('writing-exports');
    heading?.focus();
    heading?.scrollIntoView({ block: 'center' });
  }
  function openPreview() {
    try { setPreview(exportMarkdown()); setDocxError(''); }
    catch (error) { setDocxError(error instanceof Error ? error.message : 'Could not preview the manuscript.'); }
  }
  const headings = sections.filter(item => manuscriptQuery.trim() && (item.title + ' ' + writingBody(project, item.id)).toLocaleLowerCase().includes(manuscriptQuery.trim().toLocaleLowerCase()));
  const matchesEarlier = Boolean(manuscriptQuery.trim() && project.manuscript.toLocaleLowerCase().includes(manuscriptQuery.trim().toLocaleLowerCase()));
  return <div className="writing-studio">
    <section className="writing-overview">
      <div><h1>Atlas Manuscript Studio</h1><p className="manuscript-title">{manuscriptTitle}</p></div>
      <div className="button-row">
        <button type="button" className="button secondary small" data-tour="writing-outline" aria-expanded={showOutline} onClick={() => setShowOutline(value => !value)}>Outline</button>
        <button type="button" className="button secondary small" aria-expanded={showDesk} onClick={() => setShowDesk(value => !value)}>Research Desk</button>
        <button type="button" className="button secondary small" data-tour="writing-preview" aria-haspopup="dialog" onClick={openPreview}>Preview manuscript</button>
        <button type="button" className="button small" onClick={focusExports}>Export</button>
      </div>
    </section>
    {interfaceMode === 'guided' && !studio.setup && !hasDraft && !studio.setupDismissed ? <div className="manuscript-setup-invite">
      <strong>How would you like to begin?</strong>
      <div className="button-row"><button className="button secondary small" aria-haspopup="dialog" onClick={() => setShowSetup(true)}>Build a personalized manuscript</button>
        <button className="text-button" onClick={() => { save({ writingStudio: { ...studio, setupDismissed: true } }); editor.current?.focus(); }}>Start writing freely</button></div>
    </div> : <button className="text-button manuscript-personalize" aria-haspopup="dialog" onClick={() => setShowSetup(true)}>Personalize manuscript</button>}
    {showSetup && <ManuscriptSetupDialog project={project} close={() => setShowSetup(false)} apply={(setup, outline) => {
      save({ writingStudio: { ...studio, setup, outline } }); setShowSetup(false);
    }} />}
    {preview !== undefined && <ManuscriptPreview document={preview} close={() => setPreview(undefined)} />}
    {paperPreview && <PaperPreview paper={paperPreview} onClose={() => setPaperPreview(undefined)} />}
    {insertNote !== undefined && <AtlasDialog title="Insert your notebook text?" sheet onClose={() => setInsertNote(undefined)}>
      <p className="writing-note-preview">{insertNote}</p>
      <p className="muted">Review this text and add any needed citation or source locator.</p>
      <button className="button" onClick={() => { insertText(insertNote); setInsertNote(undefined); }}>Insert note text</button>
    </AtlasDialog>}
    <div className="writing-workspace-grid" data-outline={showOutline} data-desk={showDesk}>
      {showOutline && <ManuscriptOutline project={project} active={sectionId} open={id => { openSection(id); if (mobile) setShowOutline(false); }}
        references={focusExports} apply={(outline, removed) => save({ writingStudio: {
          ...studio, outline, sections: studio.sections.filter(item => item.id !== removed),
        } })} />}
      <div>
        <section className="panel writing-editor"><h3>{section.title}</h3>
          {interfaceMode === 'guided' && studio.setup?.guidance !== 'independent' && <p className="muted">{section.hint}</p>}
          <div className="manuscript-format" role="group" aria-label="Manuscript formatting" data-tour="writing-format">
            {([
              ['Heading', Heading3, '### ', '', true], ['Bold', Bold, '**', '**', false], ['Italic', Italic, '*', '*', false],
              ['Bulleted list', List, '- ', '', true], ['Numbered list', ListOrdered, '1. ', '', true], ['Quotation', Quote, '> ', '', true],
            ] as const).map(([label, Icon, prefix, suffix, block]) => <button type="button" className="icon-button" key={label}
              aria-label={label} title={label} onClick={() => insertText(prefix, suffix, block, true)}><Icon size={18} aria-hidden="true" /></button>)}
            <button type="button" className="icon-button" aria-label="Undo edit" title="Undo edit" disabled={!undo?.past.length} onClick={() => restoreEdit('undo')}><Undo2 size={18} aria-hidden="true" /></button>
            <button type="button" className="icon-button" aria-label="Redo edit" title="Redo edit" disabled={!undo?.future.length} onClick={() => restoreEdit('redo')}><Redo2 size={18} aria-hidden="true" /></button>
            <button type="button" className="text-button" data-tour="writing-citation" aria-keyshortcuts="Control+Shift+K Meta+Shift+K" onClick={() => openDesk('sources', true)}>Cite</button>
            <button type="button" className="text-button" onClick={() => openDesk('guide', true)}>Writing guide</button>
          </div>
          <label className="field"><span>Section draft</span><textarea ref={editor} aria-label="Section draft" data-tour="writing-draft" rows={17} maxLength={20000} value={body}
            onFocus={() => setTarget(sectionId)} onSelect={event => { cursor.current = { target: sectionId, start: event.currentTarget.selectionStart, end: event.currentTarget.selectionEnd }; }}
            onChange={event => editBody(event.target.value)} onKeyDown={event => {
              if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === 'k') {
                event.preventDefault(); openDesk('sources', true);
              }
            }} /></label>
          <p className="muted manuscript-status">{words} {words === 1 ? 'word' : 'words'}{saveState && <> · <span>{'Draft status: ' + saveState}</span></>}</p>
          {notice && <p role="status">{notice}</p>}
        </section>
        <details className="panel"><summary>Search within this manuscript</summary>
          <label className="field"><span>Find text in manuscript</span><input type="search" value={manuscriptQuery} onChange={event => setManuscriptQuery(event.target.value)} /></label>
          {headings.map(item => <button className="text-button" key={item.id} onClick={() => openSection(item.id)}>{item.title}</button>)}
          {matchesEarlier && <button className="text-button" onClick={() => openSection('legacy')}>Earlier freeform manuscript</button>}
          {manuscriptQuery.trim() && !headings.length && !matchesEarlier && <p>No matching section.</p>}
        </details>
        <section className="panel" aria-label="Evidence linked to this section"><h3><Link2 size={17} aria-hidden="true" /> Evidence linked to this section</h3>
          {!currentLinks.length && <p>No located evidence is linked yet. A bibliography-only citation does not record the passage behind an assertion. Select an evidence note to add that link.</p>}
          {links.map(link => { const state = writingEvidenceState(project, link); return <article className="writing-evidence" key={link.id}><h4>Reference {state.citation ? `[${state.citation.number}]` : '(missing)'} · {state.citation?.sourceSnapshot.title ?? 'Citation unavailable'}</h4><p><strong>Recorded source summary:</strong> {link.claimText}</p><p><strong>Location:</strong> {evidenceLabels[link.evidenceLevel]} · {link.locator}</p><p><strong>Your interpretation:</strong> {link.interpretation || 'Not recorded.'}</p><p><strong>Uncertainty:</strong> {link.uncertainty || 'Not recorded.'}</p>{state.issues.length ? <ul className="writing-warnings">{state.issues.map(issue => <li key={issue}>{issue}</li>)}</ul> : <p className="muted">The current note is marked reviewed and no changed recorded field was detected. Verify the underlying source yourself.</p>}<div className="button-row">{state.citation && citationSourceUrl(state.citation) && <External href={citationSourceUrl(state.citation)!}>Return to source</External>}<a className="text-button" href={`#extract?paper=${encodeURIComponent(state.paper?.id ?? state.citation?.paperId ?? '')}`}>Review source evidence <ArrowRight size={15} /></a><button className="text-button danger" type="button" onClick={() => { update({ writingStudio: { ...studio, evidenceLinks: studio.evidenceLinks.filter(item => item.id !== link.id) } }); setNotice('Evidence link removed. Draft text, citation and original source note remain available.'); }}>Remove this draft link</button></div></article>; })}
          {currentLinks.length > 20 && <button type="button" className="text-button" onClick={() => setShowAllLinks(!showAllLinks)}>{showAllLinks ? 'Show latest 20 links' : `Show all ${currentLinks.length} links`}</button>}
        </section>
        <section className="panel"><h3>Earlier freeform manuscript</h3><p>Your existing manuscript remains separate. Copy it into a structured section when you choose; no automatic migration changes its wording.</p><button type="button" className="text-button" aria-expanded={showLegacy} onClick={() => setShowLegacy(!showLegacy)}>{showLegacy ? 'Hide earlier draft' : 'Open earlier draft'}</button>
          {showLegacy && <><label className="field"><span>Manuscript draft</span><textarea aria-label="Manuscript draft" ref={legacyEditor} rows={10} maxLength={20000} value={project.manuscript} onFocus={() => setTarget('legacy')} onSelect={event => { cursor.current = { target: 'legacy', start: event.currentTarget.selectionStart, end: event.currentTarget.selectionEnd }; }} onChange={event => save({ manuscript: event.target.value })} /></label><button type="button" className="button secondary" disabled={!project.manuscript.trim() || writingBody(project, sectionId).includes(project.manuscript)} onClick={() => { try { save(changeWritingBody(project, sectionId, [writingBody(project, sectionId), project.manuscript].filter(Boolean).join('\n\n'))); setNotice('Earlier draft copied to this section. The original is still preserved.'); } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not copy the earlier draft.'); } }}>Copy earlier draft to {section.title}</button></>}
        </section>
      </div>

      <aside className="writing-source-pane" hidden={!showDesk} aria-label="Research Desk">
        <h3 id="manuscript-desk" tabIndex={-1} data-tour="writing-desk">Research Desk</h3>
        <div className="manuscript-desk-tabs" role="group" aria-label="Research Desk tools">{(Object.keys(deskTools) as DeskTool[]).map(tool =>
          <button key={tool} type="button" className="button secondary small" aria-pressed={desk === tool} onClick={() => openDesk(tool)}>{deskTools[tool]}</button>)}</div>
        <section className="panel" hidden={desk !== 'sources'}><h3 id="writing-source" tabIndex={-1}>Connect a source</h3><p>Inserting into <strong>{target === 'legacy' ? 'Earlier freeform manuscript' : sections.find(item => item.id === target)?.title}</strong>.</p>
          {!project.papers.length ? <p>Save a reference from <button type="button" className="text-button" onClick={() => openDesk('search')}>paper search</button> to cite it here.</p> : <>
            <label className="field"><span>Find a source to cite</span><input type="search" value={sourceQuery} onChange={event => setSourceQuery(event.target.value)} placeholder="Title, author, DOI or journal" /></label>
            <label className="field"><span>Source filter</span><select value={sourceFilter} onChange={event => setSourceFilter(event.target.value)}>
              <option value="all">All sources</option><option value="included">Included sources</option><option value="recent">Recently added</option>
              <option value="evidence">With evidence</option><option value="cited">Already cited</option><option value="uncited">Not yet cited</option>
            </select></label>
            <label className="field"><span>Reference from this project</span><select aria-label="Reference from this project" value={selectedPaper ? paperId : ''} onChange={event => { setPaperId(event.target.value); setClaimId(''); }}><option value="">Choose a saved source</option>{sourceOptions.map((paper, index) => { const ambiguous = !paper.id.trim() || project.papers.filter(item => item.id === paper.id).length !== 1; return <option key={`${paper.id}-${index}`} value={paper.id} disabled={ambiguous}>{paper.title} ({paper.year ?? 'date unknown'}){ambiguous ? ' · review record identifier' : ''}</option>; })}</select></label>
            {paperId && !selectedPaper && <p role="status">The requested source is unavailable or its record identifier is ambiguous. Review the source records before inserting a citation.</p>}
            {sourceMatches.length > 100 && <p className="muted">Showing the first 100 matching references. Narrow the search to find another source.</p>}
            {selectedPaper && <>
              <p><strong>{selectedPaper.title}</strong><br />{selectedPaper.authors || 'Author metadata unavailable'} · {selectedPaper.year ?? 'Date unavailable'}</p>
              <PublicationIdentity title={selectedPaper.journal || 'Venue unavailable'} publisher={selectedPaper.publisher} type={selectedPaper.venueType} />
              {selectedPaper.journalQuartile && <QuartileBadge value={selectedPaper.journalQuartile} />}
              <p className="muted">{selectedPaper.decision} · {selectedPaper.oa ? 'Open copy available' : 'Check access'} · {selectedPaper.evidenceClaims?.length ?? 0} evidence records</p>
              <button type="button" className="text-button" aria-haspopup="dialog" onClick={() => setPaperPreview(selectedPaper)}>Preview selected source</button>
              <label className="field"><span>Evidence from this source</span><select aria-label="Evidence from this source" value={selectedClaim ? claimId : ''} onChange={event => setClaimId(event.target.value)}><option value="">Reference only — no evidence note</option>{selectedPaper.evidenceClaims?.map((claim, index) => <option key={`${claim.id}-${index}`} value={claim.id} disabled={selectedPaper.evidenceClaims!.filter(item => item.id === claim.id).length !== 1}>{claim.claimText.slice(0, 160)} · {claim.locator}</option>)}</select></label>
              {claimId && !selectedClaim && <p role="status">The requested evidence note is unavailable. Select another note or return to the source.</p>}
              {selectedClaim && <div className="writing-source-note"><p><strong>Recorded source summary:</strong> {selectedClaim.claimText}</p><p>{evidenceLabels[selectedClaim.evidenceLevel]} · {selectedClaim.locator} · {selectedClaim.reviewStatus === 'reviewed' ? 'Marked reviewed by author' : 'Needs author review'}</p><p><strong>Interpretation:</strong> {selectedClaim.interpretation || 'Not recorded.'}</p><p><strong>Uncertainty:</strong> {selectedClaim.uncertainty || 'Not recorded.'}</p></div>}
              {selectedPaper.decision === 'exclude' && <p className="error">This source is currently excluded. Reconcile its screening decision before relying on it.</p>}
              {selectedPaper.isRetracted && <p className="error">The scholarly provider marks this source as retracted. Investigate before using it.</p>}
              {selectedPaper.url && <External href={selectedPaper.url}>Open selected reference</External>}
              <a className="text-button" href={`#extract?paper=${encodeURIComponent(selectedPaper.id)}`}>Read and extract evidence <ArrowRight size={15} /></a>
            </>}
            {onNote && <button type="button" className="button secondary small" onClick={() => onNote(selectedPaper?.id)}>Add my note</button>}
            <div className="button-row"><button type="button" className="button secondary" disabled={!selectedPaper} onClick={() => insert(false)}>Insert citation</button><button type="button" className="button" disabled={!selectedClaim} onClick={() => insert(true)}>Insert located evidence</button></div>
            <p className="muted">A numbered draft citation adds a bibliography record. A located evidence insertion also retains the note, location and review state. Source summaries are author-entered notes, not automatically verified quotations.</p>
          </>}
        </section>
        {desk === 'evidence' && <section className="panel"><h3>Project evidence</h3>
          <label className="field"><span>Find an evidence record</span><input type="search" value={evidenceQuery} onChange={event => setEvidenceQuery(event.target.value)} /></label>
          {project.papers.flatMap(paper => (paper.evidenceClaims ?? []).map(claim => ({paper, claim})))
            .filter(({paper, claim}) => `${paper.title} ${claim.claimText} ${claim.locator}`.toLocaleLowerCase().includes(evidenceQuery.trim().toLocaleLowerCase()))
            .slice(0, 20).map(({paper, claim}, index) => <article className="writing-evidence" key={`${paper.id}-${claim.id}-${index}`}>
              <h4>{paper.title}</h4><p>{claim.claimText}</p>
              <p className="muted">{evidenceLabels[claim.evidenceLevel]} · {claim.locator || 'No locator recorded'} · {claim.reviewStatus === 'reviewed' ? 'Author-reviewed' : 'Review pending'}</p>
              {claim.interpretation && <p><strong>Interpretation</strong> {claim.interpretation}</p>}
              {claim.uncertainty && <p><strong>Limitations</strong> {claim.uncertainty}</p>}
              <button type="button" className="button secondary small" onClick={() => insert(true, paper.id, claim.id)}>Insert evidence with citation</button>
            </article>)}
          {!project.papers.some(paper => paper.evidenceClaims?.length) && <p>Record a finding in Evidence Desk first.</p>}
          <p className="muted">Shows up to 20 matching records. Search by title, finding or locator.</p>
        </section>}
        {visited.includes('notes') && <div hidden={desk !== 'notes'}><ResearchNotebook project={project}
          onSaveNotes={notebookNotes => save({ notebookNotes })} onEditingChange={onEditingChange} onInsertNote={setInsertNote}
          onOpenEvidence={id => { setPaperId(id); setClaimId(''); openDesk('sources'); }} /></div>}
        {desk === 'guide' && <ManuscriptGuide key={sectionId} id={sectionId} title={section.title} hint={section.hint}
          project={project} setup={studio.setup} insert={insertText} research={openDesk} />}
        {visited.includes('search') && <div hidden={desk !== 'search'}>
          <DiscoverPapers embedded project={project} update={update} notify={setNotice}
            onScreen={id => { setPaperId(id); setClaimId(''); openDesk('sources', true); }} />
        </div>}
        {desk === 'review' && <section className="panel"><h3>Draft review prompts ({prompts.length})</h3><p>Review gaps and inconsistencies in the recorded draft.</p>
          {sections.some(item => !writingBody(project, item.id).trim()) && <details><summary>Empty sections</summary>{sections.filter(item => !writingBody(project, item.id).trim()).map(item =>
            <button type="button" key={item.id} className="text-button" onClick={() => openSection(item.id)}>{item.title}</button>)}</details>}
          {prompts.length ? <ul className="writing-review-list">{prompts.slice(0, 30).map(prompt => <li key={prompt.id}><p>{prompt.detail}</p><button type="button" className="text-button" onClick={() => openSection(prompt.sectionId)}>Review {prompt.sectionId === 'legacy' ? 'earlier draft' : sections.find(item => item.id === prompt.sectionId)?.title}</button></li>)}</ul> : <p>No inconsistency was found in the recorded source links.</p>}
          {prompts.length > 30 && <p>Showing the first 30 prompts.</p>}
        </section>}
      </aside>
    </div>

    <section className="panel writing-export"><h3 id="writing-exports" tabIndex={-1}><FileText size={18} aria-hidden="true" /> Draft bibliography and exports</h3><p>References use a numbered draft format based on the metadata saved at insertion. Export RIS or BibTeX to a reference manager for your publisher’s required style. Missing metadata is shown explicitly.</p>
      {studio.citations.length ? <ol className="writing-bibliography">{studio.citations.slice().sort((a, b) => a.number - b.number).map(citation => <li key={citation.id} value={citation.number}><p>{citation.sourceSnapshot.authors || 'Author not supplied'} ({citation.sourceSnapshot.year ?? 'n.d.'}). <strong>{citation.sourceSnapshot.title}</strong>. {citation.sourceSnapshot.journal || 'Venue not supplied'}.</p><p className="muted">Bibliography snapshot {new Date(citation.metadataRefreshedAt ?? citation.createdAt).toLocaleString()}.</p><div className="button-row">{citationSourceUrl(citation) && <External href={citationSourceUrl(citation)!}>Reference [{citation.number}] source</External>}<button type="button" className="text-button" onClick={() => { try { update(refreshWritingCitation(project, citation.id)); setNotice(`Bibliography snapshot [${citation.number}] refreshed from the saved reference. Evidence-note snapshots were preserved.`); } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not refresh the bibliography snapshot.'); } }}>Refresh reference [{citation.number}] metadata</button></div></li>)}</ol> : <p>No bibliography record has been inserted yet.</p>}
      <details><summary>Plain-text bibliography preview</summary><pre className="writing-preview">{draftBibliography(project) || 'Insert a saved source to build the bibliography.'}</pre></details>
      {studio.citations.length > 0 && <FormattedBibliography project={project} citations={studio.citations} />}
      <label className="field"><span>Word citation style</span><select value={docxStyle} onChange={event => save({ writingStudio: { ...studio, citationStyle: event.target.value as CslBibliographyStyle | 'draft' } })}>
        <option value="draft">Numbered draft</option><option value="apa">APA 7</option><option value="ieee">IEEE</option><option value="vancouver">Vancouver</option>
      </select></label>
      {docxError && <p role="alert">{docxError}</p>}
      <div className="button-row"><button type="button" className="button" disabled={!hasDraft} onClick={() => {
        try { download('manuscript-draft.md', exportMarkdown(), 'text/markdown'); setDocxError(''); }
        catch (error) { setDocxError(error instanceof Error ? error.message : 'Could not export the Markdown draft.'); }
      }}><Download size={16} />Export manuscript draft</button><button type="button" className="button secondary" disabled={!hasDraft} onClick={exportDocx}>Export DOCX draft</button><button type="button" className="button secondary" disabled={!studio.citations.length} onClick={() => download('manuscript-references.ris', exportReferences(manuscriptReferencePapers(project), 'ris'), 'application/x-research-info-systems')}>Export cited RIS</button><button type="button" className="button secondary" disabled={!studio.citations.length} onClick={() => download('manuscript-references.bib', exportReferences(manuscriptReferencePapers(project), 'bibtex'), 'application/x-bibtex')}>Export cited BibTeX</button><button type="button" className="button secondary" disabled={!studio.evidenceLinks.length} onClick={() => download('manuscript-evidence-links.json', JSON.stringify({ format: 'research-atlas-writing-traceability', exportedAt: new Date().toISOString(), projectId: project.id, citations: studio.citations, evidenceLinks: studio.evidenceLinks }, null, 2), 'application/json')}>Export evidence links</button></div>
      <p className="muted">Markdown and DOCX include filled sections, any earlier freeform draft, bibliography and the evidence traceability appendix. The appendix can contain private interpretation notes. Review it before sharing. DOCX preserves text, headings and numbered references; review tables, equations, page limits and formatting in your document editor.</p>
    </section>
  </div>;
}
