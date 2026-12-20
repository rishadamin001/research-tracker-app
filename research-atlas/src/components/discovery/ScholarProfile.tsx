import { useGuided } from '../guided/context';
import type { ScholarRoute } from '../workspace/useAtlasNavigation';
import { searchTerms } from './guided-phrases';
import { researcherBookmark } from '@/lib/scholar-bookmarks';
import { ScholarBookmarkButton, type ScholarBookmarkActions } from './ScholarBookmarkButton';
import {useStudyLabels} from '@/components/guided/studyLabels';
import { ArrowLeft, ExternalLink, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Paper } from '@/lib/model';
import { hasScholarPage, researcherById, scholarPageLimit, scholarPageSize, scholarWorks, uniqueWorks, type Scholar, type ScholarPage, type ScholarWork } from '@/lib/scholars';
import { PaperImpact, PublicationIdentity } from '@/components/shared/publication/RankingControls';
import { PaperPreview } from './PaperPreview';
import { ScholarPortfolio } from './ScholarPortfolio';
import { useScholarTask } from './useScholarTask';
import type { ScholarPaperActions } from './ScholarExplorer';
import { BatchSize } from './InstitutionRank';
import { ScholarPortrait, verifiedScholarIdentity } from './ScholarPortrait';
import { ScholarActivity } from './ScholarActivity';
import { cachedSummary, ScholarQuickPortfolio } from './ScholarQuickPortfolio';

const format = new Intl.NumberFormat();
export const scholarAffiliationNote = 'Researchers are associated with institutions through scholarly publication records. This is not an official staff directory.';

export function ScholarMetrics({ scholar, detailed }: { scholar: Scholar; detailed?: boolean }) {
  const studyLabel=useStudyLabels();
  const {bn}=useGuided();
  const metrics: [string, number | undefined][] = [['Publications', scholar.works], ['Citations', scholar.citations]];
  if (detailed) metrics.push(['H-index', scholar.hIndex]);
  return metrics.some(([, value]) => value != null) ? <div>
    <small className="muted">{studyLabel("Lifetime OpenAlex metrics")}</small>
    <dl className="scholar-metrics">{metrics.map(([label, value]) => value != null && <div key={label}><dt>{bn&&label==='Publications'?'প্রকাশনা':bn&&label==='Citations'?'উদ্ধৃতি':label}</dt><dd>{format.format(value)}</dd></div>)}</dl>
  </div> : null;
}

function yearLabel(years: number[],bn:boolean) {
  if (years.length < 4) return years.join(', ');
  return years[0] + '–' + years.at(-1) + ' · ' + years.length + (bn?'টি বছরের তথ্য':' recorded years');
}

export function ScholarProfile({ id, initial, onBack, task, suggested, ...actions }: ScholarPaperActions & ScholarBookmarkActions & { task?:ScholarRoute['task']; suggested:string; id: string; initial?: Scholar; onBack: () => void }) {
  const studyLabel=useStudyLabels();
  const {bn}=useGuided();
  const identity = useScholarTask<Scholar>();
  const [size,setSize] = useState(scholarPageSize);
  const works = useScholarTask<ScholarPage<ScholarWork>>();
  const [preview, setPreview] = useState<Paper>();
  const heading = useRef<HTMLHeadingElement>(null);
  const nextHeading = useRef<HTMLHeadingElement>(null);
  const [firstAdded, setFirstAdded] = useState('');
  const [tab, setTab] = useState(task?'Publications':'Overview');
  const [title, setTitle] = useState(task==='topic'?suggested:'');
  const [year, setYear] = useState('');
  const [type, setType] = useState('');
  const [quartile, setQuartile] = useState('');
  const [access, setAccess] = useState(false);
  const [order, setOrder] = useState('newest');
  const { run: fetchIdentity, cancel: cancelIdentity } = identity;
  const { run: fetchWorks, cancel: cancelWorks } = works;
  useEffect(() => {
    heading.current?.focus();
    void fetchIdentity(signal => researcherById(id, signal));
    return cancelIdentity;
  }, [id, fetchIdentity, cancelIdentity]);
  useEffect(() => {
    void fetchWorks(signal => scholarWorks(id, 1, signal, undefined, false, size));
    return cancelWorks;
  }, [id, size, fetchWorks, cancelWorks]);
  useEffect(() => { nextHeading.current?.focus(); }, [firstAdded]);

  const scholar = identity.data ?? initial;
  const verified = scholar && verifiedScholarIdentity(scholar);
  const papers = works.data ? uniqueWorks(works.data.records) : [];
  const terms=task==='topic'?searchTerms(title.toLowerCase()):[];
  function titleMatches(value:string){
    const lower=value.toLowerCase();
    if(!terms.length)return lower.includes(title.trim().toLowerCase());
    const words=new Set(lower.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}+-]*/gu));
    return terms.some(term=>words.has(term));
  }
  const visible = papers.filter(({ paper }) => titleMatches(paper.title)
    && (!year || String(paper.year) === year) && (!type || paper.workType === type)
    && (!access || Boolean(paper.oa)) && (!quartile || (paper.journalQuartile?.quartile ?? 'unknown') === quartile));
  if (order === 'citations') visible.sort((a, b) => (b.paper.citedByCount ?? -1) - (a.paper.citedByCount ?? -1));
  const summary = cachedSummary(id);
  function saveActions(paper: Paper) {
    return <>
      <button type="button" className="button secondary small" disabled={actions.inLibrary(paper)} onClick={() => actions.onSaveLibrary(paper)}>
        {actions.inLibrary(paper) ? (bn?'লাইব্রেরিতে আছে':'Saved to Library') : (bn?'লাইব্রেরিতে রাখুন':'Save to Library')}</button>
      <button type="button" className="button secondary small" disabled={actions.inProject(paper) || actions.projectFull}
        onClick={() => { if (!actions.hasProject) setPreview(undefined); actions.onSaveProject(paper); }}><Plus size={15} aria-hidden="true" />
        {actions.inProject(paper) ? (bn?'প্রকল্পে আছে':'Saved to project') : actions.hasProject ? (bn?'প্রকল্পে রাখুন':'Save to project') : (bn?'নতুন প্রকল্পে রাখুন':'Save paper to a new project')}</button>
    </>;
  }
  function loadMore() {
    const previous = works.data;
    if (!previous || !hasScholarPage(previous)) return;
    void works.run(async signal => {
      const next = await scholarWorks(id, previous.page + 1, signal, undefined, false, size);
      const records = uniqueWorks([...previous.records, ...next.records]);
      setFirstAdded(records[uniqueWorks(previous.records).length]?.id ?? '');
      return { ...next, records, skipped: previous.skipped + next.skipped };
    }, true);
  }

  return <div className="scholar-profile">
    <button type="button" className="text-button scholar-back" onClick={onBack}><ArrowLeft size={17} aria-hidden="true" />{studyLabel("Back to scholars")}</button>
    <section className="panel scholar-search scholar-profile-hero" aria-label={bn?'গবেষকের পরিচয়':'Researcher identity'}>
      <div className="scholar-card-title">
        {scholar && <ScholarPortrait key={id} scholar={scholar} />}
        <div><h2 ref={heading} tabIndex={-1}>{scholar?.name ?? (bn?'গবেষকের পরিচিতি':'Researcher profile')}</h2>
          {verified?.position && <p>{verified.position.role} · {verified.position.institution}</p>}
          <p className="scholar-external"><a href={'https://openalex.org/' + id} target="_blank" rel="noreferrer">{studyLabel("OpenAlex record")}</a>
            {scholar?.orcid && <a href={scholar.orcid} target="_blank" rel="noreferrer">ORCID · {scholar.orcid.split('/').at(-1)}</a>}</p>
        </div>
      </div>
      {scholar && <ScholarBookmarkButton item={researcherBookmark(scholar)} actions={actions} />}
      {identity.pending && <p role="status">{bn?'গবেষকের তথ্য আসছে…':'Loading researcher details…'}</p>}
      {identity.error && <p role="alert">{identity.error} <button type="button" className="text-button" onClick={() => void fetchIdentity(signal => researcherById(id, signal), true)}>{studyLabel("Retry profile")}</button></p>}
    </section>
    <div className="scholar-modes scholar-profile-nav" role="group" aria-label={bn?'গবেষকের প্রোফাইলের বিভাগ':'Researcher profile views'}>
      {['Overview', 'Publications', 'Metrics', 'Profiles & IDs'].map(view => <button key={view} type="button" className="button secondary" aria-pressed={tab === view} onClick={() => setTab(view)}>{bn?view==='Overview'?'পরিচিতি':view==='Publications'?'প্রকাশনা':view==='Metrics'?'পরিসংখ্যান':'প্রোফাইল ও আইডি':view}</button>)}
    </div>
    {tab === 'Overview' && <section className="panel scholar-search" aria-label={bn?'গবেষকের পরিচিতি':'Researcher overview'}>
      {scholar && <>
        <ScholarMetrics scholar={scholar} detailed />
        <div><h3>{studyLabel("Publication-derived affiliations")}</h3>
          {scholar.affiliations.length ? <ul className="scholar-affiliations">{scholar.affiliations.slice(0, 3).map(item =>
            <li key={item.openAlex}>{item.name}{item.years.length > 0 && <small className="muted"> · {yearLabel(item.years,bn)}</small>}</li>)}</ul> : <p className="muted">{bn?'OpenAlex-এ এই গবেষকের প্রতিষ্ঠানের তথ্য নেই।':'OpenAlex has no affiliations for this record.'}</p>}
          <p className="muted">{bn?'গবেষণাপত্রে দেওয়া তথ্য থেকে প্রতিষ্ঠানের নাম নেওয়া হয়েছে। এটি কর্মীদের তালিকা নয়।':scholarAffiliationNote}</p>
          {scholar.affiliations.length > 3 && <details><summary>{bn?'আরও প্রতিষ্ঠান':'More affiliations'}</summary><ul>{scholar.affiliations.slice(3).map(item =>
            <li key={item.openAlex}>{item.name}{item.years.length > 0 && <small className="muted"> · {yearLabel(item.years,bn)}</small>}</li>)}</ul></details>}
        </div>
        {scholar.topics.length > 0 && <div><h3>{bn?'গবেষণার বিষয়':'Research topics'}</h3><p className="scholar-topics">{scholar.topics.slice(0, 6).map(topic => <span className="tag" key={topic.id}>{topic.name}</span>)}</p></div>}
      </>}
      {summary && <ScholarQuickPortfolio summary={summary} pending={false} name={scholar?.name ?? ''} analyze={() => setTab('Metrics')} />}
      {papers.length > 0 && <div className="scholar-selected-publications"><h3>{bn?'সাম্প্রতিক প্রকাশনা':'Recent publications'}</h3>
        <ul>{papers.slice(0, 3).map(({ id, paper }) => <li key={id}><button className="text-button" type="button" onClick={() => setPreview(paper)}>{paper.title}</button></li>)}</ul>
        <button type="button" className="button secondary" onClick={() => setTab('Publications')}>{studyLabel("Browse publications")}</button></div>}
    </section>}
    <div hidden={tab !== 'Metrics'} className="scholar-metric-view">
      <ScholarPortfolio author={id} />
      {scholar?.activity?.length ? <ScholarActivity activity={scholar.activity} /> : null}
    </div>
    {tab === 'Profiles & IDs' && <section className="panel scholar-search" aria-label={bn?'প্রোফাইল ও আইডি':'Profiles & IDs'}>
      <h2>{bn?'প্রোফাইল ও আইডি':'Profiles & IDs'}</h2>
      <ul className="scholar-link-list">
        <li><a href={'https://openalex.org/' + id} target="_blank" rel="noreferrer">OpenAlex · {id} <ExternalLink size={14} /></a><small>{studyLabel("OpenAlex researcher record")}</small></li>
        {scholar?.orcid && <li><a href={scholar.orcid} target="_blank" rel="noreferrer">ORCID <ExternalLink size={14} /></a><small>{studyLabel("Identifier supplied by OpenAlex")}</small></li>}
        {verified && <>
          {verified.position && <li><a href={verified.position.source} target="_blank" rel="noreferrer">{studyLabel("Official university profile")} <ExternalLink size={14} /></a>
            <small>{verified.position.role} · {verified.position.department} · checked {verified.verifiedAt}</small></li>}
          {verified.scopus && <li><a href={verified.scopus} target="_blank" rel="noreferrer">{studyLabel("Scopus author profile")} <ExternalLink size={14} /></a><small>{studyLabel("Matched via Wikidata and ORCID")}</small></li>}
          <li><a href={verified.wikidata} target="_blank" rel="noreferrer">{studyLabel("Wikidata identity match")}</a>
            <small><a href={verified.source} target="_blank" rel="noreferrer">Portrait by {verified.attribution}</a> · <a href={verified.license} target="_blank" rel="noreferrer">{verified.licenseName}</a></small></li>
        </>}
        {scholar && <>
          <li><a href={'https://scholar.google.com/scholar?' + new URLSearchParams({ q: 'author:"' + scholar.name + '"' })} target="_blank" rel="noreferrer">{studyLabel("Search Google Scholar")} <ExternalLink size={14} /></a><small>{studyLabel("Search by name")}</small></li>
          <li><a href={'https://www.researchgate.net/search/researcher?' + new URLSearchParams({ query: scholar.name })} target="_blank" rel="noreferrer">{studyLabel("Search ResearchGate")} <ExternalLink size={14} /></a><small>{studyLabel("Search by name")}</small></li>
        </>}
      </ul>
    </section>}
    {tab === 'Publications' && <section className="scholar-list" aria-label={bn?'গবেষকের প্রকাশনা':'Researcher publications'}>
      <h2>{studyLabel("Publications")}</h2>
      {task==='topic' && <p>{bn?'এ পর্যন্ত পাওয়া শিরোনামে আপনার দেওয়া যেকোনো শব্দ খুঁজি। শব্দ বদলান বা সব ফল দেখতে মুছে দিন।':'Matches any keyword in loaded titles only. Edit the words or clear them to see all loaded papers.'}</p>}
      {papers.length > 0 && <div className="scholar-publication-filters">
        <BatchSize label="Publications" value={size} change={setSize}/><label>{studyLabel("Search loaded titles")}<input type="search" value={title} onChange={event => setTitle(event.target.value)} /></label>
        <label>{studyLabel("Year")}<select value={year} onChange={event => setYear(event.target.value)}><option value="">{studyLabel("All years")}</option>
          {[...new Set(papers.flatMap(({ paper }) => paper.year ? [paper.year] : []))].sort((a,b) => b-a).map(value => <option key={value}>{value}</option>)}</select></label>
        <label>{studyLabel("Type")}<select value={type} onChange={event => setType(event.target.value)}><option value="">{studyLabel("All types")}</option>
          {[...new Set(papers.flatMap(({ paper }) => paper.workType ? [paper.workType] : []))].sort().map(value => <option key={value}>{value}</option>)}</select></label>
        <label>{bn?'POSI কোয়ার্টাইল':'POSI quartile'}<select value={quartile} onChange={event => setQuartile(event.target.value)}><option value="">{studyLabel("All quartiles")}</option>
          {['Q1', 'Q2', 'Q3', 'Q4', 'unknown'].map(value => <option key={value} value={value}>{value === 'unknown' ? (bn?'অজানা':'Unknown') : 'C-' + value}</option>)}</select></label>
        <label>{studyLabel("Sort loaded papers")}<select value={order} onChange={event => setOrder(event.target.value)}><option value="newest">{studyLabel("Newest first")}</option><option value="citations">{studyLabel("Citations")}</option></select></label>
        <label className="scholar-checkbox"><input type="checkbox" checked={access} onChange={event => setAccess(event.target.checked)} />{studyLabel("Open-access links")}</label>
      </div>}
      {works.pending && <p role="status">{bn?'প্রকাশনা আসছে…':'Loading publications…'}</p>}
      {works.error && <p role="alert">{works.error}
        {!works.data && <button type="button" className="text-button" onClick={() => void fetchWorks(signal => scholarWorks(id, 1, signal, undefined, false, size))}>{studyLabel("Retry publications")}</button>}
      </p>}
      {works.data && <p role="status">{bn?(papers.length?papers.length+'টি প্রকাশনার মধ্যে '+visible.length+'টি দেখানো হচ্ছে':'প্রকাশনা পাওয়া যায়নি।'):papers.length ? visible.length + ' of ' + papers.length + ' loaded publications shown' : 'No readable publications found.'}
        {works.data.skipped > 0 && (bn?' উৎসের কিছু তথ্য পড়া যায়নি।':' Some provider records could not be read.')}</p>}
      <ul className="scholar-results">{visible.map(({ paper, id: workId }) => <li className="panel scholar-paper" key={workId}>
        <div className="scholar-publication-label">
        <h3 tabIndex={-1} ref={firstAdded === workId ? nextHeading : undefined}>{paper.title}</h3>
        <p className="muted">{[paper.year, paper.authors].filter(Boolean).join(' · ')}</p>
        <PublicationIdentity title={paper.journal} publisher={paper.publisher} type={paper.venueType} />
        </div>
        <PaperImpact paper={paper} compact />
        <div className="search-save-actions">
          <button type="button" className="text-button" aria-haspopup="dialog" onClick={() => setPreview(paper)}>{studyLabel("Preview paper")}</button>
          {saveActions(paper)}
        </div>
      </li>)}</ul>
      {works.data && hasScholarPage(works.data) && <button type="button" className="button secondary" disabled={works.pending} onClick={loadMore}>{studyLabel("Load more publications")}</button>}
      {works.data?.page === scholarPageLimit && <p className="muted">Atlas stopped at {scholarPageLimit * size} provider records. See the OpenAlex profile for more publications.</p>}
      {actions.projectFull && <p className="muted">{bn?'প্রকল্পে আর লেখা যোগ করা যাবে না। লাইব্রেরিতে রাখতে পারেন।':'This project has reached its source limit. You can still save papers to your Library.'}</p>}
    </section>}
    {preview && <PaperPreview paper={preview} onClose={() => setPreview(undefined)} actions={<div className="button-row">{saveActions(preview)}</div>} />}
  </div>;
}
