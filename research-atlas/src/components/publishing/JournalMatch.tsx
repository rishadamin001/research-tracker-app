import { useGuided } from '../guided/context';
import { publishingCopy } from './publish-copy';
import { useEffect, useRef, useState } from 'react';
import type { Project } from '@/lib/model';
import { fetchJournalIdentity, journalSuggestions, suggestionCandidate, type JournalIdentity, type JournalSuggestion } from '@/lib/journal-match';
import { continuePublicationSearch, runPublicationSearch } from '@/lib/search-publications';
import type { SearchRun } from '@/lib/search-provenance';
import { External } from '@/components/shared/External';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { JournalFee, PublicationIdentity, QuartileBadge } from '@/components/shared/publication/RankingControls';
import { JournalMatchSetup, type MatchStart } from './JournalMatchSetup';
import './journal-match.css';

import { JournalCatalogue } from './JournalCatalogue';
type MatchResult = { examined:number; limit:number; run: SearchRun; suggestions: JournalSuggestion[] };

export function JournalMatch({ project, update, onProjects, start, catalogue }: { project?: Project; update: (patch: Partial<Project>) => void; onProjects?: () => void; catalogue?:boolean; start?: MatchStart }) {
  const {bn, help} = useGuided();
  const t = publishingCopy(bn);
  const [draft, setDraft] = useState(project?.journalMatchDraft ?? { title: '', abstract: '', keywords: '', query: '' });
  const [detail,setDetail]=useState<JournalSuggestion>();
  const [result, setResult] = useState<MatchResult>();
  const [identities, setIdentities] = useState<Record<string, JournalIdentity>>({});
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState('');
  const request = useRef<AbortController | null>(null);
  const identityRequests = useRef(new Map<string, AbortController>());
  const suggestions = result?.suggestions ?? [];
  const [limit,setLimit] = useState(20);
  const [page,setPage] = useState(0);
  const [compare,setCompare] = useState<string[]>([]);
  const [filters,setFilters] = useState<Record<string,string>>({});
  const facets = {
    'Supporting papers':['Multiple','One'], POSI:['Q1','Q2','Q3','Q4','Unknown'],
    'Open access':['Yes','No','Unknown'], DOAJ:['Yes','No','Unknown'], Fees:['Listed','Zero','Unknown'],
    Identity:['Checked','Unchecked'], Publisher:[...new Set(suggestions.map(item=>identities[item.key]?.publisher || item.publisher || 'Unknown'))].sort(),
  };
  function matches(item:JournalSuggestion) {
    const record=identities[item.key], fee=record?.fee ?? item.papers[0].paper.journalFee;
    const flag=(value?:boolean)=>value==null?'Unknown':value?'Yes':'No';
    const values:Record<string,string>={
      'Supporting papers':item.papers.length>1?'Multiple':'One', POSI:item.papers[0].paper.journalQuartile?.quartile ?? 'Unknown',
      'Open access':flag(record?.isOa), DOAJ:flag(record?.inDoaj), Fees:fee ? fee.amount?'Listed':'Zero':'Unknown',
      Identity:record?'Checked':'Unchecked', Publisher:record?.publisher || item.publisher || 'Unknown',
    };
    return Object.entries(filters).every(([key,value])=>!value || values[key]===value);
  }
  const filtered=suggestions.filter(matches), offset=Math.min(page, Math.max(0,Math.ceil(filtered.length/10)-1))*10;
  const retrievedAt = result && (result.run.pages[0]?.retrievedAt ?? result.run.completedAt);
  useEffect(() => { const identities = identityRequests.current; return () => { request.current?.abort(); identities.forEach(controller => controller.abort()); }; }, []);
  function edit(patch: Partial<typeof draft>) { const next = { ...draft, ...patch }; setDraft(next); if (project) update({ journalMatchDraft: next }); }
  async function search() {
    request.current?.abort(); const controller = new AbortController(); request.current = controller;
    identityRequests.current.forEach(request => request.abort()); identityRequests.current.clear();
    setBusy(true); setNotice('');
    try {
      let batch = await runPublicationSearch('OpenAlex', draft.query.trim(), '', false, controller.signal, { sourceType: 'journal', journalBatch:limit===200?40:undefined });
      controller.signal.throwIfAborted();
      setFilters({}); setPage(0); setIdentities({}); setCompare([]);
      const papers = [];
      for (;;) {
        controller.signal.throwIfAborted();
        papers.push(...batch.papers);
        const run = batch.run;
        const suggestions = journalSuggestions(papers, run);
        setResult({ run, suggestions, examined:papers.length, limit });
        if (papers.length >= limit || !run.nextPage) {
          setNotice(suggestions.length ? '' : t('No candidate journals found for this search.'));
          break;
        }
        batch = await continuePublicationSearch(run, controller.signal);
      }
    } catch (error) { if (!controller.signal.aborted) setNotice(bn?'OpenAlex থেকে তথ্য আসেনি। আবার চেষ্টা করুন।':error instanceof Error ? error.message : 'Search unavailable. Try again.'); }
    finally { if (request.current === controller) { request.current = null; setBusy(false); } }
  }
  async function identify(item: JournalSuggestion) {
    identityRequests.current.get(item.key)?.abort(); const controller = new AbortController(); identityRequests.current.set(item.key, controller);
    try { const identity = await fetchJournalIdentity(item.issns[0], controller.signal); if (!controller.signal.aborted) setIdentities(previous => ({ ...previous, [item.key]: identity })); }
    catch (error) { if (!controller.signal.aborted) setNotice(bn?'OpenAlex থেকে তথ্য আসেনি। আবার চেষ্টা করুন।':error instanceof Error ? error.message : 'Identity lookup unavailable.'); }
    finally { if (identityRequests.current.get(item.key) === controller) identityRequests.current.delete(item.key); }
  }
  function save(item: JournalSuggestion) {
    if (!project) { onProjects?.(); return; }
    if (project.journalCandidates.length >= 100) { setNotice(t('Your shortlist is full. Remove an older candidate first.')); return; }
    if (project.journalCandidates.some(candidate => candidate.title === item.title && candidate.matchEvidence?.query === item.run.userQuery)) { setNotice(t('This suggestion is already in your shortlist.')); return; }
    update({ journalCandidates: [...project.journalCandidates, suggestionCandidate(item, identities[item.key])] }); setNotice(t('Saved with supporting articles and search provenance. Complete the venue checks in your shortlist.'));
  }
  return <section aria-labelledby="journal-match-heading">
    <div className="panel"><h2 id="journal-match-heading">{t("Journal Match")}</h2>
      <div className="button-row"><label>{t("Search depth")}<select disabled={busy} value={limit} onChange={e=>setLimit(Number(e.target.value))}>
        <option value={20}>{t("Quick · 20 articles")}</option><option value={100}>{t("Expanded · 100 articles")}</option><option value={200}>{t("Deep · 200 articles")}</option>
      </select></label>
      {busy && <button className="button secondary" onClick={()=>{request.current?.abort();setNotice(t('Stopped. Completed pages remain available.'));}}>{t("Stop search")}</button>}</div>
      <JournalMatchSetup project={project} draft={draft} start={start} edit={edit} busy={busy} search={() => void search()} />
      <details><summary>{t("How matching works")}</summary><p>{bn||help?<span lang="bn">একই বিষয়ে লেখা প্রকাশ করে এমন জার্নাল খুঁজি। পাণ্ডুলিপি এখানেই থাকে। অনুসন্ধানের শব্দ OpenAlex-এ যায়। বিষয়, ফি ও সূচি যাচাই করুন। প্রকাশ নিশ্চিত নয়।</span>:<>Atlas looks for journals with related articles. Manuscript details stay on this device. Review the query before sending it to OpenAlex. Check journal quality, indexing and fit separately. Acceptance is never guaranteed.</>}</p></details>
    </div>
    <JournalCatalogue expanded={catalogue} subject={value=>edit({query:value})}/>
    {notice && <p className="notice" role="status">{notice}</p>}
    {result && retrievedAt && <section className="panel" aria-labelledby="journal-match-run-heading">
      <h3 id="journal-match-run-heading">{t("Last completed OpenAlex search")}</h3>
      <p role="status">{bn?<>সীমা {result.limit} · দেখা হয়েছে {result.examined} · স্বতন্ত্র লেখা {suggestions.reduce((n,s)=>n+s.papers.length,0)} · জার্নাল {suggestions.length} · দেখানো হচ্ছে {filtered.slice(offset,offset+10).length}{result.run.resultCountReported!=null && <> · মোট মিল {result.run.resultCountReported}</>}</>:<>Examined {result.examined} of up to {result.limit} requested records · {suggestions.reduce((n,s)=>n+s.papers.length,0)} unique eligible papers · {suggestions.length} candidate journals · {filtered.slice(offset,offset+10).length} displayed{result.run.resultCountReported!=null && ' · '+result.run.resultCountReported+' provider matches'}</>}</p>
      <p className="journal-match-query">{t("Query sent")} · “{result.run.executedQuery}”</p>
      <p>{t("Applied filters")} · {result.run.filters.map(filter => filter === 'primary_location.source.type:journal' ? t('Primary journal source') : filter).join(', ') || t('None')}</p>
      <p>{t("Retrieved")} <time dateTime={retrievedAt}>{new Date(retrievedAt).toLocaleString()}</time></p>
    </section>}
    {suggestions.length > 0 && <p>{bn?"লেখার সংখ্যা ও প্রাসঙ্গিকতা অনুযায়ী সাজানো। কোয়ার্টাইল দিয়ে বিষয়ের মিল বোঝা যায় না। পরিচয় ও DOAJ যাচাই করুন।":<>Ordered by the number and relevance positions of related articles in this search. Quartiles are a separate journal measure, not proof of fit. Check identities for journal access and DOAJ status.</>}</p>}
    {detail && <AtlasDialog title={t("Journal details")} sheet onClose={()=>setDetail(undefined)}><h3>{detail.title}</h3><p>{identities[detail.key]?.publisher ?? detail.publisher ?? t('Publisher unconfirmed')}</p><p>ISSN {detail.issns.join(', ') || t('unavailable')}</p><JournalFee fee={identities[detail.key]?.fee}/><p>{identities[detail.key] ? (bn?'যাচাই হয়েছে ':'Identity checked ')+new Date(identities[detail.key].checkedAt).toLocaleDateString() : t('Journal identity has not been checked in this session.')}</p>{identities[detail.key]?.homepage && <External href={identities[detail.key].homepage!}>{t("Official journal website")}</External>}<h4>{t("Related articles")}</h4><ul>{detail.papers.map(({paper})=><li key={paper.id}><External href={paper.url}>{paper.title}</External></li>)}</ul></AtlasDialog>}
    {!!suggestions.length && <details className="panel"><summary>{t("Filter journals")} · {filtered.length}{bn?'টি মিল':' matches'}</summary><div className="button-row">
      {Object.entries(facets).map(([key,options])=><label key={key}>{t(key)}<select value={filters[key]??''} onChange={e=>{setFilters({...filters,[key]:e.target.value});setPage(0);}}>
        <option value="">{t("All")}</option>{options.map(value=><option key={value} value={value}>{key==='Publisher'&&value!=='Unknown'?value:t(value)}</option>)}</select></label>)}
    </div></details>}
    {!!compare.length && <section className="panel"><h3>{t("Compare journals")}</h3>{suggestions.filter(item=>compare.includes(item.key)).map(item=><p key={item.key}><strong>{item.title}</strong> · {item.papers.length}{bn?'টি লেখা':' papers'} · {item.papers[0].paper.journalQuartile?.quartile ?? t('Unranked')} · {identities[item.key]?.publisher ?? item.publisher ?? t('Unknown publisher')} <JournalFee fee={identities[item.key]?.fee ?? item.papers[0].paper.journalFee}/></p>)}<button className="text-button" onClick={()=>setCompare([])}>{t("Clear comparison")}</button></section>}
    {filtered.length>10 && <div className="button-row"><button className="button secondary" disabled={!offset} onClick={()=>setPage(offset/10-1)}>{t("Previous journals")}</button>
      {offset+1}–{Math.min(offset+10,filtered.length)}{bn?' / ':' of '}{filtered.length}
      <button className="button secondary" disabled={offset+10>=filtered.length} onClick={()=>setPage(offset/10+1)}>{t("Next journals")}</button></div>}
    {filtered.slice(offset, offset+10).map(item => { const identity = identities[item.key]; return <article className="panel" key={item.key}>
      <label style={{display:"flex",alignItems:"center",gap:8}}><input style={{width:"auto"}} type="checkbox" checked={compare.includes(item.key)} disabled={!compare.includes(item.key)&&compare.length>=3} onChange={e=>setCompare(e.target.checked?[...compare,item.key]:compare.filter(key=>key!==item.key))}/> {t('Compare')}</label>
      <PublicationIdentity title={item.title} publisher={identity?.publisher ?? item.publisher} type="journal" />
      <QuartileBadge value={item.papers[0].paper.journalQuartile} /><JournalFee fee={identity?.fee ?? item.papers[0].paper.journalFee} />
      <p>{item.papers.length}{bn?'টি লেখা · মিলেছে ':<> related article{item.papers.length === 1 ? '' : 's'} · Matched by </>}{t(item.identityBasis)} · ISSN: {item.issns.join(', ') || t('not supplied')}</p>
      <details><summary>{t("Inspect supporting articles")}</summary><ol>{item.papers.map(({ paper, position }) => <li key={paper.id}><External href={paper.url}>{paper.title}</External> · {paper.year ?? t('Year unknown')} · {t('Search position')} {position}</li>)}</ol></details>
      {item.issns.length > 0 && <button className="button secondary" onClick={() => void identify(item)}>{t("Check journal identity & listed fees")}</button>}
      {identity && <p>{bn?'OpenAlex যাচাই ':'OpenAlex identity checked '}{new Date(identity.checkedAt).toLocaleDateString()}. {identity.homepage && <External href={identity.homepage}>{t("Journal website")}</External>} {bn?'DOAJ তালিকায়': 'Provider-reported DOAJ listing'} · {identity.inDoaj == null ? t('Unknown') : identity.inDoaj ? t('Yes') : t('No')}. {bn?'নিজে সূচি যাচাই করুন।':'Verify current indexing independently.'}</p>}
      <div className="button-row"><button type="button" className="text-button" aria-haspopup="dialog" onClick={()=>setDetail(item)}>{t("Journal details")}</button>
      <button className="button" onClick={() => save(item)}>{project ? t('Save to journal shortlist') : t('Choose a project to save')}</button></div>
    </article>; })}
  </section>;
}
