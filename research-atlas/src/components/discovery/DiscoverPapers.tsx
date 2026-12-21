'use client';
import {projectPhrases} from './guided-phrases';
import {useStudyLabels} from '@/components/guided/studyLabels';
import {useGuided} from '../guided/context';
import {DiscoverChoices, DiscoverExamples, bnPaperOrder, type SearchPath} from '../guided/DiscoverChoices';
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
  const studyLabel=useStudyLabels();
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
  const {bn,active,help}=useGuided();
  const guided=active && !!openProjects && !embedded;
  const [intent,setIntent]=useState<SearchPath>();
  const [expandedRun,setExpandedRun]=useState<string>();
  const [originalQuery,setOriginalQuery]=useState('');
  function applyPhrase(text:string){
    if(query && text!==query && !originalQuery)setOriginalQuery(query);
    setQuery(text);
    searchInput.current?.focus();
  }
  const names=bn?{filters:'অনুসন্ধানের বিকল্প',tips:'খোঁজার কৌশল',databases:'অন্য ডেটাবেসে খুঁজুন'}:
    guided?{...searchToolNames,filters:'Search options'}:searchToolNames;
  function choose(path:SearchPath){
    setIntent(path);
    if(path==='recent')setYear(String(new Date().getFullYear()-2));
    if(path==='review')setDocumentType('review');
    if(path==='open')setOpenAccess(true);
    if(path==='topic'&&!query&&project)setQuery(projectPhrases(project)[0]?.text ?? '');
    requestAnimationFrame(()=>searchInput.current?.focus());
  }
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
  const firstSelection = guided && results && !latestPageIds && expandedRun!==results.run.id && visible.length>5;
  const displayed=firstSelection?visible.slice(0,5):visible;
  const expandPapers = firstSelection && <button type="button" className="button secondary" onClick={()=>{
    setExpandedRun(results.run.id);
    requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-more-papers]')?.focus());
  }}>{bn?'পাওয়া '+visible.length+'টি লেখাই দেখুন':'Show all '+visible.length+' papers'}</button>;
  const nextPageControls = results?.run.nextPage && results.run.stopReason !== 'user-stopped' ? <>
    <button type="button" className="button" disabled={busy} onClick={() => void loadNext()}>
      {requestKind === 'page' ? (bn?'পরের পাতা আসছে…':'Loading next page…') : (bn?'পরের পাতা দেখুন':'Load next page')}
    </button>
    {requestKind === 'page' && <button type="button" className="text-button" onClick={cancelRequest}>{(bn?'থামান':'Cancel page load')}</button>}
  </> : null;
  const searchSettings = <div className="search-settings">
<label className="field"><span>{bn?'তথ্যের উৎস':'Search source'}</span><select aria-label={bn?'তথ্যের উৎস':'Search source'} data-tour="discover-filters" value={pubMedSelected ? 'pubmed' : provider} disabled={busy} onChange={event => selectSource(event.target.value as SearchProvider | 'pubmed')}><option value="OpenAlex">{searchProviders.OpenAlex.label}</option><option value="Europe PMC">{searchProviders['Europe PMC'].label}</option><option value="pubmed">{bn?'PubMed রেকর্ড · Europe PMC মারফত':pubMedSourceLabel}</option><option value="Crossref">{searchProviders.Crossref.label}</option></select></label>
<OrderSelect label={bn?'সাজান':'Sort papers'} labels={bn?bnPaperOrder:{ ...paperOrderLabels, original: 'Relevance · provider order' }} order={order} onChange={setOrder} />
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
    {!project && localSearches.length > 0 && <button type="button" className="text-button" title="Recent search terms stay in this browser until cleared" onClick={() => { try { localStorage.removeItem(searchHistoryKey); setLocalSearches([]); } catch { notify('Could not clear search history. Your browser may have blocked storage access.'); } }}>{bn?<>আগের অনুসন্ধান মুছুন</>:<>Clear search history</>}</button>}
  </>;

  if(guided&&!intent&&!props.suggestedTopic&&!props.initialQuery&&!props.initialRun&&!proposedKeywords&&!results&&!busy&&!error){
    return <section className="panel search-panel"><DiscoverChoices choose={choose} project={project}/></section>;
  }
  return (
    <>
      <section className="panel search-panel">
        <h2>{openProjects ? (bn?'বিষয়, শিরোনাম বা শব্দ দিয়ে গবেষণাপত্র খুঁজুন':'Find papers by topic, title, or keyword') : (bn?'আপনার প্রশ্নের সাথে সম্পর্কিত লেখা খুঁজুন':'Find literature for your question')}</h2>
        <form role="search"  aria-label={(bn?'গবেষণাপত্র খুঁজুন':'Search for research papers')} onSubmit={event => { event.preventDefault(); void search(query); }}>
          <div className="search-row">
            <Search size={21} aria-hidden="true" />
            <input
              aria-label={(bn?'খোঁজার শব্দ':'Search literature')} data-tour="discover-query"
              ref={searchInput}
              placeholder={(bn?'যেমন student housing insecurity':'Try student housing insecurity')}
              value={query}
              onChange={event => setQuery(event.target.value)}
              minLength={3}
              maxLength={300}
              required
            />
            <button type="submit" className="button" disabled={busy}>{busy ? (bn?'খোঁজা হচ্ছে…':'Searching…') : (bn?'গবেষণাপত্র খুঁজুন':'Search papers')}</button>
          </div>
          {!embedded && !busy && <PaperHints query={query} change={setQuery} topic={project?.topic} recent={(project?.searches ?? localSearches).map(s=>s.run?.userQuery ?? s.query)}
            review={provider==='Crossref'?undefined:()=>setDocumentType('review')} recentStudies={()=>setYear(String(new Date().getFullYear()-2))}
            openAccess={provider==='Crossref'?undefined:()=>setOpenAccess(true)}/>}
          {guided&&!busy&&!results&&intent!=='specific'&&<DiscoverExamples project={project} apply={applyPhrase}/>}
          {guided && originalQuery && originalQuery!==query && <button type="button" className="text-button" onClick={()=>{setQuery(originalQuery);setOriginalQuery('');searchInput.current?.focus();}}>
            {bn?'আমার আগের শব্দ ফিরিয়ে আনুন':'Restore my original words'}
          </button>}
          {examples && !guided && <EditableExample text="student housing insecurity" value={query} apply={setQuery} disabled={busy} />}
          {embedded && project?.topic.trim() && <button type="button" className="text-button" disabled={busy} onClick={() => setQuery(project.topic.slice(0, 300))}>{studyLabel("Use project topic as keywords")}</button>}
          {!mobile && !guided && searchSettings}
          {help&&<details lang="bn"><summary>বাংলা সাহায্য</summary><p>বিষয়ের দুই বা তিনটি শব্দ লিখুন। শব্দগুলি {provider} পাবে। ব্যক্তিগত তথ্য দেবেন না। ফল কম হলে ইংরেজিতেও খুঁজে দেখুন।</p></details>}
          <div className="search-tool-anchor"><SearchTools names={names} bn={bn} desktopOptions={guided&&!mobile} count={[year,openAccess,documentType,sourceType].filter(Boolean).length} onOpen={key=>setTool(tool===key?undefined:key)}/>{tool==='tips' && <HelpPopover title={names.tips} onClose={closeTool}>
          {bn?<>
            <p>{pubMedSelected?'Europe PMC থেকে PubMed রেকর্ড, উদ্ধৃতির সংখ্যা ও উপলভ্য সারসংক্ষেপ আসে।':provider==='Crossref'?'Crossref-এ প্রকাশকের দেওয়া DOI তথ্য আছে। বিনামূল্যে পড়ার শর্ত বেছে নিতে অন্য উৎস নিন।':provider==='Europe PMC'?'Europe PMC-তে চিকিৎসা ও জীববিজ্ঞানের লেখা পাবেন।':'OpenAlex-এ বিভিন্ন বিষয়ের লেখা পাবেন।'}</p>
            <p>প্রশ্ন থেকে দুটো ধারণা নিন। যেমন, “student housing insecurity”। অন্য শব্দ দিয়েও খুঁজুন। কোনো সিদ্ধান্ত নেওয়ার আগে পুরো লেখা পড়ুন।</p>
            <p>প্রতি পাতায় ২০টি, প্রতি অনুসন্ধানে সর্বোচ্চ ১০০টি ফল পাবেন। পর্যালোচনার জন্য কোথায় খুঁজেছেন ও কী বাদ পড়তে পারে লিখে রাখুন।</p>
            <p>{provider} আপনার শব্দ ও শর্ত পাবে। গোপন তথ্য দেবেন না।</p>
          </>:<><p className="muted">{pubMedSelected ? 'Europe PMC retrieves PubMed records. Citation counts and available abstracts come from Europe PMC.' : searchProviders[provider].description}</p>
          <p>Pick two or three ideas from your question. Try a short keyword phrase such as “student housing insecurity” and record alternative terms in separate searches. Save promising sources and read the full text before relying on a finding.</p>
          <p>Each source starts with 20 records. Load additional pages when useful, up to 100 records per search. Different databases cover different publications. For a review, document the sources you searched and what they might miss.</p>
          <p>The search sends your keywords and filters to {provider}. Leave out confidential project or participant details.{provider === 'Crossref' && ' Crossref does not provide a reliable reading-access filter here; check the publisher or choose another source for open copies.'}</p>
</>}          <External href={openAlexSearch.docsUrl}>{bn?<>OpenAlex অনুসন্ধানের নির্দেশিকা</>:<>OpenAlex advanced search guidance</>}</External>
          {!embedded && <button type="button" className="text-button" aria-haspopup="dialog" onClick={() => setTool('query')}>{bn?<>শর্ত মিলিয়ে খুঁজুন</>:<>Build an advanced query</>}</button>}
        </HelpPopover>}</div>
          <div className="applied-filters">{[year && [(bn?'শুরু ':'From ')+year,()=>setYear('')],openAccess && [bn?'উন্মুক্ত লেখা':'Open access',()=>setOpenAccess(false)],documentType && [bn?(documentType==='review'?'পর্যালোচনা':'নিবন্ধ'):documentType,()=>setDocumentType(undefined)],sourceType && [pubMedSelected ? (bn?'PubMed রেকর্ড':'PubMed records') : sourceType,()=>setSourceType(undefined)]].filter((chip): chip is [string,()=>void] => Array.isArray(chip)).map(([name,clear])=><button type="button" className="filter-chip" key={name} aria-label={(bn?'শর্ত সরান ':'Remove filter ')+name} onClick={clear}>{name} ×</button>)}</div>
        </form>
        {openProjects ? (
          <p>{project ? <> {bn?'যেখানে অনুসন্ধান ও লেখা থাকবে':'Searches and saved papers go to'} <strong>{project.title}</strong>.</> : (guided?(bn?'প্রকল্প ছাড়াও লাইব্রেরিতে গবেষণাপত্র রাখতে পারেন।':'You can save papers to your Library without a project.'):'Browse freely. Choose a project when you want to save papers.')}</p>
        ) : project?.question && <p><strong>{studyLabel("Project question")}</strong><br />{project.question}</p>}

        {requestKind === 'search' && <button type="button" className="text-button" onClick={cancelRequest}>{(bn?'অনুসন্ধান থামান':'Cancel search')}</button>}
        {busy && !results && <div className="loading-paper" role="status"><strong>{bn?<>{provider} থেকে লেখা আনা হচ্ছে…</>:<>Retrieving papers from {provider}…</>}</strong><i aria-hidden="true"/><i aria-hidden="true"/></div>}
        {!results && pageNotice && <p role="status">{pageNotice}</p>}
        <External href={searchWebsiteUrl(query)}>{(bn?'Crossref-এ খুঁজুন':'Search on Crossref')}</External>
        {tool==='query' && <AtlasDialog title={bn?'শর্ত মিলিয়ে খুঁজুন':'Build an advanced query'} sheet onClose={closeQuery}>
          <SearchQueryBuilder apply={text => { setQuery(text); closeQuery(); }} />
        </AtlasDialog>}
        {tool && tool!=='tips' && tool!=='query' && <AtlasDialog title={names[tool]} sheet onClose={()=>setTool(undefined)}>
          {tool==='filters' && <>{(mobile||guided) && searchSettings}<div className="filter-row">
            <label>
              {(bn?'প্রকাশের প্রথম বছর':'Published from')}
              <input placeholder={(bn?'যেকোনো বছর':'Any year')} value={year} onChange={event => setYear(event.target.value)} maxLength={4} inputMode="numeric" />
            </label>
            <label className="checkbox">
              <input type="checkbox" checked={openAccess} disabled={provider === 'Crossref'} onChange={event => setOpenAccess(event.target.checked)} />
              {(bn?'শুধু বিনামূল্যে পড়া যায় এমন লেখা':'Open access only')}
            </label>
            <span>{provider} · {bn?'প্রতি পাতায় ২০টি · সর্বোচ্চ ১০০টি':openAlexSearch.pageSize+' per page · up to 100 retrieved'}</span>
          </div>
          <div className="two-col"><label className="field"><span>{bn?'লেখার ধরন':'Document type'}</span><select aria-label={bn?'লেখার ধরন':'Document type'} value={documentType ?? ''} disabled={busy || provider === 'Crossref'} onChange={event => setDocumentType(event.target.value ? event.target.value as SearchOptions['documentType'] : undefined)}>{searchFilterChoices[provider].documents.map(([value, label]) => <option key={value} value={value}>{bn?value==='review'?'পর্যালোচনা নিবন্ধ':value==='article'?'নিবন্ধ':provider==='Crossref'?'DOI সহ জার্নাল নিবন্ধ':'সব ধরনের লেখা':label}</option>)}</select></label><label className="field"><span>{bn?'উৎসের ধরন':'Source collection'}</span><select aria-label={bn?'উৎসের ধরন':'Source collection'} value={sourceType ?? ''} disabled={busy || provider === 'Crossref'} onChange={event => setSourceType(event.target.value ? event.target.value as SearchOptions['sourceType'] : undefined)}>{searchFilterChoices[provider].sources.map(([value, label]) => <option key={value} value={value}>{bn?value==='journal'?'জার্নাল':value==='repository'?'সংগ্রহশালা':value==='medline'?'PubMed রেকর্ড (MED)':value==='pmc'?'PubMed Central (PMC)':provider==='Crossref'?'প্রকাশকের দেওয়া তথ্য':'সব উৎস':label}</option>)}</select></label></div><p className="muted">{bn ? {
            'Europe PMC':'পর্যালোচনা নিবন্ধও জার্নাল নিবন্ধ হতে পারে। MED ও PMC তথ্যের উৎস বোঝায়, মান নয়।',
            OpenAlex:'মূল উৎস জার্নাল হলেও সংগ্রহশালায় কপি থাকতে পারে।',
            Crossref:'এই উৎসে নিবন্ধের ধরন আলাদা করা যায় না। অন্য শর্তের জন্য OpenAlex বা Europe PMC বেছে নিন।',
          }[provider] : searchFilterChoices[provider].note}</p>
          {guided&&<button type="button" className="button secondary" onClick={()=>setTool('query')}>{bn?'শর্ত মিলিয়ে খুঁজুন':'Build an advanced query'}</button>}<button type="button" className="button" onClick={()=>setTool(undefined)}>{bn?'হয়েছে':'Done'}</button></>}

          {tool==='databases' && <><p>{bn?<>অন্য সাইটে এই শব্দ দিয়ে সরাসরি খুঁজুন। সাইন ইন বা যাচাই লাগতে পারে। ফল নিজে থেকে এখানে আসবে না। RIS বা BibTeX ফাইল লাইব্রেরিতে আনতে পারেন।</>:<>Open this query on another website. These are direct search links, not imported results. Scholar and ResearchGate manage their own access and may ask you to sign in or complete a browser check. Import a downloaded RIS or BibTeX reference through Library to use it in your project.</>}</p><div className="button-row">{scholarlySearchLinks(query).map(link => <External key={link.name} href={link.url}>{bn?link.name+'-এ খুঁজুন':'Search '+link.name}</External>)}</div><a href="#library">{bn?<>লাইব্রেরিতে তথ্যসূত্র আনুন</>:<>Import references into your Library</>}</a></>}
        </AtlasDialog>}
      </section>

      {preview && <PaperPreview paper={preview} onClose={() => setPreview(undefined)} />}
      {!results && searchActivity}

      {error && <section className="panel" aria-label={bn?'অনুসন্ধানের ত্রুটি':'Search error'}>
        <p className="error" role="alert">{!bn ? error : /offline|reconnect/i.test(error)
          ? 'ইন্টারনেট সংযোগ নেই। রাখা গবেষণাপত্র ও প্রকল্প দেখতে পারবেন। সংযোগ ফিরলে আবার খুঁজুন।'
          : /at its limit|request limit|rate limit|quota/i.test(error)
            ? 'এই উৎসের অনুরোধসীমা শেষ হয়েছে। কিছুক্ষণ পরে চেষ্টা করুন বা অন্য উৎস বাছুন।'
            : /timed out|timeout/i.test(error)
              ? 'উত্তর পেতে বেশি সময় লাগছে। আগের ফল রেখে আবার চেষ্টা করুন।'
              : /search-log limit/i.test(error)
                ? 'এই প্রকল্পে আর অনুসন্ধান রাখার জায়গা নেই। আগে ব্যাকআপ নিন।'
                : 'অনুসন্ধান শেষ হয়নি। সংযোগ ও খোঁজার শব্দ দেখে আবার চেষ্টা করুন।'}</p>
        {bn&&<details><summary>ত্রুটির বিবরণ (English)</summary><p lang="en">{error}</p></details>}
        {canRetryPage && <p>{results!.papers.length} {bn?<>টি আগের ফল আছে। নতুন পাতা যোগ হয়নি।</>:<>earlier records are still available. This attempt did not add a page.</>}</p>}
        <div className="button-row">
          {retryRun && <button type="button" className="button secondary" disabled={busy} onClick={retryFailedSearch}>{canRetryPage ? (bn?'পাতাটি আবার দেখুন':'Retry this page') : (bn?'আবার খুঁজুন':'Retry this search')}</button>}
          {canSwitchProvider && (['Crossref', 'Europe PMC'] as const).filter(source => source !== failedProvider).map(source =>
            <button key={source} type="button" className="button secondary" disabled={busy} onClick={() => searchAlternative(source)}>{bn?<>বরং {source}-এ খুঁজুন</>:<>{studyLabel("Search")} {source} instead</>}</button>)}
          <External href={officialPublicationSearchUrl(failedProvider, retryRun && isPubMedSearch(retryRun) ? retryRun.executedQuery : retryRun?.userQuery ?? query)}>{bn?<>{failedProvider}-এ শব্দগুলি খুলুন</>:<>Open keywords on {failedProvider}</>}</External>
        </div>
        {canSwitchProvider && <p className="muted">{bn?<>অন্য উৎস নিলে একই শব্দে আবার খোঁজা হবে। কিছু শর্ত বদলাতে পারে।</>:<>Switching starts a new search with these keywords. Provider-specific filters may change.</>}</p>}
        {retryRun && <SearchRunDetails run={retryRun} />}
      </section>}
      {libraryFull && <p className="info-bar">{bn?<>এই প্রকল্পে ২,০০০টি উৎস আছে। আর যোগ করা যাবে না। লাইব্রেরি পড়তে ও নামাতে পারবেন।</>:<>Your project has reached its 2,000-source limit. You can still review and export the saved library.</>}</p>}
      {results && (
        <section className="panel" aria-label={bn?'ফলের বিকল্প':'Search result controls'}>
          <p role="status">{bn?'“'+results.run.userQuery+'” · '+results.papers.length+'টির মধ্যে '+displayed.length+'টি দেখানো হচ্ছে':<> {displayed.length} of {results.papers.length} results shown for “{results.run.userQuery}”</>}{isPubMedSearch(results.run) && ` · ${pubMedSourceLabel}`}{project && (bn?' · লাইব্রেরিতে '+savedPapers.length+'টি':` · ${savedPapers.length} in your library`)}</p>
          {pageNotice && <p className="info-bar" role="status" ref={resultNotice} tabIndex={-1}>{pageNotice}</p>}
          {newIds.size > 0 && <p role="status">{newIds.size} {bn?<>টি ফল আগের অনুসন্ধানে ছিল না। এর মধ্যে পুরোনো লেখাও থাকতে পারে।</>:<>newly discovered records compared with your previous search snapshot. These may include older publications.</>}</p>}
          <div className="button-row">
            {expandPapers}{nextPageControls}
            {latestPageIds && <button type="button" className="button secondary" onClick={() => setLatestOnly(!latestOnly)}>{latestOnly ? (bn?'পাওয়া সব লেখা দেখুন':'Show all retrieved papers') : latestPageIds.size ? bn?'নতুন '+latestPageIds.size+'টি লেখা দেখুন':`View ${latestPageIds.size} newly loaded papers` : (bn?'শেষ পাতা দেখুন':'View latest page')}</button>}
          </div>
          {results.run.stopReason === 'app-limit' && <p>{bn?<>১০০টি ফল পাওয়া গেছে। আরও নির্দিষ্ট শব্দ দিন বা উৎসের সাইটে দেখুন।</>:<>Stopped at the 100-record app limit. Refine the query or continue on the official provider website.</>}</p>}
          {results.run.stopReason === 'provider-end' && <p role="status">{bn?<>{results.run.provider}-এর শেষ ফল। অন্য ডেটাবেসেও খুঁজে দেখতে পারেন।</>:<>End of the results returned by {results.run.provider} for this search. Other databases may contain additional relevant papers.</>}</p>}
          {results.run.nextPage && results.run.quota?.remainingCredits === 0 && <p>{bn?<>শেষবার এই উৎসের বিনামূল্যের সীমা শেষ ছিল। {results.run.quota.resetsAt&&new Date(results.run.quota.resetsAt).toLocaleString("bn-BD")} পরে আবার চেষ্টা করুন। আগের লেখা আছে।</>:<>The provider reported that its free allowance was exhausted when last checked{results.run.quota.resetsAt ? `; reset was scheduled for ${new Date(results.run.quota.resetsAt).toLocaleString()}` : ''}. Load next page will check again when the reported wait has ended. Your existing papers remain available.</>}</p>}
          <details className="search-help search-result-actions"><summary><ChevronDown size={16} aria-hidden="true" /> {(bn?'অনুসন্ধানের বিবরণ':'Search actions and details')}{hideSaved && (bn?' · সংরক্ষিত লেখা লুকানো আছে':' · Saved hidden')}</summary>
            <div className="button-row">
              {results.run.nextPage && <button type="button" className="text-button" disabled={busy} onClick={() => { const run = { ...results.run, stopReason: results.run.stopReason === 'user-stopped' ? undefined : 'user-stopped' as const }; setResults({ ...results, run }); recordRun(run); }}>{results.run.stopReason === 'user-stopped' ? (bn?'আবার পাতা আনুন':'Resume page loading') : (bn?'এখানেই থামুন':'Stop here')}</button>}
              <button type="button" className="text-button" disabled={busy} onClick={() => { const fromYear = searchYear(results.run), onlyOpen = searchOpenAccess(results.run), options = searchOptionsFromRun(results.run); setQuery(results.run.userQuery); setProvider(results.run.provider); setYear(fromYear); setOpenAccess(onlyOpen); setDocumentType(options.documentType); setSourceType(options.sourceType); void search(results.run.userQuery, fromYear, onlyOpen, results.run.provider, options); }}>{bn?<>আবার একইভাবে খুঁজুন</>:<>Refresh this search</>}</button>
              {!embedded && <SaveSearchButton key={project?.id ?? 'guest'} current={results.run} projectId={project?.id} notify={notify} />}
              {project && <label className="checkbox"><input type="checkbox" checked={hideSaved} onChange={event => setHideSaved(event.target.checked)} /> {bn?<>সংরক্ষিত লেখা লুকিয়ে রাখুন</>:<>Hide saved papers</>}</label>}
              {searchActivity}
            </div>
            {bn?<>
            <p>{results.run.provider} · {results.run.resultCountReported!==undefined&&<>সম্ভাব্য ফল {results.run.resultCountReported} · </>}আলাদা ফল {results.papers.length}টি। একই লেখা একাধিক উৎসে থাকতে পারে।</p>
            <p>{results.run.pages.filter(page=>page.returnedCount!==undefined).length} পাতা · {new Date(results.run.completedAt).toLocaleString('bn-BD')}। পাওয়া লেখাগুলিই সাজানো হয়। কোয়ার্টাইল জার্নালের অবস্থান বোঝায়। বিষয়ের মিল দেখতে প্রাসঙ্গিকতা বেছে নিন।</p>
            <p>উন্মুক্ত সংস্করণ বিনামূল্যে পড়া যায়। প্রকাশের খরচ আলাদা। প্রকাশকের কাছে মূল্য ও ছাড় জেনে নিন।</p>
          </>:<><p>{results.run.provider}{results.run.resultCountReported !== undefined && ` reported ${results.run.resultCountReported.toLocaleString()} matches`}. Atlas has retrieved {results.papers.length} distinct provider records so far; this is not the full result set. Provider totals are not combined because indexes and duplicate records overlap.</p>
            <p>{results.run.pages.filter(page => page.returnedCount !== undefined).length} pages retrieved · checked {new Date(results.run.completedAt).toLocaleString()}. Ranking applies to retrieved records only.</p>
            <p>Quartiles describe journals, not topic match. Choose relevance to keep the database’s search order. Other sorts reorder only the papers retrieved so far.</p>
            <PaperOrderHelp />
            <p>“Free open copy” means an open version is available. Reading access and price depend on the publisher or your library. A journal publishing fee is a separate author charge; confirm current prices and waivers with the journal.</p>
</>}            <SearchRunDetails run={results.run} />
          </details>
          {!guided && !project && openProjects && visible.length > 0 && <button type="button" className="text-button" onClick={openProjects}>{(bn?'গবেষণাপত্র রাখতে আমার প্রকল্প খুলুন':'Open My Research to save papers')}</button>}
        </section>
      )}
      {results?.papers.length === 0 && !latestOnly && <section className="panel"><h3>{(bn?'কোনো গবেষণাপত্র পাওয়া যায়নি':'No papers matched this search')}</h3><p>{(bn?'আরও সাধারণ শব্দ বা অন্য উৎস বেছে নিন। ফল না পেলেও বিষয়ে গবেষণা হয়ে থাকতে পারে।':'Try a broader phrase or a different source. An empty result set cannot establish a gap in the literature.')}</p><a className="text-button" href="#guide?topic=search">{(bn?'অনুসন্ধান অনুশীলন করুন':'Practice building a search')}</a></section>}
      {hideSaved && papersInView.length > 0 && !visible.length && <p className="panel">{bn?<>সব ফলই লাইব্রেরিতে আছে। দেখতে হলে “সংরক্ষিত লেখা লুকিয়ে রাখুন” বন্ধ করুন।</>:<>All of these results are in your library. Turn off Hide saved papers to see them.</>}</p>}
      {displayed.map((paper, index) => {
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
              {latestPageIds?.has(paper.id) && <span className="tag">{(bn?'শেষ পাতায় নতুন':'New in the latest loaded page')}</span>}
              <span className="tag">{paper.year ?? paper.publicationDate?.slice(0, 4) ?? (bn?'বছর অজানা':'Year unknown')}</span>
              {newIds.has(paper.id) && <span className="tag">{studyLabel("New to this search snapshot")}</span>}
              {paper.oa && <span className="oa-badge">{(bn?'বিনামূল্যে পড়ার লিংক':'Open-access link')}</span>}
            </div>
            <h3 ref={index === 0 ? firstResult : undefined} data-more-papers={guided && index===5 ? '' : undefined} tabIndex={index === 0 || (guided && index===5) ? -1 : undefined}>{paper.title}</h3>
            <p>{paper.authors || (bn?'লেখকের নাম দেওয়া হয়নি':'Authors not supplied')}</p>
            <PublicationIdentity title={paper.journal} publisher={paper.publisher} type={paper.venueType} />
            {matches && <p className="muted">{matches.length ? 'Search terms found in metadata: ' + matches.join(', ') : 'Suggested by the provider for this search. Check the abstract for fit.'}</p>}
            {paper.abstract && <p className="abstract-preview">{matches && <strong>Abstract · </strong>}{paper.abstract}</p>}
            {guided && !paper.abstract && <p className="muted">{bn?'এই উৎসে সারসংক্ষেপ নেই। মূল লেখা দেখুন।':'No abstract provided. Check the original paper.'}</p>}
            <div className="search-save-actions">
            <button type="button" className="text-button" aria-haspopup="dialog" onClick={()=>setPreview(paper)}>{guided&&paper.abstract?(bn?'সারসংক্ষেপ পড়ুন':'Read abstract'):(bn?'এক নজরে দেখুন':'Preview paper')}</button>
            {onSaveToLibrary && <button type="button" className="button secondary small" disabled={isSavedToLibrary?.(paper)} onClick={() => onSaveToLibrary(paper)}>
              {isSavedToLibrary?.(paper) ? (bn?'লাইব্রেরিতে আছে':'Saved to Library') : (bn?'লাইব্রেরিতে রাখুন':'Save to Library')}
            </button>}
            {props.onJourneyPaper && <button className="button secondary small" type="button" onClick={()=>props.onJourneyPaper?.(paper,results?.run && beginnerSearchRecord(results.run))}>{(bn?'যাত্রায় যোগ করুন':'Add to journey')}</button>}
            {!project && onCreateForPaper && <button type="button" className="button secondary small" aria-haspopup="dialog" onClick={()=>onCreateForPaper(paper)}><Plus size={15}/>{(bn?'নতুন প্রকল্পে রাখুন':'Save paper to a new project')}</button>}
            {project && <>
              {update && <button
                type="button"
                className="button secondary small"
                disabled={saved || libraryFull}
                aria-label={guided?undefined:saved ? `Saved: ${paper.title}` : (bn?'গবেষণাপত্র রাখুন':'Save paper')}
                onClick={() => {
                  const next = addPaper(project, paper);
                  if (next === project) return;
                  update({ papers: next.papers });
                  if(!guided)notify((bn?'গবেষণাপত্রটি প্রকল্পের লাইব্রেরি ও প্রমাণের ছকে রাখা হয়েছে।':'Paper saved to your project library and evidence matrix.'));
                  showResearchHint('paper');
                }}
              >
                <Plus size={15} aria-hidden="true" /> {guided ? (saved ? (bn?'প্রকল্পে আছে':'In my project') : (bn?'আমার গবেষণায় ব্যবহার করুন':'Use in my research')) : saved ? (bn?'সংরক্ষিত':'Saved') : (bn?'গবেষণাপত্র রাখুন':'Save paper')}
              </button>}
            {linkedPaper && onScreen && <button type="button" className="text-button" onClick={() => onScreen(linkedPaper.id)}>{embedded ? 'Use saved source' : (bn?'সংরক্ষিত লেখা যাচাই করুন':'Screen saved paper')}</button>}
            </>}
            </div>
            {guided && <RelatedDiscovery guided paper={paper} project={project} update={update} notify={notify} />}
            <PaperImpact paper={paper} compact />
            <details><summary>{(bn?'প্রকাশনার বিবরণ':'Publication details')}</summary>
              <p className="muted">{paper.source} · <PaperPublished paper={paper} />{paper.doi && ` · DOI ${paper.doi}`}</p>
              {!guided && <RelatedDiscovery paper={paper} project={project} update={update} notify={notify} />}
            </details>
            <div className="paper-bottom">
              <DiscoverySourceLinks paper={paper} />
              {linkedPaper && onNote && <button type="button" className="button secondary small" onClick={() => onNote(linkedPaper.id)}>{(bn?'আমার নোট যোগ করুন':'Add my note')}</button>}
              {update && canRefreshReferences && (
                <button type="button" className="button secondary small" onClick={() => {
                  update({ papers: savedPapers.map(item => item.id === paper.id ? { ...item, referenceIds: paper.referenceIds } : item) });
                  notify(bn?'উদ্ধৃতির লিংক হালনাগাদ করা হয়েছে।':'Citation links updated for this saved source.');
                }}>{studyLabel("Refresh citation links")}</button>
              )}
              {update && canRefreshMetrics && (
                <button type="button" className="button secondary small" onClick={() => {
                  const { fwci, citedByCount, metricsRetrievedAt, isRetracted, workType, journal, journalQuartile, publisher, venueType, issns, inDoaj, publicationDate, oa, readingCost, journalFee, abstract } = paper;
                  update({ papers: savedPapers.map(item => item.id === paper.id ? { ...item, fwci, citedByCount, metricsRetrievedAt, isRetracted, workType, journal, journalQuartile: journalQuartile ?? item.journalQuartile, publisher, venueType, issns, inDoaj, publicationDate, oa, readingCost, journalFee, abstract: abstract ?? item.abstract } : item) });
                  notify(bn?'উদ্ধৃতি, প্রকাশনা ও খরচের তথ্য হালনাগাদ করা হয়েছে।':'Citation, publication, and price information refreshed.');
                }}>{studyLabel("Refresh paper metrics")}</button>
              )}
            </div>
          </article>
        );
      })}
      {(expandPapers || nextPageControls) && <nav className="panel button-row" aria-label={bn?'ফলাফলের পাতা':'Result pagination'}>{expandPapers}{nextPageControls}</nav>}
    </>
  );
}
