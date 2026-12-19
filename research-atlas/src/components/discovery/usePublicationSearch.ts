import {useGuided} from '../guided/context';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { type Paper } from '@/lib/model';
import { PaperSearchError } from '@/lib/providers';
import { continuePublicationSearch, runPublicationSearch, searchYear, searchOpenAccess } from '@/lib/search-publications';
import { type SearchRun, type SearchProvider } from '@/lib/search-provenance';
import { searchOptionsFromRun, type SearchOptions } from '@/lib/search-options';
import type { PaperSearchProps } from '@/components/evidence/evidence-workspace-types';
import { readLocalSearches, searchHistoryKey } from './local-search-history';
import { showResearchHint } from '@/components/onboarding/researchHints';

function newSearchPapers(papers: Paper[], previouslySeen?: ReadonlySet<string>) {
  const seen = new Set(previouslySeen);
  const newPapers = papers.filter(paper => {
    const id = `id:${paper.id}`;
    const doi = paper.doi ? `doi:${paper.doi.toLowerCase()}` : null;
    const duplicate = seen.has(id) || (doi !== null && seen.has(doi));
    seen.add(id);
    if (doi) seen.add(doi);
    return !duplicate;
  });
  return { papers: newPapers, seen };
}

export type DiscoveryProps = Omit<PaperSearchProps, 'openProjects'> & { openProjects?: PaperSearchProps['openProjects']; embedded?: boolean; proposedKeywords?: { text: string; examples?: boolean } };

export function usePublicationSearch({ suggestedTopic, embedded, openProjects, project, update, notify, initialQuery, initialRun, defaultOpenAccess, proposedKeywords }: DiscoveryProps) {
  const [query, setQuery] = useState(initialRun?.userQuery ?? initialQuery ?? suggestedTopic ?? (embedded || openProjects ? '' : project?.searches.at(-1)?.query ?? ''));
  const [provider, setProvider] = useState<SearchProvider>(initialRun?.provider ?? 'OpenAlex');
  const [year, setYear] = useState(searchYear(initialRun));
  const [openAccess, setOpenAccess] = useState(initialRun || !defaultOpenAccess ? searchOpenAccess(initialRun) : true);
  const [documentType, setDocumentType] = useState<SearchOptions['documentType']>(searchOptionsFromRun(initialRun).documentType);
  const [sourceType, setSourceType] = useState<SearchOptions['sourceType']>(searchOptionsFromRun(initialRun).sourceType);
  const [results, setResults] = useState<{ run: SearchRun; papers: Paper[]; seen: ReadonlySet<string> } | null>(null);
  const [failedRun, setFailedRun] = useState<SearchRun>();
  const [localSearches, setLocalSearches] = useState(readLocalSearches);
  const [newIds, setNewIds] = useState<Set<string>>(new Set());
  const [latestPageIds, setLatestPageIds] = useState<Set<string> | null>(null);
  const [latestOnly, setLatestOnly] = useState(false);
  const {bn}=useGuided();
  const [notices,setNotices]=useState({en:'',bn:''});
  const pageNotice=bn?notices.bn:notices.en;
  function setPageNotice(en:string,bn:string){setNotices({en,bn});}
  const [requestKind, setRequestKind] = useState<'search' | 'page' | null>(null);
  const busy = requestKind !== null;
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  const searchInput = useRef<HTMLInputElement | null>(null);
  const firstResult = useRef<HTMLHeadingElement | null>(null);
  const resultNotice = useRef<HTMLParagraphElement | null>(null);

  useEffect(() => () => {
    request.current?.abort();
    request.current = null;
  }, []);

  useEffect(() => {
    if (latestPageIds) (firstResult.current ?? resultNotice.current)?.focus();
  }, [latestPageIds]);

  function cancelRequest() {
    const controller = request.current;
    if (!controller) return;
    request.current = null;
    controller.abort();
    setRequestKind(null);
    if (requestKind === 'page') {
      setPageNotice('Page load canceled. You can request the same page again.', 'পাতা আনা বন্ধ হয়েছে। আবার চেষ্টা করতে পারেন।');
      resultNotice.current?.focus();
    } else {
      setPageNotice(results ? 'Search canceled. Your previous results are still available.' : 'Search canceled.', results?'অনুসন্ধান থেমেছে। আগের ফল আছে।':'অনুসন্ধান থেমেছে।');
      searchInput.current?.focus();
    }
  }

  function recordRun(run: SearchRun) {
    const searches = project?.searches ?? localSearches;
    const item = { query: run.executedQuery, source: run.provider, date: run.completedAt, count: run.resultIds?.length ?? run.pages.reduce((sum, page) => sum + (page.returnedCount ?? 0), 0), filters: run.filters.join(' · '), run };
    const next = [...searches.filter(item => item.run?.id !== run.id), item];
    if (project && update && (searches.length < 1000 || searches.some(item => item.run?.id === run.id))) update({ searches: next, gapStatus: !run.error && project.gapStatus === 'idea' ? 'search underway' : project.gapStatus });
    if (!project) {
      setLocalSearches(next.slice(-50));
      try { localStorage.setItem(searchHistoryKey, JSON.stringify(next.slice(-50).map(item => item.run))); } catch { notify(bn?'অনুসন্ধানের তথ্য রাখা যায়নি। কপি রাখতে নামিয়ে নিন।':'Search history could not be saved on this browser. Export the search log to keep a copy.'); }
    }
  }

  async function search(terms: string, fromYear = year, onlyOpen = openAccess, source = provider, options: SearchOptions = { documentType, sourceType }) {
    if (project && project.searches.length >= 1000) {
      setError('This project has reached its search-log limit. Export your work before starting a new project for additional searches.');
      return;
    }

    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setRequestKind('search');
    setError('');
    setFailedRun(undefined);
    setPageNotice('', '');

    try {
      const { papers, run } = await runPublicationSearch(source, terms, fromYear, onlyOpen, controller.signal, options);
      if (request.current !== controller || controller.signal.aborted) return;

      const earlier = [...(project?.searches ?? localSearches)].reverse().find(item => !item.run?.error && item.run?.provider === run.provider && item.run?.userQuery === run.userQuery && item.run.executedQuery === run.executedQuery && item.run?.filters.join(',') === run.filters.join(',') && item.run.resultIds);
      const unique = newSearchPapers(papers);
      const earlierIds = earlier?.run?.resultIds;
      setNewIds(new Set(earlierIds ? unique.papers.filter(paper => !earlierIds.includes(paper.id)).map(paper => paper.id) : []));
      setLatestPageIds(null);
      setLatestOnly(false);
      setResults({ run, ...unique });
      if (unique.papers.length) showResearchHint('search');
      recordRun(run);
    } catch (failure) {
      if (request.current !== controller || controller.signal.aborted) return;
      if (failure instanceof PaperSearchError) {
        setError(failure.message);
        if (failure.run) {
          setFailedRun(failure.run);
          recordRun(failure.run);
        }
      } else {
        setError('The search could not be completed. Try again or use the Crossref link below.');
      }
    } finally {
      if (request.current === controller) {
        request.current = null;
        setRequestKind(null);
      }
    }
  }

  async function loadNext() {
    if (!results || busy || request.current || !results.run.nextPage) return;
    const controller = new AbortController();
    request.current = controller;
    setRequestKind('page'); setError(''); setFailedRun(undefined);
    setPageNotice(`Loading page ${results.run.nextPage}. Your ${results.papers.length} existing papers remain available.`, 'পাতা '+results.run.nextPage+' আসছে। আগের '+results.papers.length+'টি লেখা আছে।');
    try {
      const next = await continuePublicationSearch(results.run, controller.signal);
      if (request.current !== controller || controller.signal.aborted) return;
      const added = newSearchPapers(next.papers, results.seen);
      const papers = [...results.papers, ...added.papers];
      setLatestPageIds(new Set(added.papers.map(paper => paper.id)));
      setLatestOnly(true);
      setPageNotice(added.papers.length ? `Page ${results.run.nextPage} loaded: ${added.papers.length} new records added. ${papers.length} distinct provider records are now available.` : `Page ${results.run.nextPage} returned ${next.papers.length} records and no new provider records. Earlier results are preserved.${next.run.nextPage ? ' You can request the next page or refine the search.' : ''}`, added.papers.length?'পাতা '+results.run.nextPage+' থেকে '+added.papers.length+'টি নতুন লেখা এসেছে। মোট '+papers.length+'টি আলাদা লেখা।':'এই পাতায় নতুন লেখা নেই। আগের ফল আছে।');
      setResults({ run: next.run, papers, seen: added.seen });
      recordRun(next.run);
    } catch (failure) {
      if (request.current !== controller || controller.signal.aborted) return;
      setPageNotice(`Page ${results.run.nextPage} was not added. Your ${results.papers.length} earlier papers are still available. Review the error, then retry when ready.`, 'পাতা '+results.run.nextPage+' যোগ হয়নি। আগের '+results.papers.length+'টি লেখা আছে। পরে আবার চেষ্টা করুন।');
      setError(failure instanceof Error ? failure.message : 'Could not load this page. Earlier results are still available.');
      if (failure instanceof PaperSearchError && failure.run) { setFailedRun(failure.run); setResults({ ...results, run: failure.run }); recordRun(failure.run); }
    } finally {
      if (request.current === controller) { request.current = null; setRequestKind(null); }
    }
  }

  const startTopicSearch = useEffectEvent((topic: string) => { void search(topic, initialRun ? searchYear(initialRun) : year, initialRun ? searchOpenAccess(initialRun) : openAccess, initialRun?.provider ?? provider, initialRun ? searchOptionsFromRun(initialRun) : { documentType, sourceType }); });
  const applyProposedKeywords = useEffectEvent((text: string) => setQuery(text));
  useEffect(() => {
    if (initialQuery) startTopicSearch(initialQuery);
  }, [initialQuery, initialRun]);
  useEffect(() => {
    if (proposedKeywords) applyProposedKeywords(proposedKeywords.text);
  }, [proposedKeywords]);

  const retryRun = failedRun ?? (results?.run.error ? results.run : undefined);
  const canRetryPage = Boolean(retryRun && results && retryRun.id === results.run.id && results.papers.length && retryRun.nextPage);
  function retryFailedSearch() {
    if (canRetryPage) { void loadNext(); return; }
    if (!retryRun) return;
    const options = searchOptionsFromRun(retryRun), fromYear = searchYear(retryRun), onlyOpen = searchOpenAccess(retryRun);
    setQuery(retryRun.userQuery); setProvider(retryRun.provider); setYear(fromYear); setOpenAccess(onlyOpen); setDocumentType(options.documentType); setSourceType(options.sourceType);
    void search(retryRun.userQuery, fromYear, onlyOpen, retryRun.provider, options);
  }

  function searchAlternative(source: SearchProvider) {
    const terms = (retryRun?.userQuery ?? query).trim();
    const fromYear = retryRun ? searchYear(retryRun) : year;
    const onlyOpen = source !== 'Crossref' && (retryRun ? searchOpenAccess(retryRun) : openAccess);
    setQuery(terms); setProvider(source); setYear(fromYear); setOpenAccess(onlyOpen);
    setDocumentType(undefined); setSourceType(undefined);
    void search(terms, fromYear, onlyOpen, source, {});
  }
  const failedProvider = retryRun?.provider ?? provider;
  const canSwitchProvider = (retryRun?.userQuery ?? query).trim().length >= 3;

  return {
    query, setQuery, provider, setProvider, year, setYear, openAccess, setOpenAccess, documentType,
    setDocumentType, sourceType, setSourceType, results, localSearches, newIds, latestPageIds,
    latestOnly, setLatestOnly, pageNotice, requestKind, busy, error, searchInput, firstResult,
    resultNotice, cancelRequest, search, loadNext, retryRun, canRetryPage, retryFailedSearch,
    searchAlternative, failedProvider, canSwitchProvider, setFailedRun, setError, setLocalSearches,
    setResults, recordRun
  };
}
