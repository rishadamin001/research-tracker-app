import { useEffect, useState } from 'react';
import { z } from 'zod';
import { searchRunSchema, type SearchRun } from '@/lib/search-provenance';
import { searchOptionsFromRun } from '@/lib/search-options';
import { runPublicationSearch, searchOpenAccess, searchYear } from '@/lib/search-publications';
import { useDeviceSetting } from '../shared/useDeviceSetting';

const saved = z.array(z.object({ run: searchRunSchema, watch: z.boolean(), seen: z.array(z.string()).max(500) })).max(15);
type Watch = z.infer<typeof saved>[number];

function Alert({ item, open }: { item: Watch; open: () => void }) {
  const [status, report] = useState('Checking first page…');
  const [retry, repeat] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const run = item.run;
    const timer = setTimeout(async () => {
      try {
        const result = await runPublicationSearch(run.provider, run.userQuery, searchYear(run), searchOpenAccess(run), controller.signal, searchOptionsFromRun(run));
        const fresh = result.papers.filter(p => !item.seen.includes(p.id));
        if (!controller.signal.aborted) report(fresh.length ? fresh.length + (fresh.length === 1 ? ' unseen result · ' : ' unseen results · ') + fresh.slice(0,3).map(p => p.title).join(' · ') : 'No unseen results on the first page.');
      } catch { if (!controller.signal.aborted) report('Check unavailable. Retry when connected.'); }
    }, 500);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [item, retry]);
  return <article><strong>{item.run.userQuery}</strong><p role="status">{status}</p>
    <button className="text-button" onClick={open}>Open results</button> <button className="text-button" onClick={() => repeat(n => n+1)}>Check again</button></article>;
}

export function SearchRadar({ storageKey, current, apply, rerun }: {
  storageKey: string; current?: SearchRun; apply: (query: string) => void; rerun: (run: SearchRun) => void;
}) {
  const [items, save, error] = useDeviceSetting(storageKey, saved, []);
  const [terms, set] = useState(['','','','']);
  const [all, any, exact, exclude] = terms.map(t => t.trim().replace(/["()]/g, ''));
  const alternatives = any.split(',').map(s => s.trim()).filter(Boolean);
  const query = [all, alternatives.length && '(' + alternatives.join(' OR ') + ')', exact && '"' + exact + '"'].filter(Boolean).join(' AND ') + (exclude ? ' NOT (' + exclude + ')' : '');
  const watches = items.filter(item => item.watch);
  return <>
    {watches.map(item => <Alert key={item.run.id} item={item} open={() => rerun(item.run)} />)}
    <details className="atlas-tools"><summary>Advanced query & saved searches ({items.length})</summary>
      <div className="tool-grid">{['Required terms', 'Alternatives, comma separated', 'Exact phrase', 'Exclude terms'].map((label,i) =>
        <label className="field" key={label}>{label}<input maxLength={150} value={terms[i]} onChange={e => set(terms.map((v,j) => i === j ? e.target.value : v))} /></label>)}</div>
      <p>{query}</p><p>Enter at least three characters in Required terms. Atlas sends those terms to the provider and filters each returned page by title and abstract on this device.</p>
      <button className="button secondary" disabled={all.length < 3 || /\b(AND|OR|NOT)\b|[*]/.test(all) || query.length > 300} onClick={() => apply(query)}>Use query</button>
      <p>Save a completed search with filters on this device. Alerts rerun the first page with its provider when you open Discover. Unseen records can include older papers. Save again to update the baseline.</p>
      <button className="button" disabled={!current || !!current.error} onClick={() => {
        if (!current) return;
        const match = items.find(i => i.run.provider === current.provider && i.run.userQuery === current.userQuery && JSON.stringify(i.run.filters) === JSON.stringify(current.filters));
        save([{run: current, watch: match?.watch ?? false, seen: [...new Set([...(match?.seen ?? []), ...(current.resultIds ?? [])])].slice(-500)}, ...items.filter(i => i !== match)]);
      }}>Save current search</button>
      {items.map(item => <article key={item.run.id}><strong>{item.run.provider} · {item.run.userQuery}</strong><p>{item.run.filters.join(' · ')}</p>
        <label><input type="checkbox" checked={item.watch} disabled={!item.watch && watches.length >= 3}
          onChange={() => save(items.map(i => i === item ? {...i, watch: !i.watch} : i))} />Check for new papers on opening</label>
        <button className="button secondary" onClick={() => rerun(item.run)}>Run saved search</button> <button className="text-button" onClick={() => save(items.filter(i => i !== item))}>Forget search</button>
      </article>)}
      {error && <p role="alert">{error}</p>}
    </details>
  </>;
}
