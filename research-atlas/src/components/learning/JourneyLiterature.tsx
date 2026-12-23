import { useGuided } from '@/components/guided/context';
import { journeyCopy } from '@/components/guided/JourneyCopy';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { ArrowUpRight, Bookmark, Check, Library, Pencil, Search } from 'lucide-react';
import { PaperPreview } from '@/components/discovery/PaperPreview';
import { RelatedDiscovery } from '@/components/discovery/RelatedDiscovery';
import { orderPapers } from '@/lib/ranking';
import { useEffect, useRef, useState } from 'react';
import { beginnerSearchRecord } from '@/lib/beginner-exploration';
import { firstJourneyPaper, journeyPaperKey } from '@/lib/atlas-journey';
import { safeUrl, type Paper, type Project } from '@/lib/model';
import { runPublicationSearch, searchProviders } from '@/lib/search-publications';
import type { SearchProvider } from '@/lib/search-provenance';

type Order = 'relevance' | 'quartile' | 'newest' | 'citations';

function visiblePapers(results: Paper[], quartile: string, order: Order) {
  const matches = results.filter(paper => !quartile ||
    (quartile === 'unranked' ? !paper.journalQuartile : paper.journalQuartile?.quartile === quartile));
  return order === 'relevance' ? matches : orderPapers(matches, order);
}

export function JourneyLiterature({ library, remember, initialQuery, saved, togglePaper, record, openSearch, autoSave, storageError }: {
  library: Paper[]; remember: (query:string) => void; autoSave: boolean; storageError: boolean;
  initialQuery: string; saved: Paper[]; togglePaper: (paper: Paper) => void;
  record: (item: Project['searches'][number], first?: Paper) => void; openSearch: (query: string) => void;
}) {
  const { bn } = useGuided();
  const { t, num } = journeyCopy(bn);
  const [query, setQuery] = useState(initialQuery);
  const [editing, setEditing] = useState(false);
  const [picker, setPicker] = useState(false);
  const [filter, setFilter] = useState('');
  const [shown, setShown] = useState(8);
  const [limit, setLimit] = useState(4);
  const available = picker ? library.filter(paper => (paper.title+' '+paper.authors).toLowerCase().includes(filter.toLowerCase())) : [];
  const [provider, setProvider] = useState<SearchProvider>('OpenAlex');
  const [order, setOrder] = useState<Order>('relevance');
  const [quartile, setQuartile] = useState('');
  const [result, setResult] = useState<{ query: string; provider: SearchProvider; papers: Paper[] }>();
  const [preview, setPreview] = useState<Paper>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [added, setAdded] = useState('');
  const request = useRef<AbortController | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => { if (editing) input.current?.focus(); }, [editing]);

  async function search() {
    const term = query.trim().slice(0, 300);
    if (term.length < 3) return;
    remember(term);
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true); setFailed(false); setAdded('');
    try {
      const found = await runPublicationSearch(provider, term, '', false, controller.signal);
      if (controller.signal.aborted) return;
      const distinct = [...new Map(found.papers.map(paper => [journeyPaperKey(paper), paper])).values()];
      const item = beginnerSearchRecord(found.run);
      const first = autoSave ? firstJourneyPaper(item, visiblePapers(distinct, quartile, order)) : undefined;
      setResult({ query: found.run.executedQuery, provider, papers: distinct });
      setLimit(4);
      record(item, first);
      if (first) setAdded(journeyPaperKey(first));
    } catch {
      if (!controller.signal.aborted) setFailed(true);
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  const papers = visiblePapers(result?.papers ?? [], quartile, order);
  const selected = (paper: Paper) => saved.some(item => journeyPaperKey(item) === journeyPaperKey(paper));
  function toggle(paper: Paper) {
    setAdded('');
    togglePaper(paper);
  }
  function saveButton(paper: Paper) {
    const chosen = selected(paper);
    return <button className="button secondary small" disabled={!chosen && saved.length >= 30} aria-pressed={chosen}
      title={chosen ? t('Remove from draft') : t('Save to draft')} onClick={() => toggle(paper)}>
      {chosen ? <><Check size={16} aria-hidden="true"/>{storageError ? t('Selected') : t('Saved')}</> : <><Bookmark size={16} aria-hidden="true"/>{t('Save')}</>}
    </button>;
  }
  return <div className="journey-literature">
    <form className="topic-search" onSubmit={event => { event.preventDefault(); void search(); }}>
      {editing ? <label className="field"><span>{t('Search terms')}</span><input ref={input} value={query} maxLength={300} onChange={event => {
        setQuery(event.target.value); remember(event.target.value);
      }} placeholder={t('e.g. campus food waste')} /></label> :
        <button type="button" className="topic-query" onClick={() => setEditing(true)}>
          <Pencil size={16} aria-hidden="true"/>{query || t('Enter search words')}
        </button>}
      <button className="button" disabled={busy || query.trim().length < 3}><Search size={17} aria-hidden="true"/>{t('Find papers')}</button>
      <button className="button secondary" type="button" aria-haspopup="dialog" onClick={() => setPicker(true)}><Library size={17} aria-hidden="true"/>{t('Use saved papers')}</button>
    </form>
    <small>{bn ? `শব্দগুলো ${provider} সেবায় পাঠানো হবে। ব্যক্তিগত তথ্য দেবেন না।` : `Search sends these words to ${provider}. Leave out private details.`}{autoSave && ' ' + t('The first paper will be added to this draft for you to check.')}</small>
    <details><summary>{t('Search options and full paper search')}</summary>
      <div className="atlas-journey-tools">
        <label>{t('Source')} <select disabled={busy} value={provider} onChange={event => setProvider(event.target.value as SearchProvider)}>{(Object.keys(searchProviders) as SearchProvider[]).map(name => <option key={name}>{name}</option>)}</select></label>
        <label>{t('Sort')} <select disabled={busy} value={order} onChange={event => setOrder(event.target.value as Order)}><option value="relevance">{t('Relevance')}</option><option value="quartile">{t('Journal quartile')}</option><option value="newest">{t('Newest first')}</option><option value="citations">{t('Most cited')}</option></select></label>
        <label>{t('Quartile')} <select disabled={busy} value={quartile} onChange={event => setQuartile(event.target.value)}><option value="">{t('Any quartile')}</option>{['Q1', 'Q2', 'Q3', 'Q4'].map(value => <option key={value}>{value}</option>)}<option value="unranked">{t('Ranking unavailable')}</option></select></label>
        <button className="text-button" onClick={() => openSearch(query)}>{t('Full paper search')} <ArrowUpRight size={16} aria-hidden="true" /></button>
      </div>
      {(order === 'quartile' || quartile) && <p className="muted">{t('Quartiles describe a journal’s subject category and year. Check the paper’s methods separately.')}</p>}
    </details>
    {saved.length > 0 && <details className="topic-draft"><summary>{t('In this draft')} · {num(saved.length)}</summary>
      {saved.map(paper => <div className="topic-saved" key={journeyPaperKey(paper)}>
        <button className="text-button" onClick={() => setPreview(paper)}>{paper.title}</button>
        <button className="text-button" aria-label={t('Remove') + ' ' + paper.title} onClick={() => toggle(paper)}>{t('Remove')}</button>
      </div>)}
    </details>}
    {saved.length >= 30 && <p role="status">{t('This draft has 30 papers. Remove one to add another.')}</p>}
    {picker && <AtlasDialog sheet title={t('Use saved papers')} closeLabel={bn ? 'বন্ধ করুন' : undefined} onClose={() => setPicker(false)}>
      <label>{t('Search saved papers')}<input value={filter} onChange={e => { setFilter(e.target.value); setShown(8); }}/></label>
      {available.slice(0,shown).map(paper => <div className="topic-saved" key={journeyPaperKey(paper)}><strong>{paper.title} {paper.year}</strong>{saveButton(paper)}</div>)}
      {!available.length && <p>{t('No matching saved papers. Try a recommended search.')}</p>}
      {available.length > shown && <button className="text-button" onClick={() => setShown(shown + 8)}>{t('Show more saved papers')}</button>}
      {storageError && <p role="alert">{t('This browser could not save the draft. Keep this page open or transfer it to a project before leaving.')}</p>}
      <button className="button" onClick={() => setPicker(false)}>{t('Done')}</button>
    </AtlasDialog>}
    {busy && <div className="journey-loading" role="status"><span>{t('Looking for papers…')}</span><i /><i /></div>}
    {failed && <p role="alert" className="notice">{t('Search failed. Try again or change the source.')}</p>}
    {added && !storageError && saved.some(p => journeyPaperKey(p) === added) && <p className="topic-added" role="status"><Check size={18} aria-hidden="true"/>{t('First paper added. You can change it.')}</p>}
    {result && <p className="muted" role="status">{papers.length ? result.provider + ' · ' + result.query : result.papers.length ? t('None of these records match the selected quartile.') : t('No records returned. Try shorter or different search terms.')}</p>}
    {papers.slice(0, limit).map(paper => {
      const href = safeUrl(paper.oa || '') || safeUrl(paper.url);
      const journal = paper.journal && paper.journal !== 'Source not supplied' ? paper.journal : paper.source;
      return <article className="topic-paper" key={journeyPaperKey(paper)}>
        <div>
          <h3>{paper.title}</h3>
          <p>{paper.authors || t('Authors not supplied')}{paper.year && ' · ' + paper.year}</p>
          <p>{journal}{paper.oa && safeUrl(paper.oa) && <strong> · {t('Free to read')}</strong>}</p>
          {paper.isRetracted && <strong className="notice">{t('Retracted paper. Check before using it.')}</strong>}
        </div>
        <div className="button-row">
          {saveButton(paper)}
          {href && <a href={href} rel="noreferrer">{t('Open paper')} <ArrowUpRight size={15} aria-hidden="true"/></a>}
          <button className="text-button" aria-haspopup="dialog" onClick={() => setPreview(paper)}>{t('Details')}</button>
        </div>
      </article>;
    })}
    {papers.length > limit && <button className="text-button" onClick={() => setLimit(limit + 4)}>{t('Show more papers')}</button>}
    {preview && <PaperPreview paper={preview} onClose={() => setPreview(undefined)} actions={<RelatedDiscovery paper={preview} notify={() => setFailed(true)}/>} />}
  </div>;
}
