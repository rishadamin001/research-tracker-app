import {useStudyLabels} from '@/components/guided/studyLabels';
import { useEffect, useState } from 'react';
import { Bookmark } from 'lucide-react';
import { z } from 'zod';
import { searchRunSchema, type SearchRun } from '@/lib/search-provenance';
import { searchOptionsFromRun } from '@/lib/search-options';
import { runPublicationSearch, searchOpenAccess, searchYear } from '@/lib/search-publications';
import { useDeviceSetting } from '../shared/useDeviceSetting';
import { AtlasDialog } from '../shared/AtlasDialog';

const saved = z.array(z.object({ run: searchRunSchema, watch: z.boolean(), seen: z.array(z.string()).max(500) })).max(15);
type Watch = z.infer<typeof saved>[number];
const useSavedSearches = (projectId?: string) => useDeviceSetting('atlas-radar:' + (projectId ?? 'guest'), saved, []);

function Alert({ item }: { item: Watch }) {
  const studyLabel=useStudyLabels();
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
  return <><p role="status">{status}</p>
    <button type="button" className="text-button" onClick={() => { report('Checking first page…'); repeat(n => n+1); }}>{studyLabel("Check again")}</button></>;
}

export function SaveSearchButton({ projectId, current, notify }: {
  projectId?: string; current: SearchRun; notify: (message: string) => void;
}) {
  const studyLabel=useStudyLabels();
  const [items, save, error] = useSavedSearches(projectId);
  return <><button type="button" className="button secondary small" disabled={!!current.error} onClick={() => {
    const match = items.find(i => i.run.provider === current.provider && i.run.userQuery === current.userQuery && JSON.stringify(i.run.filters) === JSON.stringify(current.filters));
    const entry = { run: current, watch: match?.watch ?? false, seen: [...new Set([...(match?.seen ?? []), ...(current.resultIds ?? [])])].slice(-500) };
    const remaining = items.filter(item => item !== match);
    if (remaining.length >= 15) {
      notify('Saved searches is full. Forget a search in Search history before saving another.');
      return;
    }
    if (save([entry, ...remaining])) notify('Search saved. Manage it in Search history.');
  }}>{studyLabel("Save current search")}</button>{error && <p role="alert">{error}</p>}</>;
}

export function SearchRadar({ projectId, rerun }: { projectId?: string; rerun: (run: SearchRun) => void }) {
  const studyLabel=useStudyLabels();
  const [items, save, error] = useSavedSearches(projectId);
  const [open, setOpen] = useState(false);
  const watches = items.filter(item => item.watch);
  return <>
    <button type="button" className="button secondary small" aria-haspopup="dialog" onClick={() => setOpen(true)}>
      <Bookmark size={16} aria-hidden="true" />Saved searches ({items.length})
    </button>
    {open && <AtlasDialog title="Saved searches" sheet onClose={() => setOpen(false)}>
      {items.length ? <p className="muted">Watched searches check their first page while this window is open. Results you haven’t seen may include older papers.</p>
        : <p>Run a paper search and choose Save current search to add it here.</p>}
      {items.map(item => <article className="audit" key={item.run.id}>
        <strong>{item.run.provider} · {item.run.userQuery}</strong>
        {item.run.filters.length > 0 && <p>{item.run.filters.join(' · ')}</p>}
        <label className="checkbox"><input type="checkbox" checked={item.watch} disabled={!item.watch && watches.length >= 3}
          onChange={() => save(items.map(i => i === item ? {...i, watch: !i.watch} : i))} />{studyLabel("Watch for unseen papers")}</label>
        {item.watch && <Alert item={item} />}
        <div className="button-row">
          <button type="button" className="button secondary small" onClick={() => { setOpen(false); rerun(item.run); }}>{studyLabel("Run saved search")}</button>
          <button type="button" className="text-button" onClick={() => save(items.filter(i => i !== item))}>{studyLabel("Forget search")}</button>
        </div>
      </article>)}
      {error && <p role="alert">{error}</p>}
    </AtlasDialog>}
  </>;
}
