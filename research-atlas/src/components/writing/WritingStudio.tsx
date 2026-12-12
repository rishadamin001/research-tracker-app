import { useRef, useState, useMemo, type ReactNode } from 'react';
import { ArrowRight, BookOpen, ClipboardCheck, Download, FileText, LayoutPanelLeft, Link2, NotebookPen, PanelRight, Search, Sparkles } from 'lucide-react';
import type { Paper, Project } from '@/lib/model';
import { download } from '@/lib/storage';
import { exportReferences } from '@/lib/reference-exchange';
import { styledManuscriptMarkdown, type CslBibliographyStyle } from '@/lib/csl-bibliography';
import { manuscriptDocx } from '@/lib/writing-docx';
import { changeWritingBody, citationSourceUrl, currentWritingStudio, draftBibliography, linkWritingEvidence, manuscriptMarkdown, manuscriptReferencePapers, prepareWritingCitationGroup, refreshWritingCitation, writingBody, writingEvidenceState, writingReviewPrompts, writingSections, type WritingSelection, type WritingSectionId, type WritingTarget } from '@/lib/writing-studio';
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
import { CitationGroupDialog, type CitationChoice } from './CitationGroupDialog';
import { draftCitationNumbers, readDraftCitation } from '@/lib/citation-markers';
import { ManuscriptEditor, type ManuscriptEditorHandle } from './ManuscriptEditor';
import { manuscriptWordCount } from './manuscript-editor-content';
import { LibraryPdf } from '@/components/references/LibraryPdf';
import { libraryIdentity } from '@/lib/atlas-library';
import { useMobileViewport } from '@/components/workspace/mobileViewport';

type Props = { defaultCitation?: NonNullable<Project['writingStudio']>['citationStyle']; project: Project; update: (patch: Partial<Project>) => void; interfaceMode?: 'guided' | 'expert'; initialSelection?: WritingSelection; onNote?: (paperId?: string) => void; saveState?: string; onEditingChange?: (editing: boolean) => void; headerTools?: ReactNode };
const evidenceLabels = { metadata: 'Metadata only', abstract: 'Abstract', full_text: 'Full text', user_observation: 'Author observation' } as const;
const deskTools = { sources: ['Sources', BookOpen], evidence: ['Evidence', Link2], notes: ['Notes', NotebookPen],
  guide: ['Guide', Sparkles], search: ['Find papers', Search], review: ['Review', ClipboardCheck] } as const;
type DeskTool = keyof typeof deskTools;

export function WritingStudio({ defaultCitation, project, update, interfaceMode = 'guided', initialSelection, onNote, saveState, onEditingChange, headerTools }: Props) {
  const mobile = useMobileViewport();
  const [desk, setDesk] = useState<DeskTool>('sources');
  const [visited, setVisited] = useState<DeskTool[]>(['sources']);
  const [showDesk, setShowDesk] = useState(!mobile);
  const [showOutline, setShowOutline] = useState(!mobile);
  const [sectionFocus, setSectionFocus] = useState(false);
  const [showSetup, setShowSetup] = useState(false);
  const [preview, setPreview] = useState<string>();
  const [paperPreview, setPaperPreview] = useState<Paper>();
  const [insertNote, setInsertNote] = useState<string>();
  const [sourceFilter, setSourceFilter] = useState('all');
  const [evidenceQuery, setEvidenceQuery] = useState('');
  const [manuscriptQuery, setManuscriptQuery] = useState('');
  const [proposedKeywords, setProposedKeywords] = useState<{ text: string; examples?: boolean }>();
  const [includeEvidenceAppendix, setIncludeEvidenceAppendix] = useState(false);
  const [docxError, setDocxError] = useState('');
  const [sectionId, setSectionId] = useState<WritingSectionId>('introduction');
  const [paperId, setPaperId] = useState(initialSelection?.paperId ?? '');
  const [claimId, setClaimId] = useState(initialSelection?.claimId ?? '');
  const [sourceQuery, setSourceQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [showLegacy, setShowLegacy] = useState(Boolean(project.manuscript.trim()));
  const [showAllLinks, setShowAllLinks] = useState(false);
  const [target, setTarget] = useState<WritingTarget>('introduction');
  const editor = useRef<ManuscriptEditorHandle>(null), legacyEditor = useRef<ManuscriptEditorHandle>(null);
  const studio = currentWritingStudio(project), sections = writingSections(project);
  const docxStyle = studio.citationStyle ?? defaultCitation ?? 'draft';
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
  const hasDraft = Boolean(project.manuscript.trim() || filled);
  const body = writingBody(project, sectionId);
  const manuscriptTitle = studio.setup?.title || project.title;
  const citationNumbers = useMemo(() => new Set(studio.citations.map(citation => citation.number)), [studio.citations]);
  const totalWords = useMemo(() => [project.manuscript, ...studio.sections.map(item => item.body)]
    .reduce((count, text) => count + manuscriptWordCount(text, citationNumbers), 0),
    [project.manuscript, studio.sections, citationNumbers]);
  const words = useMemo(() => manuscriptWordCount(body, citationNumbers), [body, citationNumbers]);
  type CitationAnchor = { marker: string; position?: number; target: WritingTarget };
  const [citationDetail, setCitationDetail] = useState<CitationAnchor>();
  const [editCitation, setEditCitation] = useState<CitationAnchor>();
  const [showCitationGroup, setShowCitationGroup] = useState(false);
  const detailParts = citationDetail ? readDraftCitation(citationDetail.marker) : [];
  const editingItems = editCitation ? readDraftCitation(editCitation.marker).flatMap(({ number, label, locator }) => {
    const reference = studio.citations.find(citation => citation.number === number);
    return reference ? [{ paperId: reference.paperId, label, locator }] : [];
  }) : undefined;
  const completedSections = studio.revisedSections ?? [];
  const sourceCount = [...draftCitationNumbers(body)].filter(number => citationNumbers.has(number)).length;
  const analysisIncluded = Boolean(project.analysisRecord.trim() && body.includes(project.analysisRecord.trim()));
  const topic = project.topic.trim().slice(0, 250);
  const topicKeywords = topic ? [topic, topic + ' systematic review'] : [];
  const sectionKeywords = topic && ['methods', 'discussion', 'results'].includes(sectionId)
    ? [topic, topic + (sectionId === 'methods' ? ' methods' : sectionId === 'discussion' ? ' limitations' : ' findings')] : topicKeywords;
  const guided = interfaceMode === 'guided' && studio.setup?.guidance !== 'independent' && !studio.setupDismissed;
  const needsSetup = guided && !studio.setup && !hasDraft;

  function save(patch: Partial<Project>) { update(patch); setNotice(''); }
  function openDesk(tool: DeskTool, focus = false) {
    setDesk(tool); setShowDesk(true);
    setVisited(current => current.includes(tool) ? current : [...current, tool]);
    if (focus) requestAnimationFrame(() => document.getElementById('manuscript-desk')?.focus({ preventScroll: mobile }));
  }
  function suggest(text: string, examples = false) {
    setProposedKeywords({ text, examples });
    openDesk('search', true);
  }
  function focusDraft() {
    if (mobile) setShowDesk(false);
    requestAnimationFrame(() => (target === 'legacy' ? legacyEditor.current : editor.current)?.focus());
  }
  function insertText(text: string) {
    try {
      const insertion = (target === 'legacy' ? legacyEditor.current : editor.current)?.prepareInsertion(text);
      if (!insertion) return;
      save(changeWritingBody(project, target, insertion.body));
      insertion.apply();
      focusDraft();
    } catch (error) { setNotice(error instanceof Error ? error.message : 'The text could not be inserted.'); }
  }
  function openSection(id: WritingTarget) {
    if (id === 'legacy') { setShowLegacy(true); setTarget('legacy'); requestAnimationFrame(() => legacyEditor.current?.focus()); }
    else {
      setSectionId(id); setTarget(id); setShowAllLinks(false);
      requestAnimationFrame(() => {
        document.getElementById('draft-' + id)?.scrollIntoView({ block: 'start' });
        editor.current?.focus();
      });
    }
  }
  function insert(withEvidence: boolean, source = paperId, evidence = claimId) {
    try {
      const field = target === 'legacy' ? legacyEditor.current : editor.current;
      let insertion: ReturnType<ManuscriptEditorHandle['prepareInsertion']>;
      const result = linkWritingEvidence(project, target, source, withEvidence ? evidence : undefined, undefined, undefined, undefined, (text, citation) => {
        insertion = field?.prepareInsertion(text, new Set([citation.number]));
        if (!insertion) throw Error('Open a manuscript section before inserting a citation.');
        return insertion.body;
      });
      update(result.patch);
      insertion!.apply();
      setNotice(withEvidence ? 'Source summary and citation inserted. The evidence location and review snapshot are linked below.' : 'Numbered citation inserted and its bibliography record saved.');
      focusDraft();
    } catch (error) { setNotice(error instanceof Error ? error.message : 'The insertion could not be completed.'); }
  }
  function insertCitationGroup(items: CitationChoice[]) {
    const group = prepareWritingCitationGroup(project, items);
    const destination = editCitation?.target ?? target;
    const field = destination === 'legacy' ? legacyEditor.current : editor.current;
    const insertion = editCitation && editCitation.position !== undefined
      ? field?.prepareCitationEdit(editCitation.position, editCitation.marker, group.marker)
      : field?.prepareInsertion(group.marker, group.numbers);
    if (!insertion) throw Error('The citation position changed. Reopen the citation before editing it.');
    const patch = changeWritingBody({ ...project, writingStudio: group.writingStudio }, destination, insertion.body);
    update({ writingStudio: group.writingStudio, ...patch });
    insertion.apply();
    setShowCitationGroup(false);
    setNotice(editCitation ? 'Citation updated.' : 'Citation group inserted. Each source retains its own bibliography record.');
    setEditCitation(undefined);
    focusDraft();
  }
  function exportMarkdown() {
    return docxStyle === 'draft' ? manuscriptMarkdown(project, undefined, includeEvidenceAppendix) : styledManuscriptMarkdown(project, docxStyle, includeEvidenceAppendix);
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
  const documentSearch = <details className="manuscript-outline-search"><summary>Search within this manuscript</summary>
    <label className="field"><span>Find text in manuscript</span><input type="search" value={manuscriptQuery} onChange={event => setManuscriptQuery(event.target.value)} /></label>
    {headings.map(item => <button className="text-button" key={item.id} onClick={() => { if (mobile) setShowOutline(false); openSection(item.id); }}>{item.title}</button>)}
    {matchesEarlier && <button className="text-button" onClick={() => { if (mobile) setShowOutline(false); openSection('legacy'); }}>Earlier freeform manuscript</button>}
    {manuscriptQuery.trim() && !headings.length && !matchesEarlier && <p>No matching section.</p>}
  </details>;
  const outline = <ManuscriptOutline search={documentSearch} project={project} active={sectionId} open={id => { openSection(id); if (mobile) setShowOutline(false); }}
    references={() => { if (mobile) setShowOutline(false); requestAnimationFrame(focusExports); }}
    apply={(outline, removed) => save({ writingStudio: { ...studio, outline, sections: studio.sections.filter(item => item.id !== removed),
      ...(studio.revisedSections ? { revisedSections: studio.revisedSections.filter(id => id !== removed) } : {}),
    } })} />;
  const editorActions = { citations: citationNumbers, openSources: () => openDesk('sources', true),
    limitReached: () => setNotice('This section has reached its 20,000-character limit.'), onEditorNotice: setNotice,
    onCommand: (command: 'cite' | 'paper' | 'evidence' | 'note' | 'guide' | 'review') => {
      if (command === 'cite' && project.papers.length) setShowCitationGroup(true);
      else openDesk(({ cite: 'sources', paper: 'search', note: 'notes', evidence: 'evidence', guide: 'guide', review: 'review' } as const)[command], true);
    } };
  function renderDesk(content: ReactNode) {
    return mobile ? <AtlasDialog title="Research Desk" sheet open={showDesk} onClose={() => setShowDesk(false)}>
      <aside id="manuscript-desk" tabIndex={-1} className="writing-source-pane" aria-label="Research Desk">{content}</aside>
    </AtlasDialog> : <aside className="writing-source-pane" hidden={!showDesk} aria-label="Research Desk">{content}</aside>;
  }
  return <div className="writing-studio">
    <section className="writing-overview">
      <div><h1>Atlas Manuscript Studio</h1><p className="manuscript-title">{manuscriptTitle}</p></div>
      <div className="button-row">
        <button type="button" className="button secondary small" data-tour="writing-outline" aria-expanded={showOutline} aria-haspopup={mobile ? 'dialog' : undefined} onClick={() => setShowOutline(value => !value)}><LayoutPanelLeft size={16} aria-hidden="true" />Outline</button>
        <button type="button" className="button secondary small" data-tour="writing-desk" aria-label="Research Desk" aria-expanded={showDesk} aria-haspopup={mobile ? 'dialog' : undefined} onClick={() => setShowDesk(value => !value)}><PanelRight size={16} aria-hidden="true" />{mobile ? 'Desk' : 'Research Desk'}</button>
        <button type="button" className="button secondary small" data-tour="writing-preview" aria-label="Preview manuscript" aria-haspopup="dialog" onClick={openPreview}>{mobile ? 'Preview' : 'Preview manuscript'}</button>
        <button type="button" className="button secondary small" aria-pressed={sectionFocus} onClick={() => setSectionFocus(value => !value)}>Section focus</button>
        <button type="button" className="button small" onClick={focusExports}>Export</button>
      </div>
      <div className="manuscript-utilities">
        {interfaceMode === 'guided' && !needsSetup && <button className="text-button manuscript-personalize" aria-haspopup="dialog" onClick={() => setShowSetup(true)}>{studio.journeyDraft ? 'Resume Writing Journey' : 'Personalize manuscript'}</button>}
        {headerTools}
      </div>
    </section>
    {needsSetup && <div className="manuscript-setup-invite">
      <strong><Sparkles size={16} aria-hidden="true" />Start with a guided outline</strong>
      <div className="button-row"><button className="button secondary small" aria-haspopup="dialog" onClick={() => setShowSetup(true)}>{studio.journeyDraft ? 'Resume Writing Journey' : 'Build a personalized manuscript'}</button>
        <button className="text-button" onClick={() => { save({ writingStudio: { ...studio, setupDismissed: true } }); editor.current?.focus(); }}>Start writing freely</button></div>
    </div>}
    {showSetup && <ManuscriptSetupDialog project={project} close={() => setShowSetup(false)}
      saveDraft={journeyDraft => save({ writingStudio: { ...studio, journeyDraft } })}
      independent={journeyDraft => { save({ writingStudio: { ...studio, journeyDraft, setupDismissed: true } }); setShowSetup(false); focusDraft(); }}
      apply={(setup, outline) => {
        const next = { ...studio, setup, outline, setupDismissed: setup.guidance === 'independent' };
        delete next.journeyDraft;
        save({ writingStudio: next }); setShowSetup(false);
      }} />}
    {preview !== undefined && <ManuscriptPreview document={preview} close={() => setPreview(undefined)} />}
    {paperPreview && <PaperPreview paper={paperPreview} onClose={() => setPaperPreview(undefined)} />}
    {showCitationGroup && <CitationGroupDialog papers={project.papers} selected={selectedPaper?.id} initialItems={editingItems}
      close={() => { setShowCitationGroup(false); setEditCitation(undefined); }} insert={insertCitationGroup} />}
    {citationDetail && <AtlasDialog title={'Citation ' + citationDetail.marker} sheet onClose={() => setCitationDetail(undefined)}>
      {detailParts.map((part, index) => {
        const detail = studio.citations.find(citation => citation.number === part.number);
        if (!detail) return <p key={index}>Reference [{part.number}] is unavailable.</p>;
        const paper = project.papers.find(item => item.id === detail.paperId);
        const pdfKey = paper && libraryIdentity(paper);
        return <article className="writing-evidence" key={index}>
          <h3>{detail.sourceSnapshot.title}</h3>
          <p>{detail.sourceSnapshot.authors || 'Author unavailable'} · {detail.sourceSnapshot.year ?? 'Date unavailable'}</p>
          {part.locator && <p>{part.label === 'section' ? 'Section ' : 'Page '}{part.locator}</p>}
          {pdfKey && pdfKey !== 'id:' && <LibraryPdf referenceKey={pdfKey} locator={part.label === 'page' ? part.locator : undefined} />}
          {citationSourceUrl(detail) && <External href={citationSourceUrl(detail)!}>Open source</External>}
          {studio.evidenceLinks.filter(link => link.citationId === detail.id).map(link => <p key={link.id}>Evidence location: {link.locator}</p>)}
          <button type="button" className="button secondary small" onClick={() => {
            setCitationDetail(undefined); setPaperId(detail.paperId); setClaimId(''); openDesk('sources', true);
          }}>View in Research Desk</button>
        </article>;
      })}
      {citationDetail.position !== undefined && detailParts.every(part => {
        const reference = studio.citations.find(citation => citation.number === part.number);
        return reference && project.papers.filter(paper => paper.id === reference.paperId).length === 1;
      }) && <button type="button" className="button secondary" aria-haspopup="dialog" onClick={() => {
        setTarget(citationDetail.target); setEditCitation(citationDetail); setCitationDetail(undefined); setShowCitationGroup(true);
      }}>Edit citation</button>}
    </AtlasDialog>}
    {insertNote !== undefined && <AtlasDialog title="Insert your notebook text?" sheet onClose={() => setInsertNote(undefined)}>
      <p className="writing-note-preview">{insertNote}</p>
      <p className="muted">Review this text and add any needed citation or source locator.</p>
      <button className="button" onClick={() => { insertText(insertNote); setInsertNote(undefined); }}>Insert note text</button>
    </AtlasDialog>}
    <div className="writing-workspace-grid" data-outline={!mobile && showOutline} data-desk={!mobile && showDesk}>
      {showOutline && (mobile ? <AtlasDialog title="Manuscript outline" sheet onClose={() => setShowOutline(false)}>{outline}</AtlasDialog> : outline)}
      <div>
        <div className="writing-editor manuscript-document" data-focused={sectionFocus}>
          {sections.map(item => <section
            key={item.id} hidden={sectionFocus && item.id !== sectionId} id={'draft-' + item.id} className="document-section" aria-label={item.title}>
          <header className="manuscript-section-header"><h2>{item.title}</h2>
            {item.id === sectionId && <ul className="manuscript-milestones" aria-label="Recorded manuscript progress">
              {studio.outline && <li>Outline created</li>}
              <li>{filled} of {sections.length} sections started</li>
              {sourceCount > 0 && <li>{sourceCount} references in this section</li>}
              {analysisIncluded && <li>Recorded analysis in draft</li>}
              {currentLinks.some(link => link.reviewStatus === 'reviewed' && !writingEvidenceState(project, link).issues.length) && <li>Reviewed evidence linked</li>}
              {completedSections.includes(sectionId) && <li>Revision marked complete</li>}
            </ul>}
          </header>
          {guided && item.id === sectionId && <div className="manuscript-section-coach" data-tone="violet">
            <Sparkles size={16} aria-hidden="true" /><span>{section.hint}</span>
            <button type="button" className="text-button" onClick={() => openDesk('guide', true)}>See examples</button>
          </div>}
          <ManuscriptEditor ref={item.id === sectionId ? editor : null} active={item.id === sectionId}
            body={writingBody(project, item.id)} label={item.id === sectionId ? 'Section draft' : 'Write ' + item.title} {...editorActions}
            onCitation={(marker, position) => { setSectionId(item.id); setTarget(item.id); setCitationDetail({ marker, position, target: item.id }); }}
            onChange={text => save(changeWritingBody(project, item.id, text))} onFocus={() => { setSectionId(item.id); setTarget(item.id); setShowAllLinks(false); }}
            openGuide={() => openDesk('guide', true)} />
          </section>)}
          <p className="muted manuscript-status">{words} {words === 1 ? 'word' : 'words'} in {section.title} &middot; {totalWords} in manuscript{saveState && <> · <span>{'Draft status: ' + saveState}</span></>}</p>
          {notice && <p role="status">{notice}</p>}
        </div>

        <section className="panel" aria-label="Evidence linked to this section"><h3><Link2 size={17} aria-hidden="true" /> Evidence linked to this section</h3>
          {!currentLinks.length && <p>No located evidence is linked yet. A bibliography-only citation does not record the passage behind an assertion. Select an evidence note to add that link.</p>}
          {links.map(link => { const state = writingEvidenceState(project, link); return <article className="writing-evidence" key={link.id}><h4>Reference {state.citation ? `[${state.citation.number}]` : '(missing)'} · {state.citation?.sourceSnapshot.title ?? 'Citation unavailable'}</h4><p><strong>Recorded source summary:</strong> {link.claimText}</p><p><strong>Location:</strong> {evidenceLabels[link.evidenceLevel]} · {link.locator}</p><p><strong>Your interpretation:</strong> {link.interpretation || 'Not recorded.'}</p><p><strong>Uncertainty:</strong> {link.uncertainty || 'Not recorded.'}</p>{state.issues.length ? <ul className="writing-warnings">{state.issues.map(issue => <li key={issue}>{issue}</li>)}</ul> : <p className="muted">The current note is marked reviewed and no changed recorded field was detected. Verify the underlying source yourself.</p>}<div className="button-row">{state.citation && citationSourceUrl(state.citation) && <External href={citationSourceUrl(state.citation)!}>Return to source</External>}<a className="text-button" href={`#extract?paper=${encodeURIComponent(state.paper?.id ?? state.citation?.paperId ?? '')}`}>Review source evidence <ArrowRight size={15} /></a><button className="text-button danger" type="button" onClick={() => { update({ writingStudio: { ...studio, evidenceLinks: studio.evidenceLinks.filter(item => item.id !== link.id) } }); setNotice('Evidence link removed. Draft text, citation and original source note remain available.'); }}>Remove this draft link</button></div></article>; })}
          {currentLinks.length > 20 && <button type="button" className="text-button" onClick={() => setShowAllLinks(!showAllLinks)}>{showAllLinks ? 'Show latest 20 links' : `Show all ${currentLinks.length} links`}</button>}
        </section>
        {(showLegacy || project.manuscript.trim()) && <section className="panel"><h3>Earlier freeform manuscript</h3><p>Your existing manuscript remains separate. Copy it into a structured section when you choose; no automatic migration changes its wording.</p><button type="button" className="text-button" aria-expanded={showLegacy} onClick={() => { setShowLegacy(!showLegacy); if (showLegacy) setTarget(sectionId); }}>{showLegacy ? 'Hide earlier draft' : 'Open earlier draft'}</button>
          {showLegacy && <><ManuscriptEditor ref={legacyEditor} body={project.manuscript} label="Manuscript draft" {...editorActions}
            onCitation={(marker, position) => setCitationDetail({ marker, position, target: 'legacy' })}
            onChange={text => save({ manuscript: text })} onFocus={() => setTarget('legacy')} /><button type="button" className="button secondary" disabled={!project.manuscript.trim() || writingBody(project, sectionId).includes(project.manuscript)} onClick={() => { try { save(changeWritingBody(project, sectionId, [writingBody(project, sectionId), project.manuscript].filter(Boolean).join('\n\n'))); setNotice('Earlier draft copied to this section. The original is still preserved.'); } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not copy the earlier draft.'); } }}>Copy earlier draft to {section.title}</button></>}
        </section>}
      </div>

      {renderDesk(<>
        {!mobile && <h3 id="manuscript-desk" tabIndex={-1}>Research Desk</h3>}
        <div className="manuscript-desk-tabs" role="group" aria-label="Research Desk tools">{(Object.keys(deskTools) as DeskTool[]).map(tool => {
          const [label, Icon] = deskTools[tool];
          return <button key={tool} type="button" className="button secondary small" aria-pressed={desk === tool} onClick={() => openDesk(tool)}><Icon size={15} aria-hidden="true" />{label}</button>;
        })}</div>
        <section className="panel" hidden={desk !== 'sources'}><h3 id="writing-source" tabIndex={-1}>Connect a source</h3><p>Inserting into <strong>{target === 'legacy' ? 'Earlier freeform manuscript' : sections.find(item => item.id === target)?.title}</strong>.</p>
          {!project.papers.length ? <div className="manuscript-source-empty">
            <h4>Find a paper to cite</h4>
            <p>{topicKeywords.length ? 'Start with keywords from your project. You can edit them before searching.' : 'Search for a first source, then save it to this project.'}</p>
            {topicKeywords.map(keyword => <button key={keyword} type="button" className="button secondary small" onClick={() => suggest(keyword)}><Search size={15} aria-hidden="true" />{keyword}</button>)}
            {!topicKeywords.length && <button type="button" className="text-button" onClick={() => openDesk('search', true)}>Open paper search</button>}
          </div> : <>
            <label className="field"><span>Find a source to cite</span><input type="search" value={sourceQuery} onChange={event => setSourceQuery(event.target.value)} placeholder="Title, author, DOI or journal" /></label>
            <label className="field"><span>Source filter</span><select value={sourceFilter} onChange={event => setSourceFilter(event.target.value)}>
              <option value="all">All sources</option><option value="included">Included sources</option><option value="recent">Recently added</option>
              <option value="evidence">With evidence</option><option value="cited">Already cited</option><option value="uncited">Not yet cited</option>
            </select></label>
            <label className="field"><span>Reference from this project</span><select aria-label="Reference from this project" value={selectedPaper ? paperId : ''} onChange={event => { setPaperId(event.target.value); setClaimId(''); }}><option value="">Choose a saved source</option>{sourceOptions.map((paper, index) => { const ambiguous = !paper.id.trim() || project.papers.filter(item => item.id === paper.id).length !== 1; return <option key={`${paper.id}-${index}`} value={paper.id} disabled={ambiguous}>{paper.title} ({paper.year ?? 'date unknown'}){ambiguous ? ' · review record identifier' : ''}</option>; })}</select></label>
            {paperId && !selectedPaper && <p role="status">The requested source is unavailable or its record identifier is ambiguous. Review the source records before inserting a citation.</p>}
            {sourceMatches.length > 100 && <p className="muted">Showing the first 100 matching references. Narrow the search to find another source.</p>}
            {selectedPaper && <>
              {libraryIdentity(selectedPaper) !== 'id:' && <LibraryPdf key={libraryIdentity(selectedPaper)}
                referenceKey={libraryIdentity(selectedPaper)} locator={selectedClaim?.locator} manage inline />}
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
        {desk === 'sources' && project.papers.length > 0 && <button type="button" className="button secondary small"
          aria-haspopup="dialog" onClick={() => setShowCitationGroup(true)}>Build a citation group</button>}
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
          project={project} setup={studio.setup} insert={insertText} research={openDesk} keywords={sectionKeywords.length ? sectionKeywords : [project.title.slice(0, 250)]}
          recommend={setPaperPreview}
          applyKeywords={text => suggest(text, true)} close={() => { setShowDesk(false); focusDraft(); }}
          writeIndependently={guided ? () => {
            save({ writingStudio: { ...studio, setupDismissed: true } });
            setShowDesk(false); focusDraft();
          } : undefined}
          tutorial={() => {
            if (mobile) setShowDesk(false);
            requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('[data-section-walkthrough]')?.click());
          }} />}
        {visited.includes('search') && <div hidden={desk !== 'search'}>
          <DiscoverPapers embedded proposedKeywords={proposedKeywords} project={project} update={update} notify={setNotice}
            onScreen={id => { setPaperId(id); setClaimId(''); openDesk('sources', true); }} />
        </div>}
        {desk === 'review' && <section className="panel"><h3>Draft review prompts ({prompts.length})</h3><p>Review gaps and inconsistencies in the recorded draft.</p>
          <label className="preference-check"><input type="checkbox" checked={completedSections.includes(sectionId)} disabled={!body.trim()}
            onChange={event => save({ writingStudio: { ...studio, revisedSections: event.target.checked
              ? [...completedSections, sectionId] : completedSections.filter(id => id !== sectionId) } })} />Mark this section revised</label>
          {project.analysisRecord.trim() && <p className="muted">An analysis record is available in the project.</p>}
          {sections.some(item => !writingBody(project, item.id).trim()) && <details><summary>Empty sections</summary>{sections.filter(item => !writingBody(project, item.id).trim()).map(item =>
            <button type="button" key={item.id} className="text-button" onClick={() => openSection(item.id)}>{item.title}</button>)}</details>}
          {prompts.length ? <ul className="writing-review-list">{prompts.slice(0, 30).map(prompt => <li key={prompt.id}><p>{prompt.detail}</p><button type="button" className="text-button" onClick={() => openSection(prompt.sectionId)}>Review {prompt.sectionId === 'legacy' ? 'earlier draft' : sections.find(item => item.id === prompt.sectionId)?.title}</button></li>)}</ul> : <p>No inconsistency was found in the recorded source links.</p>}
          {prompts.length > 30 && <p>Showing the first 30 prompts.</p>}
        </section>}
      </>)}
    </div>

    <section className="panel writing-export"><h3 id="writing-exports" tabIndex={-1}><FileText size={18} aria-hidden="true" /> Draft bibliography and exports</h3><p>References use a numbered draft format based on the metadata saved at insertion. Export RIS or BibTeX to a reference manager for your publisher’s required style. Missing metadata is shown explicitly.</p>
      <label className="field"><span>Word citation style</span><select value={docxStyle} onChange={event => save({ writingStudio: { ...studio, citationStyle: event.target.value as CslBibliographyStyle | 'draft' } })}>
        <option value="draft">Numbered draft</option><option value="apa">APA 7</option><option value="ieee">IEEE</option><option value="vancouver">Vancouver</option>
      </select></label>
      {docxError && <p role="alert">{docxError}</p>}
      {studio.evidenceLinks.length > 0 && <label className="preference-check">
        <input type="checkbox" checked={includeEvidenceAppendix} onChange={event => setIncludeEvidenceAppendix(event.target.checked)} />
        Include private evidence appendix in this export and preview
      </label>}
      <div className="button-row"><button type="button" className="button" disabled={!hasDraft} onClick={() => {
        try { download('manuscript-draft.md', exportMarkdown(), 'text/markdown'); setDocxError(''); }
        catch (error) { setDocxError(error instanceof Error ? error.message : 'Could not export the Markdown draft.'); }
      }}><Download size={16} />Export manuscript draft</button><button type="button" className="button secondary" disabled={!hasDraft} onClick={exportDocx}>Export DOCX draft</button><button type="button" className="button secondary" disabled={!studio.citations.length} onClick={() => download('manuscript-references.ris', exportReferences(manuscriptReferencePapers(project), 'ris'), 'application/x-research-info-systems')}>Export cited RIS</button><button type="button" className="button secondary" disabled={!studio.citations.length} onClick={() => download('manuscript-references.bib', exportReferences(manuscriptReferencePapers(project), 'bibtex'), 'application/x-bibtex')}>Export cited BibTeX</button><button type="button" className="button secondary" disabled={!studio.evidenceLinks.length} onClick={() => download('manuscript-evidence-links.json', JSON.stringify({ format: 'research-atlas-writing-traceability', exportedAt: new Date().toISOString(), projectId: project.id, citations: studio.citations, evidenceLinks: studio.evidenceLinks }, null, 2), 'application/json')}>Export evidence links</button></div>
      {studio.citations.length > 0 && <details><summary>Review numbered references</summary>
        <ol className="writing-bibliography">{studio.citations.slice().sort((a, b) => a.number - b.number).map(citation => <li key={citation.id} value={citation.number}><p>{citation.sourceSnapshot.authors || 'Author not supplied'} ({citation.sourceSnapshot.year ?? 'n.d.'}). <strong>{citation.sourceSnapshot.title}</strong>. {citation.sourceSnapshot.journal || 'Venue not supplied'}.</p><p className="muted">Bibliography snapshot {new Date(citation.metadataRefreshedAt ?? citation.createdAt).toLocaleString()}.</p><div className="button-row">{citationSourceUrl(citation) && <External href={citationSourceUrl(citation)!}>Reference [{citation.number}] source</External>}<button type="button" className="text-button" onClick={() => { try { update(refreshWritingCitation(project, citation.id)); setNotice(`Bibliography snapshot [${citation.number}] refreshed from the saved reference. Evidence-note snapshots were preserved.`); } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not refresh the bibliography snapshot.'); } }}>Refresh reference [{citation.number}] metadata</button></div></li>)}</ol>
      </details>}
      <details><summary>Plain-text bibliography preview</summary><pre className="writing-preview">{draftBibliography(project) || 'Insert a saved source to build the bibliography.'}</pre></details>
      {studio.citations.length > 0 && <FormattedBibliography project={project} citations={studio.citations} />}
      <p className="muted">Draft exports include the manuscript and bibliography. Review document formatting before submission.</p>
    </section>
  </div>;
}
