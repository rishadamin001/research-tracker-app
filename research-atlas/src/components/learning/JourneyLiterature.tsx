import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, BookOpen, Check, Search } from 'lucide-react';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { External } from '@/components/shared/External';
import { beginnerSearchRecord } from '@/lib/beginner-exploration';
import { journeyPaperKey } from '@/lib/atlas-journey';
import { safeUrl, type Paper, type Project } from '@/lib/model';
import { runPublicationSearch, searchProviders } from '@/lib/search-publications';
import type { SearchProvider } from '@/lib/search-provenance';

export function JourneyLiterature({ initialQuery, saved, togglePaper, record, openSearch }: {
  initialQuery: string; saved: Paper[]; togglePaper: (paper: Paper) => void;
  record: (item: Project['searches'][number]) => void; openSearch: (query: string) => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [provider, setProvider] = useState<SearchProvider>('OpenAlex');
  const [order, setOrder] = useState('relevance');
  const [result, setResult] = useState<{ query: string; provider: SearchProvider; papers: Paper[] }>();
  const [preview, setPreview] = useState<Paper>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function search(value: string) {
    const term = value.trim().slice(0, 300);
    if (term.length < 3) return;
    setQuery(term);
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true); setError('');
    try {
      const found = await runPublicationSearch(provider, term, '', false, controller.signal);
      if (controller.signal.aborted) return;
      const distinct = new Map(found.papers.map(paper => [journeyPaperKey(paper), paper]));
      setResult({ query: found.run.executedQuery, provider, papers: [...distinct.values()] });
      record(beginnerSearchRecord(found.run));
    } catch {
      if (!controller.signal.aborted) setError('The selected service could not complete the search. Try another provider or continue with your plan.');
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  const papers = [...(result?.papers ?? [])];
  if (order === 'rank') papers.sort((a, b) => (a.journalQuartile?.quartile ?? 'Q5').localeCompare(b.journalQuartile?.quartile ?? 'Q5'));
  if (order === 'recent') papers.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
  if (order === 'cited') papers.sort((a, b) => (b.citedByCount ?? -1) - (a.citedByCount ?? -1));

  return <div className="journey-literature">
    <form className="atlas-journey-search" onSubmit={event => { event.preventDefault(); void search(query); }}>
      <label className="field"><span>Search terms</span><input value={query} maxLength={300} onChange={event => setQuery(event.target.value)} placeholder="e.g. campus food waste" /></label>
      <button className="button" disabled={busy || query.trim().length < 3}><Search size={17} aria-hidden="true" />Find papers</button>
    </form>
    <div className="atlas-journey-tools">
      <label>Source <select value={provider} onChange={event => setProvider(event.target.value as SearchProvider)}>{(Object.keys(searchProviders) as SearchProvider[]).map(name => <option key={name}>{name}</option>)}</select></label>
      <label>Sort <select value={order} onChange={event => setOrder(event.target.value)}><option value="relevance">Relevance</option><option value="rank">Journal quartile</option><option value="recent">Newest first</option><option value="cited">Most cited</option></select></label>
      <button className="text-button" onClick={() => openSearch(query)}>Full paper search <ArrowUpRight size={16} aria-hidden="true" /></button>
    </div>
    <p className="muted">Search sends these words to {provider}. Leave out names and confidential details.</p>
    {busy && <div className="journey-loading" role="status"><span>Looking for papers…</span><i /><i /></div>}
    {error && <p role="alert" className="notice">{error}</p>}
    {result && <p role="status">{papers.length ? 'Retrieved by ' + result.provider + ' for “' + result.query + '”.' : 'No records returned. Try shorter or different search terms.'}</p>}
    {order === 'rank' && <p className="muted">Quartiles describe a journal’s subject category and year. Check the paper’s methods separately.</p>}
    {papers.slice(0, 4).map(paper => {
      const selected = saved.some(item => journeyPaperKey(item) === journeyPaperKey(paper));
      const url = safeUrl(paper.url) || (paper.doi ? safeUrl('https://doi.org/' + paper.doi) : undefined);
      return <article className="journey-paper" key={journeyPaperKey(paper)}>
        <BookOpen size={20} aria-hidden="true" />
        <div><h3>{paper.title}</h3><p>{paper.authors || 'Authors unavailable'} · {paper.year ?? 'Year unavailable'}</p>
          <p>{paper.journal || paper.source} · {paper.oa ? 'Open access reported' : 'Open access unconfirmed'}{paper.journalQuartile && ' · ' + paper.journalQuartile.quartile}</p>
          <div className="button-row">
            <button className="text-button" aria-haspopup="dialog" onClick={() => setPreview(paper)}>Preview record</button>
            {url && <External href={url}>View paper</External>}
            <button className="button secondary small" aria-pressed={selected} disabled={!selected && saved.length >= 30} onClick={() => togglePaper(paper)}>{selected ? <><Check size={15} aria-hidden="true" />Saved to plan</> : 'Save to plan'}</button>
            <button className="text-button" onClick={() => void search(paper.title.replace(/[^\p{L}\p{N}\s-]/gu, ' ').split(/\s+/).filter(Boolean).slice(0, 8).join(' '))}>Search related words</button>
          </div>
        </div>
      </article>;
    })}
    {saved.length > 0 && <details><summary>{saved.length} saved {saved.length === 1 ? 'paper' : 'papers'}</summary><ul>{saved.map(paper => <li key={journeyPaperKey(paper)}>{paper.title} <button className="text-button" aria-label={'Remove ' + paper.title} onClick={() => togglePaper(paper)}>Remove</button></li>)}</ul></details>}
    {preview && <AtlasDialog title="Paper preview" sheet onClose={() => setPreview(undefined)}>
      <h3>{preview.title}</h3><p>{preview.authors || 'Authors unavailable'} · {preview.year ?? 'Year unavailable'}</p>
      <p>{preview.journal || preview.source}</p><p>{preview.abstract || 'The provider supplied bibliographic metadata only.'}</p>
      {preview.journalQuartile && <p>{preview.journalQuartile.quartile} · {preview.journalQuartile.category} · {preview.journalQuartile.year} ({preview.journalQuartile.source})</p>}
    </AtlasDialog>}
  </div>;
}
