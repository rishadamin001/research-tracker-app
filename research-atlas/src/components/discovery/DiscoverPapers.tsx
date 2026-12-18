'use client';
import { SaveSearchButton } from './SearchRadar';
import { SearchQueryBuilder } from './SearchQueryBuilder';
import { usePublicationSearch, type DiscoveryProps } from './usePublicationSearch';
import { paperResults } from './paperResults';
import { matchingPaperTerms } from '@/lib/paper-relevance';
import { EditableExample } from '@/components/shared/EditableExample';

import { ChevronDown, Plus, Search } from 'lucide-react';
import { beginnerSearchRecord } from '@/lib/beginner-exploration';
import { PaperHints } from './PaperHints';
import { useCallback, useState } from 'react';
import { scholarlySearchLinks, searchWebsiteUrl } from '@/lib/links';
import { addPaper, type Paper } from '@/lib/model';
import { searchProviders, searchYear, searchOpenAccess } from '@/lib/search-publications';
import { paperOrderLabels } from '@/lib/ranking';
import { openAlexSearch, type SearchProvider } from '@/lib/search-provenance';
import { isPubMedSearch, officialPublicationSearchUrl, pubMedSourceLabel, searchFilterChoices, searchOptionsFromRun, type SearchOptions } from '@/lib/search-options';
import { External } from '@/components/shared/External';
import { OrderSelect, PaperImpact, PaperOrderHelp, PublicationIdentity, usePaperOrder } from '@/components/shared/publication/RankingControls';
import { searchHistoryKey } from './local-search-history';
import { SearchRunDetails } from './SearchRunDetails';
import { PaperPreview } from './PaperPreview';
import { PaperPublished } from './PaperPublished';
import { RelatedDiscovery } from './RelatedDiscovery';
import { DiscoverySourceLinks } from './DiscoverySourceLinks';
import { HelpPopover } from '@/components/shared/HelpPopover';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { useMobileViewport } from '@/components/workspace/mobileViewport';
import { showResearchHint } from '@/components/onboarding/researchHints';
import { SearchTools, searchToolNames, type SearchTool } from './SearchTools';
import { SearchLog } from './SearchLog';
import './paper-search.css';

export function DiscoverPapers(props: DiscoveryProps) {
  const { examples = true, project, update, notify, openProjects, onCreateForPaper, onNote, onScreen, onSaveToLibrary, isSavedToLibrary, embedded = false, proposedKeywords } = props;
  const [tool, setTool] = useState<SearchTool | 'query'>();
  const closeTool=useCallback(()=>setTool(undefined),[]);
  const [preview, setPreview] = useState<Paper>();
  const {
    query, setQuery, provider, setProvider, year, setYear, openAccess, setOpenAccess, documentType,
    setDocumentType, sourceType, setSourceType, results, localSearches, newIds, latestPageIds,
    latestOnly, setLatestOnly, pageNotice, requestKind, busy, error, searchInput, firstResult,
    resultNotice, cancelRequest, search, loadNext, retryRun, canRetryPage, retryFailedSearch,
    searchAlternative, failedProvider, canSwitchProvider, setFailedRun, setError, setLocalSearches,
    setResults, recordRun
  } = usePublicationSearch(props);
  const mobile = useMobileViewport();
  const [order, setOrder] = usePaperOrder('original');
  const [hideSaved, setHideSaved] = useState(false);
  const pubMedSelected = provider === 'Europe PMC' && sourceType === 'medline';
  function selectSource(value: SearchProvider | 'pubmed') {
    const source = value === 'pubmed' ? 'Europe PMC' : value;
    if (source !== provider) setDocumentType(undefined);
    if (source === 'Crossref') setOpenAccess(false);
    setProvider(source);
    setSourceType(value === 'pubmed' ? 'medline' : undefined);
    setFailedRun(undefined);
    setError('');
  }
  function closeQuery() {
    setTool(undefined);
    requestAnimationFrame(() => searchInput.current?.focus());
  }
  const { libraryFull, findSavedPaper, papersInView, visible, savedPapers, savedPapersById } = paperResults(project?.papers ?? [], results?.papers ?? [], latestOnly ? latestPageIds : null, hideSaved, order);
  const nextPageControls = results?.run.nextPage && results.run.stopReason !== 'user-stopped' ? <>
    <button type="button" className="button" disabled={busy} onClick={() => void loadNext()}>
      {requestKind === 'page' ? 'Loading next page…' : 'Load next page'}
    </button>
    {requestKind === 'page' && <button type="button" className="text-button" onClick={cancelRequest}>Cancel page load</button>}
  </> : null;
  const searchSettings = <div className="search-settings">
<label className="field"><span>Search source</span><select aria-label="Search source" data-tour="discover-filters" value={pubMedSelected ? 'pubmed' : provider} disabled={busy} onChange={event => selectSource(event.target.value as SearchProvider | 'pubmed')}><option value="OpenAlex">{searchProviders.OpenAlex.label}</option><option value="Europe PMC">{searchProviders['Europe PMC'].label}</option><option value="pubmed">{pubMedSourceLabel}</option><option value="Crossref">{searchProviders.Crossref.label}</option></select></label>
<OrderSelect label="Sort papers" labels={{ ...paperOrderLabels, original: 'Relevance · provider order' }} order={order} onChange={setOrder} />
  </div>;
  const searchActivity = <>
    <SearchLog searches={project?.searches ?? localSearches} reuseSearch={previous => {
      setQuery(previous.run?.userQuery ?? previous.query);
      if (previous.run) {
        setProvider(previous.run.provider);
        setYear(searchYear(previous.run));
        setOpenAccess(searchOpenAccess(previous.run));
        const options = searchOptionsFromRun(previous.run);
        setDocumentType(options.documentType);
        setSourceType(options.sourceType);
      }
      searchInput.current?.focus();
    }} />
    {!project && localSearches.length > 0 && <button type="button" className="text-button" title="Recent search terms stay in this browser until cleared" onClick={() => { try { localStorage.removeItem(searchHistoryKey); setLocalSearches([]); } catch { notify('Could not clear search history. Your browser may have blocked storage access.'); } }}>Clear search history</button>}
  </>;

  return (
    <>
      <section className="panel search-panel">
        <h2>{openProjects ? 'Find papers by topic, title, or keyword' : 'Find literature for your question'}</h2>
        <form role="search"  aria-label="Search for research papers" onSubmit={event => { event.preventDefault(); void search(query); }}>
          <div className="search-row">
            <Search size={21} aria-hidden="true" />
            <input
              aria-label="Search literature" data-tour="discover-query"
              ref={searchInput}
              placeholder="Try student housing insecurity"
              value={query}
              onChange={event => setQuery(event.target.value)}
              minLength={3}
              maxLength={300}
              required
            />
            <button type="submit" className="button" disabled={busy}>{busy ? 'Searching…' : 'Search papers'}</button>
          </div>
          {!embedded && !busy && <PaperHints query={query} change={setQuery} topic={project?.topic} recent={(project?.searches ?? localSearches).map(s=>s.run?.userQuery ?? s.query)}
            review={provider==='Crossref'?undefined:()=>setDocumentType('review')} recentStudies={()=>setYear(String(new Date().getFullYear()-2))}
            openAccess={provider==='Crossref'?undefined:()=>setOpenAccess(true)}/>}
          {examples && <EditableExample text="student housing insecurity" value={query} apply={setQuery} disabled={busy} />}
          {embedded && project?.topic.trim() && <button type="button" className="text-button" disabled={busy} onClick={() => setQuery(project.topic.slice(0, 300))}>Use project topic as keywords</button>}
          {!mobile && searchSettings}
          <div className="search-tool-anchor"><SearchTools count={[year,openAccess,documentType,sourceType].filter(Boolean).length} onOpen={key=>setTool(tool===key?undefined:key)}/>{tool==='tips' && <HelpPopover title="Search tips" onClose={closeTool}>
          <p className="muted">{pubMedSelected ? 'Europe PMC retrieves PubMed records. Citation counts and available abstracts come from Europe PMC.' : searchProviders[provider].description}</p>
          <p>Pick two or three ideas from your question. Try a short keyword phrase such as “student housing insecurity” and record alternative terms in separate searches. Save promising sources and read the full text before relying on a finding.</p>
          <p>Each source starts with 20 records. Load additional pages when useful, up to 100 records per search. Different databases cover different publications. For a review, document the sources you searched and what they might miss.</p>
          <p>The search sends your keywords and filters to {provider}. Leave out confidential project or participant details.{provider === 'Crossref' && ' Crossref does not provide a reliable reading-access filter here; check the publisher or choose another source for open copies.'}</p>
          <External href={openAlexSearch.docsUrl}>OpenAlex advanced search guidance</External>
          {!embedded && <button type="button" className="text-button" aria-haspopup="dialog" onClick={() => setTool('query')}>Build an advanced query</button>}
        </HelpPopover>}</div>
          <div className="applied-filters">{[year && ['From '+year,()=>setYear('')],openAccess && ['Open access',()=>setOpenAccess(false)],documentType && [documentType,()=>setDocumentType(undefined)],sourceType && [pubMedSelected ? 'PubMed records' : sourceType,()=>setSourceType(undefined)]].filter((chip): chip is [string,()=>void] => Array.isArray(chip)).map(([name,clear])=><button type="button" className="filter-chip" key={name} aria-label={'Remove filter '+name} onClick={clear}>{name} ×</button>)}</div>
        </form>
        {openProjects ? (
          <p>{project ? <>Searches and saved papers go to <strong>{project.title}</strong>.</> : 'Browse freely. Choose a project when you want to save papers.'}</p>
        ) : project?.question && <p><strong>Project question</strong><br />{project.question}</p>}

        {requestKind === 'search' && <button type="button" className="text-button" onClick={cancelRequest}>Cancel search</button>}
        {busy && !results && <div className="loading-paper" role="status"><strong>Retrieving papers from {provider}…</strong><i aria-hidden="true"/><i aria-hidden="true"/></div>}
        {!results && pageNotice && <p role="status">{pageNotice}</p>}
        <External href={searchWebsiteUrl(query)}>Search on Crossref</External>
        {tool==='query' && <AtlasDialog title="Build an advanced query" sheet onClose={closeQuery}>
          <SearchQueryBuilder apply={text => { setQuery(text); closeQuery(); }} />
        </AtlasDialog>}
        {tool && tool!=='tips' && tool!=='query' && <AtlasDialog title={searchToolNames[tool]} sheet onClose={()=>setTool(undefined)}>
          {tool==='filters' && <>{mobile && searchSettings}<div className="filter-row">
            <label>
              Published from
              <input placeholder="Any year" value={year} onChange={event => setYear(event.target.value)} maxLength={4} inputMode="numeric" />
            </label>
            <label className="checkbox">
              <input type="checkbox" checked={openAccess} disabled={provider === 'Crossref'} onChange={event => setOpenAccess(event.target.checked)} />
              Open access only
            </label>
            <span>{provider} · {openAlexSearch.pageSize} per page · up to 100 retrieved</span>
          </div>
          <div className="two-col"><label className="field"><span>Document type</span><select aria-label="Document type" value={documentType ?? ''} disabled={busy || provider === 'Crossref'} onChange={event => setDocumentType(event.target.value ? event.target.value as SearchOptions['documentType'] : undefined)}>{searchFilterChoices[provider].documents.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label className="field"><span>Source collection</span><select aria-label="Source collection" value={sourceType ?? ''} disabled={busy || provider === 'Crossref'} onChange={event => setSourceType(event.target.value ? event.target.value as SearchOptions['sourceType'] : undefined)}>{searchFilterChoices[provider].sources.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label></div><p className="muted">{searchFilterChoices[provider].note}</p><button type="button" className="button" onClick={()=>setTool(undefined)}>Done</button></>}

          {tool==='databases' && <><p>Open this query on another website. These are direct search links, not imported results. Scholar and ResearchGate manage their own access and may ask you to sign in or complete a browser check. Import a downloaded RIS or BibTeX reference through Library to use it in your project.</p><div className="button-row">{scholarlySearchLinks(query).map(link => <External key={link.name} href={link.url}>{`Search ${link.name}`}</External>)}</div><a href="#library">Import references into your Library</a></>}
        </AtlasDialog>}
      </section>

      {preview && <PaperPreview paper={preview} onClose={() => setPreview(undefined)} />}
      {!results && searchActivity}

      {error && <section className="panel" aria-label="Search error">
        <p className="error" role="alert">{error}</p>
        {canRetryPage && <p>{results!.papers.length} earlier records are still available. This attempt did not add a page.</p>}
        <div className="button-row">
          {retryRun && <button type="button" className="button secondary" disabled={busy} onClick={retryFailedSearch}>{canRetryPage ? 'Retry this page' : 'Retry this search'}</button>}
          {canSwitchProvider && (['Crossref', 'Europe PMC'] as const).filter(source => source !== failedProvider).map(source =>
            <button key={source} type="button" className="button secondary" disabled={busy} onClick={() => searchAlternative(source)}>Search {source} instead</button>)}
          <External href={officialPublicationSearchUrl(failedProvider, retryRun && isPubMedSearch(retryRun) ? retryRun.executedQuery : retryRun?.userQuery ?? query)}>Open keywords on {failedProvider}</External>
        </div>
        {canSwitchProvider && <p className="muted">Switching starts a new search with these keywords. Provider-specific filters may change.</p>}
        {retryRun && <SearchRunDetails run={retryRun} />}
      </section>}
      {libraryFull && <p className="info-bar">Your project has reached its 2,000-source limit. You can still review and export the saved library.</p>}
      {results && (
        <section className="panel" aria-label="Search result controls">
          <p role="status">{visible.length} of {results.papers.length} results shown for “{results.run.userQuery}”{isPubMedSearch(results.run) && ` · ${pubMedSourceLabel}`}{project && ` · ${savedPapers.length} in your library`}</p>
          {pageNotice && <p className="info-bar" role="status" ref={resultNotice} tabIndex={-1}>{pageNotice}</p>}
          {newIds.size > 0 && <p role="status">{newIds.size} newly discovered records compared with your previous search snapshot. These may include older publications.</p>}
          <div className="button-row">
            {nextPageControls}
            {latestPageIds && <button type="button" className="button secondary" onClick={() => setLatestOnly(!latestOnly)}>{latestOnly ? 'Show all retrieved papers' : latestPageIds.size ? `View ${latestPageIds.size} newly loaded papers` : 'View latest page'}</button>}
          </div>
          {results.run.stopReason === 'app-limit' && <p>Stopped at the 100-record app limit. Refine the query or continue on the official provider website.</p>}
          {results.run.stopReason === 'provider-end' && <p role="status">End of the results returned by {results.run.provider} for this search. Other databases may contain additional relevant papers.</p>}
          {results.run.nextPage && results.run.quota?.remainingCredits === 0 && <p>The provider reported that its free allowance was exhausted when last checked{results.run.quota.resetsAt ? `; reset was scheduled for ${new Date(results.run.quota.resetsAt).toLocaleString()}` : ''}. Load next page will check again when the reported wait has ended. Your existing papers remain available.</p>}
          <details className="search-help search-result-actions"><summary><ChevronDown size={16} aria-hidden="true" /> Search actions and details{hideSaved && ' · Saved hidden'}</summary>
            <div className="button-row">
              {results.run.nextPage && <button type="button" className="text-button" disabled={busy} onClick={() => { const run = { ...results.run, stopReason: results.run.stopReason === 'user-stopped' ? undefined : 'user-stopped' as const }; setResults({ ...results, run }); recordRun(run); }}>{results.run.stopReason === 'user-stopped' ? 'Resume page loading' : 'Stop here'}</button>}
              <button type="button" className="text-button" disabled={busy} onClick={() => { const fromYear = searchYear(results.run), onlyOpen = searchOpenAccess(results.run), options = searchOptionsFromRun(results.run); setQuery(results.run.userQuery); setProvider(results.run.provider); setYear(fromYear); setOpenAccess(onlyOpen); setDocumentType(options.documentType); setSourceType(options.sourceType); void search(results.run.userQuery, fromYear, onlyOpen, results.run.provider, options); }}>Refresh this search</button>
              {!embedded && <SaveSearchButton key={project?.id ?? 'guest'} current={results.run} projectId={project?.id} notify={notify} />}
              {project && <label className="checkbox"><input type="checkbox" checked={hideSaved} onChange={event => setHideSaved(event.target.checked)} /> Hide saved papers</label>}
              {searchActivity}
            </div>
            <p>{results.run.provider}{results.run.resultCountReported !== undefined && ` reported ${results.run.resultCountReported.toLocaleString()} matches`}. Atlas has retrieved {results.papers.length} distinct provider records so far; this is not the full result set. Provider totals are not combined because indexes and duplicate records overlap.</p>
            <p>{results.run.pages.filter(page => page.returnedCount !== undefined).length} pages retrieved · checked {new Date(results.run.completedAt).toLocaleString()}. Ranking applies to retrieved records only.</p>
            <p>Quartiles describe journals, not topic match. Choose relevance to keep the database’s search order. Other sorts reorder only the papers retrieved so far.</p>
            <PaperOrderHelp />
            <p>“Free open copy” means an open version is available. Reading access and price depend on the publisher or your library. A journal publishing fee is a separate author charge; confirm current prices and waivers with the journal.</p>
            <SearchRunDetails run={results.run} />
          </details>
          {!project && openProjects && visible.length > 0 && <button type="button" className="text-button" onClick={openProjects}>Open My projects to save papers</button>}
        </section>
      )}
      {results?.papers.length === 0 && !latestOnly && <section className="panel"><h3>No papers matched this search</h3><p>Try a broader phrase or a different source. An empty result set cannot establish a gap in the literature.</p><a className="text-button" href="#guide?topic=search">Practice building a search</a></section>}
      {hideSaved && papersInView.length > 0 && !visible.length && <p className="panel">All of these results are in your library. Turn off Hide saved papers to see them.</p>}
      {visible.map((paper, index) => {
        const linkedPaper = findSavedPaper(paper);
        const saved = Boolean(linkedPaper);
        const savedPaper = savedPapersById.get(paper.id);
        const canRefreshReferences = savedPaper && savedPaper.referenceIds === undefined && paper.referenceIds !== undefined;
        const canRefreshMetrics = savedPaper && ((paper.abstract && savedPaper.abstract !== paper.abstract) || (!savedPaper.metricsRetrievedAt && !!paper.metricsRetrievedAt) || savedPaper.fwci !== paper.fwci || savedPaper.citedByCount !== paper.citedByCount || savedPaper.isRetracted !== paper.isRetracted
          || (paper.journalQuartile && (savedPaper.journalQuartile?.year !== paper.journalQuartile.year || savedPaper.journalQuartile?.quartile !== paper.journalQuartile.quartile))
          || savedPaper.publisher !== paper.publisher || savedPaper.venueType !== paper.venueType || savedPaper.publicationDate !== paper.publicationDate || savedPaper.oa !== paper.oa
          || savedPaper.readingCost?.amount !== paper.readingCost?.amount || savedPaper.readingCost?.currency !== paper.readingCost?.currency
          || savedPaper.journalFee?.amount !== paper.journalFee?.amount || savedPaper.journalFee?.currency !== paper.journalFee?.currency
          || savedPaper.journalFee?.usd !== paper.journalFee?.usd);
        const matches = proposedKeywords?.examples && results ? matchingPaperTerms(paper, results.run.userQuery).slice(0, 4) : undefined;
        return (
          <article className="panel paper" data-tour="discover-paper" key={paper.id}>
            <div className="paper-result-tags">
              {latestPageIds?.has(paper.id) && <span className="tag">New in the latest loaded page</span>}
              <span className="tag">{paper.year ?? paper.publicationDate?.slice(0, 4) ?? 'Year unknown'}</span>
              {newIds.has(paper.id) && <span className="tag">New to this search snapshot</span>}
              {paper.oa && <span className="oa-badge">Open-access link</span>}
            </div>
            <h3 ref={index === 0 ? firstResult : undefined} tabIndex={index === 0 ? -1 : undefined}>{paper.title}</h3>
            <p>{paper.authors || 'Authors not supplied'}</p>
            <PublicationIdentity title={paper.journal} publisher={paper.publisher} type={paper.venueType} />
            {matches && <p className="muted">{matches.length ? 'Search terms found in metadata: ' + matches.join(', ') : 'Suggested by the provider for this search. Check the abstract for fit.'}</p>}
            {paper.abstract && <p className="abstract-preview">{matches && <strong>Abstract · </strong>}{paper.abstract}</p>}
            <div className="search-save-actions">
            <button type="button" className="text-button" aria-haspopup="dialog" onClick={()=>setPreview(paper)}>Preview paper</button>
            {onSaveToLibrary && <button type="button" className="button secondary small" disabled={isSavedToLibrary?.(paper)} onClick={() => onSaveToLibrary(paper)}>
              {isSavedToLibrary?.(paper) ? 'Saved to Library' : 'Save to Library'}
            </button>}
            {props.onJourneyPaper && <button className="button secondary small" type="button" onClick={()=>props.onJourneyPaper?.(paper,results?.run && beginnerSearchRecord(results.run))}>Add to journey</button>}
            {!project && onCreateForPaper && <button type="button" className="button secondary small" aria-haspopup="dialog" onClick={()=>onCreateForPaper(paper)}><Plus size={15}/>Save paper to a new project</button>}
            {project && <>
              {update && <button
                type="button"
                className="button secondary small"
                disabled={saved || libraryFull}
                aria-label={saved ? `Saved: ${paper.title}` : 'Save paper'}
                onClick={() => {
                  const next = addPaper(project, paper);
                  if (next === project) return;
                  update({ papers: next.papers });
                  notify('Paper saved to your project library and evidence matrix.');
                  showResearchHint('paper');
                }}
              >
                <Plus size={15} aria-hidden="true" /> {saved ? 'Saved' : 'Save paper'}
              </button>}
            {linkedPaper && onScreen && <button type="button" className="text-button" onClick={() => onScreen(linkedPaper.id)}>{embedded ? 'Use saved source' : 'Screen saved paper'}</button>}
            </>}
            </div>
            <PaperImpact paper={paper} compact />
            <details><summary>Publication details</summary>
              <p className="muted">{paper.source} · <PaperPublished paper={paper} />{paper.doi && ` · DOI ${paper.doi}`}</p>
              <RelatedDiscovery paper={paper} project={project} update={update} notify={notify} />
            </details>
            <div className="paper-bottom">
              <DiscoverySourceLinks paper={paper} />
              {linkedPaper && onNote && <button type="button" className="button secondary small" onClick={() => onNote(linkedPaper.id)}>Add my note</button>}
              {update && canRefreshReferences && (
                <button type="button" className="button secondary small" onClick={() => {
                  update({ papers: savedPapers.map(item => item.id === paper.id ? { ...item, referenceIds: paper.referenceIds } : item) });
                  notify('Citation links updated for this saved source.');
                }}>Refresh citation links</button>
              )}
              {update && canRefreshMetrics && (
                <button type="button" className="button secondary small" onClick={() => {
                  const { fwci, citedByCount, metricsRetrievedAt, isRetracted, workType, journal, journalQuartile, publisher, venueType, issns, inDoaj, publicationDate, oa, readingCost, journalFee, abstract } = paper;
                  update({ papers: savedPapers.map(item => item.id === paper.id ? { ...item, fwci, citedByCount, metricsRetrievedAt, isRetracted, workType, journal, journalQuartile: journalQuartile ?? item.journalQuartile, publisher, venueType, issns, inDoaj, publicationDate, oa, readingCost, journalFee, abstract: abstract ?? item.abstract } : item) });
                  notify('Citation, publication, and price information refreshed.');
                }}>Refresh paper metrics</button>
              )}
            </div>
          </article>
        );
      })}
      {nextPageControls && <nav className="panel button-row" aria-label="Result pagination">{nextPageControls}</nav>}
    </>
  );
}
