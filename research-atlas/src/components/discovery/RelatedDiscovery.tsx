'use client';
import {useGuided} from '../guided/context';
import {searchTerms} from './guided-phrases';
import {useStudyLabels} from '@/components/guided/studyLabels';

import { useEffect, useRef, useState } from 'react';
import { addPaper, type Paper, type Project } from '@/lib/model';
import { relatedPapers } from '@/lib/providers';
import { orderPapers } from '@/lib/ranking';
import { PaperImpact, PublicationIdentity } from '@/components/shared/publication/RankingControls';
import type { EvidenceWorkspaceProps } from '@/components/evidence/evidence-workspace-types';
import { DiscoverySourceLinks } from './DiscoverySourceLinks';

export function RelatedDiscovery({ paper, project, update, notify, guided = false, onFindPapers }: { guided?: boolean; onFindPapers?: () => void; paper: Paper; project?: Project; update?: EvidenceWorkspaceProps['update']; notify: EvidenceWorkspaceProps['notify'] }) {
  const studyLabel=useStudyLabels();
  const {bn}=useGuided();
  const [expanded,setExpanded]=useState(false);
  const [query,setQuery]=useState<string>();
  const [papers, setPapers] = useState<Paper[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{en:string;bn:string}>();
  const [relation, setRelation] = useState<'references'|'citations'>();
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const hasId=/^https:\/\/openalex\.org\/W\d+$/.test(paper.id);
  if (!hasId && !guided) return null;
  const terms=expanded?searchTerms(paper.title):[];
  const overlap=new Set(terms.map(term=>term.toLowerCase()));
  const nearby=guided && expanded ? project?.papers.flatMap(item=>{
    if(item.id===paper.id || (item.doi && item.doi===paper.doi))return [];
    const shared=searchTerms(item.title).filter(word=>overlap.has(word.toLowerCase()));
    return shared.length>=2?[{item,shared}]:[];
  }).slice(0,4):undefined;
  const words=query ?? terms.join(' ').slice(0,150);
  async function explore(kind: 'references' | 'citations') {
    controller.current?.abort();
    const request = new AbortController(); controller.current = request;
    setBusy(true); setMessage(undefined);
    try {
      const found = await relatedPapers(paper, kind, request.signal);
      if (controller.current !== request || request.signal.aborted) return;
      setPapers(orderPapers(found, 'quartile'));
      setRelation(kind);
      setMessage({bn:found.length?found.length+'টি গবেষণাপত্র পাওয়া গেছে।':'উদ্ধৃতি পাওয়া যায়নি। অন্য সম্পর্কিত গবেষণা থাকতে পারে।',en:found.length ? `Showing ${found.length} records checked ${new Date().toLocaleString()}.` : 'No matching citation records returned. This does not establish that no related research exists.'});
    } catch (failure) { if (!request.signal.aborted) setMessage({bn:'উদ্ধৃতি আনা যায়নি। সংযোগ পরীক্ষা করে পরে আবার চেষ্টা করুন।',en:failure instanceof Error ? failure.message : 'Citation discovery could not be loaded.'}); }
    finally { if (controller.current === request) { setBusy(false); controller.current = null; } }
  }
  return <details className={guided?'guided-related':undefined} onToggle={guided ? e=>setExpanded(e.currentTarget.open) : undefined}>
    <summary>{guided?(bn?'সম্পর্কিত গবেষণা খুঁজুন':'Find related research'):studyLabel("Explore related papers")}</summary>
    {guided && nearby && nearby.length>0 && <>
      <h4>{bn?'একই শব্দ আছে এমন প্রকল্পের লেখা':'Similar titles in this project'}</h4>
      <ul>{nearby.map(({item,shared},i)=><li key={i}><strong>{item.title}</strong>
        <p>{bn?'শিরোনামে মিল':'Shared words'} · {shared.join(', ')}</p>
        <DiscoverySourceLinks paper={item} />
      </li>)}</ul>
    </>}
    {!hasId && <p>{bn?'OpenAlex পরিচিতি নেই, তাই উদ্ধৃতির যোগসূত্র দেখানো যাচ্ছে না। শিরোনামের শব্দ দিয়ে খুঁজে দেখুন।':'No OpenAlex work ID is available for citation links. Try searching words from the title.'}</p>}
    {guided && onFindPapers && expanded && <form className="button-row" onSubmit={event=>{
      event.preventDefault();
      if(words.trim().length<3)return;
      onFindPapers();
      window.location.hash='paper-search?'+new URLSearchParams({topic:words.trim()});
    }}>
      <label className="field"><span>{bn?'OpenAlex-এ খোঁজার শব্দ':'Keywords to send to OpenAlex'}</span><input required minLength={3} maxLength={300} value={words} onChange={e=>setQuery(e.target.value)} /></label>
      <button className="button secondary" type="submit" disabled={words.trim().length<3}>{bn?'একই বিষয়ে খুঁজুন':'Search related topics'}</button>
    </form>}
    {hasId && <>
    {guided?<p>{bn?'OpenAlex-এ এই লেখার আইডি বা সর্বোচ্চ ২০টি তথ্যসূত্রের আইডি পাঠানো হবে। এগুলো কয়েকটি সম্ভাব্য সূত্র। প্রমাণ হিসেবে ব্যবহারের আগে পড়ে দেখুন।':'Send this work ID or up to 20 reference IDs to OpenAlex. This list may be incomplete. Read the papers before using them.'}</p>:
    <p>Search beyond the saved-library map. Clicking sends this OpenAlex work ID or up to 20 reference IDs to OpenAlex. Results are discovery suggestions; read and screen them before using them as evidence.</p>}
    {project && update && <p className="muted">{bn?'যে প্রকল্পে লেখা রাখবেন':'Related papers you save here go to'} <strong>{project.title}</strong>.</p>}
    <div className="button-row"><button type="button" className="button secondary small" disabled={busy || !paper.referenceIds?.length} onClick={() => void explore('references')}>{studyLabel("Find references")}</button><button type="button" className="button secondary small" disabled={busy} onClick={() => void explore('citations')}>{studyLabel("Find citing papers")}</button></div>
    {busy && <p role="status">{bn?'উদ্ধৃতির তথ্য আসছে…':'Loading citation links…'}</p>}
    {message && <p role="status">{bn?message.bn:message.en}</p>}
    {relation && <h4>{relation==='references'?(bn?'এই লেখায় যেসব কাজের উল্লেখ আছে':'References from this paper'):(bn?'যেসব লেখায় এই গবেষণার উল্লেখ আছে':'Papers citing this paper')}</h4>}
    {papers.map(item => <section className="audit" key={item.id}><h5>{item.title}</h5><PublicationIdentity title={item.journal} publisher={item.publisher} type={item.venueType} /><PaperImpact paper={item} /><DiscoverySourceLinks paper={item} />{project && update && <button type="button" className="button secondary small" disabled={project.papers.length >= 2000 || project.papers.some(saved => saved.id === item.id || !!saved.doi && saved.doi === item.doi)} onClick={() => { const next = addPaper(project, item); update({ papers: next.papers }); if(!guided)notify('Related source saved. Screen it before treating it as evidence.'); }}>{studyLabel("Save related paper")}</button>}</section>)}
    </>}
  </details>;
}
