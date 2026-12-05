import { useMemo, useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { Paper } from '@/lib/model';
import type { CitationPart } from '@/lib/citation-markers';
import { AtlasDialog } from '@/components/shared/AtlasDialog';

export type CitationChoice = Omit<CitationPart, 'number'> & { paperId: string };

export function CitationGroupDialog({ papers, selected, initialItems, close, insert }: {
  papers: Paper[]; selected?: string; initialItems?: CitationChoice[]; close: () => void; insert: (items: CitationChoice[]) => void;
}) {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<CitationChoice[]>(() => initialItems ?? (selected ? [{ paperId: selected, label: 'page' }] : []));
  const [error, setError] = useState('');
  const byId = useMemo(() => {
    const counts = new Map<string, number>();
    papers.forEach(paper => counts.set(paper.id, (counts.get(paper.id) ?? 0) + 1));
    return new Map(papers.filter(paper => paper.id.trim() && counts.get(paper.id) === 1).map(paper => [paper.id, paper]));
  }, [papers]);
  const match = query.trim().toLocaleLowerCase();
  const results = [...byId.values()].filter(paper =>
    !items.some(item => item.paperId === paper.id) && [paper.title, paper.authors, paper.doi].some(value => value?.toLocaleLowerCase().includes(match))
  ).slice(0, 12);
  function change(id: string, patch: Partial<CitationChoice>) {
    setItems(current => current.map(item => item.paperId === id ? { ...item, ...patch } : item));
    setError('');
  }
  return <AtlasDialog title={initialItems ? 'Edit citation group' : 'Build a citation group'} sheet onClose={close}>
    <form onSubmit={event => {
      event.preventDefault();
      try { insert(items); } catch (failure) { setError(failure instanceof Error ? failure.message : 'The citation could not be added.'); }
    }}>
      <label className="field"><span>Find a saved source</span><input type="search" data-initial-focus value={query} onChange={event => setQuery(event.target.value)} placeholder="Title, author or DOI" /></label>
      <ul className="citation-group-results">{results.map(paper => <li key={paper.id}>
        <button type="button" className="button secondary" disabled={items.length >= 12} onClick={() => setItems(current => [...current, { paperId: paper.id, label: 'page' }])}><Plus size={15} aria-hidden="true" />{paper.title}{paper.isRetracted ? ' · Retracted' : paper.decision === 'exclude' ? ' · Excluded' : ''}</button>
      </li>)}</ul>
      {!results.length && <p>No additional saved sources match.</p>}
      <ol className="citation-group-selected">{items.map(item => <li key={item.paperId}>
        <header><strong>{byId.get(item.paperId)?.title ?? 'Source unavailable'}</strong>
          <button type="button" className="icon-button" aria-label={'Remove ' + (byId.get(item.paperId)?.title ?? 'source')} onClick={() => setItems(current => current.filter(entry => entry.paperId !== item.paperId))}><X size={17} aria-hidden="true" /></button></header>
        <div className="two-col">
          <label className="field"><span>Locator type</span><select value={item.label ?? 'page'} onChange={event => change(item.paperId, { label: event.target.value as CitationPart['label'] })}>
            <option value="page">Page</option><option value="section">Section</option>
          </select></label>
          <label className="field"><span>Locator (optional)</span><input value={item.locator ?? ''} maxLength={100} onChange={event => change(item.paperId, { locator: event.target.value })} /></label>
        </div>
      </li>)}</ol>
      {error && <p role="alert" className="error">{error}</p>}
      <button type="submit" className="button" disabled={!items.length || items.some(item => !byId.has(item.paperId))}>{initialItems ? 'Save citation group' : 'Insert citation group'}</button>
    </form>
  </AtlasDialog>;
}
