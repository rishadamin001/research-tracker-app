import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { libraryPaper } from '@/lib/atlas-library';
import { BookOpen, Library, Compass } from 'lucide-react';
import { PaperImpact, PublicationIdentity } from '@/components/shared/publication/RankingControls';
import { PaperPublished } from '@/components/discovery/PaperPublished';
import { PaperPreview } from '@/components/discovery/PaperPreview';
import { DiscoverySourceLinks } from '@/components/discovery/DiscoverySourceLinks';
import { RelatedDiscovery } from '@/components/discovery/RelatedDiscovery';
import { orderPapers } from '@/lib/ranking';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Search } from 'lucide-react';
import { beginnerSearchRecord } from '@/lib/beginner-exploration';
import { journeyPaperKey } from '@/lib/atlas-journey';
import type { Paper, Project } from '@/lib/model';
import { runPublicationSearch, searchProviders } from '@/lib/search-publications';
import type { SearchProvider } from '@/lib/search-provenance';

export function JourneyLiterature({ topic, goal, library, remember, initialQuery, saved, togglePaper, record, openSearch }: {
  topic:string;goal:string;library:Paper[];remember:(query:string)=>void;
  initialQuery: string; saved: Paper[]; togglePaper: (paper: Paper) => void;
  record: (item: Project['searches'][number]) => void; openSearch: (query: string) => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [picker,setPicker]=useState(false);
  const [filter,setFilter]=useState('');
  const [shown,setShown]=useState(8);
  const topicWords=topic.trim().slice(0,210);
  const suggestions=topicWords ? [topicWords, topicWords+' systematic review',topicWords+' '+(goal==='Explore experiences'?'lived experiences':goal==='Compare alternatives'?'comparative study':goal==='Build a solution'?'design evaluation':'challenges')] : [];
  const available=picker?library.filter(paper=>(paper.title+' '+paper.authors).toLowerCase().includes(filter.toLowerCase())):[];
  function change(term:string){setQuery(term);remember(term);}
  const [provider, setProvider] = useState<SearchProvider>('OpenAlex');
  const [order, setOrder] = useState<'relevance' | 'quartile' | 'newest' | 'citations'>('relevance');
  const [quartile, setQuartile] = useState('');
  const [result, setResult] = useState<{ query: string; provider: SearchProvider; papers: Paper[] }>();
  const [preview, setPreview] = useState<Paper>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function search(value: string) {
    const term = value.trim().slice(0, 300);
    if (term.length < 3) return;
    change(term);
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

  const matches = result?.papers.filter(paper => !quartile ||
    (quartile === 'unranked' ? !paper.journalQuartile : paper.journalQuartile?.quartile === quartile)) ?? [];
  const papers = order === 'relevance' ? matches : orderPapers(matches, order);
  return <div className="journey-literature">
    {saved.length>0 && <section aria-label="Selected papers"><strong>In your plan · {saved.length}</strong><ul>{saved.map(paper=><li key={journeyPaperKey(paper)}><button className="text-button" onClick={()=>setPreview(paper)}>{paper.title}</button> <button className="text-button" aria-label={'Remove '+paper.title} onClick={()=>togglePaper(paper)}>Remove</button></li>)}</ul></section>}
    <h3>Recommended searches</h3>
    <small>Choose a phrase to search {provider}. Leave out private details.</small>
    <div className="refined-create">
      {suggestions.map((value,i)=><button className="refined-create-action" disabled={busy||value.length<3} key={value} onClick={()=>void search(value)}>
        <span className="refined-tile-icon">{i===0?<Search/>:i===1?<BookOpen/>:<Compass/>}</span><span><strong>{value}</strong><small>{i===0?'Find recommended papers':i===1?'Look for reviews':'Explore a related angle'}</small></span><ArrowUpRight/></button>)}
      <button className="refined-create-action" onClick={()=>setPicker(true)}><span className="refined-tile-icon"><Library/></span><span><strong>Use saved papers</strong><small>{library.length} in your Library</small></span></button>
    </div>
    {picker && <AtlasDialog sheet title="Use saved papers" onClose={()=>setPicker(false)}>
      <label>Search saved papers<input value={filter} onChange={e=>{setFilter(e.target.value);setShown(8);}}/></label>
      {available.slice(0,shown).map(paper=>{
        const selected=saved.some(item=>journeyPaperKey(item)===journeyPaperKey(paper));
        return <p key={journeyPaperKey(paper)}><strong>{paper.title}</strong> · {paper.year}
          <button className="button secondary" aria-pressed={selected} disabled={!selected&&saved.length>=30} onClick={()=>togglePaper(libraryPaper(paper))}>{selected?'Remove from plan':'Add to plan'}</button></p>;
      })}
      {!available.length && <p>No matching saved papers. Try a recommended search.</p>}
      {available.length>shown && <button className="text-button" onClick={()=>setShown(shown+8)}>Show more saved papers</button>}
      <button className="button" onClick={()=>setPicker(false)}>Done</button>
    </AtlasDialog>}
    <h3>Search another topic</h3>
    <form className="atlas-journey-search"  onSubmit={event => { event.preventDefault(); void search(query); }}>
      <label className="field"><span>Search terms</span><input value={query} maxLength={300} onChange={event => change(event.target.value)} placeholder="e.g. campus food waste" /></label>
      <button className="button" disabled={busy || query.trim().length < 3}><Search size={17} aria-hidden="true" />Find papers</button>
    </form>
    <details><summary>Search options and full paper search</summary><div className="atlas-journey-tools">
      <label>Source <select value={provider} onChange={event => setProvider(event.target.value as SearchProvider)}>{(Object.keys(searchProviders) as SearchProvider[]).map(name => <option key={name}>{name}</option>)}</select></label>
      <label>Sort <select value={order} onChange={event => setOrder(event.target.value as typeof order)}><option value="relevance">Relevance</option><option value="quartile">Journal quartile</option><option value="newest">Newest first</option><option value="citations">Most cited</option></select></label>
      <label>Quartile <select value={quartile} onChange={event => setQuartile(event.target.value)}><option value="">Any quartile</option>{['Q1', 'Q2', 'Q3', 'Q4'].map(value => <option key={value}>{value}</option>)}<option value="unranked">Ranking unavailable</option></select></label>
      <button className="text-button" onClick={() => openSearch(query)}>Full paper search <ArrowUpRight size={16} aria-hidden="true" /></button>
    </div>
    <p className="muted">Search sends these words to {provider}. Leave out names and confidential details.</p></details>
    {busy && <div className="journey-loading" role="status"><span>Looking for papers…</span><i /><i /></div>}
    {error && <p role="alert" className="notice">{error}</p>}
    {result && <p role="status">{papers.length ? 'Retrieved by ' + result.provider + ' for “' + result.query + '”.' : result.papers.length ? 'None of these records match the selected quartile.' : 'No records returned. Try shorter or different search terms.'}</p>}
    {(order === 'quartile' || quartile) && <p className="muted">Quartiles describe a journal’s subject category and year. Check the paper’s methods separately.</p>}
    {papers.slice(0, 4).map(paper => {
      const selected = saved.some(item => journeyPaperKey(item) === journeyPaperKey(paper));
      return <article className="panel paper journey-publication" key={journeyPaperKey(paper)}>
        <div className="paper-result-tags">
          <span className="tag">{paper.source} · <PaperPublished paper={paper} /></span>
          {paper.oa && <span className="oa-badge">Open-access link</span>}
        </div>
        <PublicationIdentity title={paper.journal} publisher={paper.publisher} type={paper.venueType} />
        <h3>{paper.title}</h3><p>{paper.authors || 'Authors not supplied'}</p>
        <PaperImpact paper={paper} />
        {paper.doi && <p className="muted">DOI {paper.doi}</p>}
        <div className="button-row">
          <button className="text-button" aria-haspopup="dialog" onClick={() => setPreview(paper)}>Preview record</button>
          <button className="button secondary small" aria-pressed={selected} disabled={!selected && saved.length >= 30} onClick={() => togglePaper(paper)}>{selected ? <><Check size={15} aria-hidden="true" />Saved to plan</> : 'Save to plan'}</button>
          <button className="text-button" disabled={busy} onClick={() => void search(paper.title.replace(/[^\p{L}\p{N}\s-]/gu, ' ').split(/\s+/).filter(Boolean).slice(0, 8).join(' '))}>Search related keywords</button>
        </div>
        <DiscoverySourceLinks paper={paper} />
        <RelatedDiscovery paper={paper} notify={setError} />
      </article>;
    })}
    {preview && <PaperPreview paper={preview} onClose={() => setPreview(undefined)} />}
  </div>;
}
