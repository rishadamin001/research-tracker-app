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
  const metrics: [string, number | undefined][] = [['Publications', scholar.works], ['Citations', scholar.citations]];
  if (detailed) metrics.push(['H-index', scholar.hIndex]);
  return metrics.some(([, value]) => value != null) ? <div>
    <small className="muted">{studyLabel("Lifetime OpenAlex metrics")}</small>
    <dl className="scholar-metrics">{metrics.map(([label, value]) => value != null && <div key={label}><dt>{label}</dt><dd>{format.format(value)}</dd></div>)}</dl>
  </div> : null;
}

function yearLabel(years: number[]) {
  if (years.length < 4) return years.join(', ');
  return years[0] + '–' + years.at(-1) + ' · ' + years.length + ' recorded years';
}

export function ScholarProfile({ id, initial, onBack, ...actions }: ScholarPaperActions & ScholarBookmarkActions & { id: string; initial?: Scholar; onBack: () => void }) {
  const studyLabel=useStudyLabels();
  const identity = useScholarTask<Scholar>();
  const [size,setSize] = useState(scholarPageSize);
  const works = useScholarTask<ScholarPage<ScholarWork>>();
  const [preview, setPreview] = useState<Paper>();
  const heading = useRef<HTMLHeadingElement>(null);
  const nextHeading = useRef<HTMLHeadingElement>(null);
  const [firstAdded, setFirstAdded] = useState('');
  const [tab, setTab] = useState('Overview');
  const [title, setTitle] = useState('');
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
  const visible = papers.filter(({ paper }) => paper.title.toLowerCase().includes(title.trim().toLowerCase())
    && (!year || String(paper.year) === year) && (!type || paper.workType === type)
    && (!access || Boolean(paper.oa)) && (!quartile || (paper.journalQuartile?.quartile ?? 'unknown') === quartile));
  if (order === 'citations') visible.sort((a, b) => (b.paper.citedByCount ?? -1) - (a.paper.citedByCount ?? -1));
  const summary = cachedSummary(id);
  function saveActions(paper: Paper) {
    return <>
      <button type="button" className="button secondary small" disabled={actions.inLibrary(paper)} onClick={() => actions.onSaveLibrary(paper)}>
        {actions.inLibrary(paper) ? 'Saved to Library' : 'Save to Library'}</button>
      <button type="button" className="button secondary small" disabled={actions.inProject(paper) || actions.projectFull}
        onClick={() => { if (!actions.hasProject) setPreview(undefined); actions.onSaveProject(paper); }}><Plus size={15} aria-hidden="true" />
        {actions.inProject(paper) ? 'Saved to project' : actions.hasProject ? 'Save to project' : 'Save paper to a new project'}</button>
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
    <section className="panel scholar-search scholar-profile-hero" aria-label="Researcher identity">
      <div className="scholar-card-title">
        {scholar && <ScholarPortrait key={id} scholar={scholar} />}
        <div><h2 ref={heading} tabIndex={-1}>{scholar?.name ?? 'Researcher profile'}</h2>
          {verified?.position && <p>{verified.position.role} · {verified.position.institution}</p>}
          <p className="scholar-external"><a href={'https://openalex.org/' + id} target="_blank" rel="noreferrer">{studyLabel("OpenAlex record")}</a>
            {scholar?.orcid && <a href={scholar.orcid} target="_blank" rel="noreferrer">ORCID · {scholar.orcid.split('/').at(-1)}</a>}</p>
        </div>
      </div>
      {scholar && <ScholarBookmarkButton item={researcherBookmark(scholar)} actions={actions} />}
      {identity.pending && <p role="status">Loading researcher details…</p>}
      {identity.error && <p role="alert">{identity.error} <button type="button" className="text-button" onClick={() => void fetchIdentity(signal => researcherById(id, signal), true)}>{studyLabel("Retry profile")}</button></p>}
    </section>
    <div className="scholar-modes scholar-profile-nav" role="group" aria-label="Researcher profile views">
      {['Overview', 'Publications', 'Metrics', 'Profiles & IDs'].map(view => <button key={view} type="button" className="button secondary" aria-pressed={tab === view} onClick={() => setTab(view)}>{view}</button>)}
    </div>
    {tab === 'Overview' && <section className="panel scholar-search" aria-label="Researcher overview">
      {scholar && <>
        <ScholarMetrics scholar={scholar} detailed />
        <div><h3>{studyLabel("Publication-derived affiliations")}</h3>
          {scholar.affiliations.length ? <ul className="scholar-affiliations">{scholar.affiliations.slice(0, 3).map(item =>
            <li key={item.openAlex}>{item.name}{item.years.length > 0 && <small className="muted"> · {yearLabel(item.years)}</small>}</li>)}</ul> : <p className="muted">OpenAlex has no affiliations for this record.</p>}
          <p className="muted">{scholarAffiliationNote}</p>
          {scholar.affiliations.length > 3 && <details><summary>More affiliations</summary><ul>{scholar.affiliations.slice(3).map(item =>
            <li key={item.openAlex}>{item.name}{item.years.length > 0 && <small className="muted"> · {yearLabel(item.years)}</small>}</li>)}</ul></details>}
        </div>
        {scholar.topics.length > 0 && <div><h3>Research topics</h3><p className="scholar-topics">{scholar.topics.slice(0, 6).map(topic => <span className="tag" key={topic.id}>{topic.name}</span>)}</p></div>}
      </>}
      {summary && <ScholarQuickPortfolio summary={summary} pending={false} name={scholar?.name ?? ''} analyze={() => setTab('Metrics')} />}
      {papers.length > 0 && <div className="scholar-selected-publications"><h3>Recent publications</h3>
        <ul>{papers.slice(0, 3).map(({ id, paper }) => <li key={id}><button className="text-button" type="button" onClick={() => setPreview(paper)}>{paper.title}</button></li>)}</ul>
        <button type="button" className="button secondary" onClick={() => setTab('Publications')}>{studyLabel("Browse publications")}</button></div>}
    </section>}
    <div hidden={tab !== 'Metrics'} className="scholar-metric-view">
      <ScholarPortfolio author={id} />
      {scholar?.activity?.length ? <ScholarActivity activity={scholar.activity} /> : null}
    </div>
    {tab === 'Profiles & IDs' && <section className="panel scholar-search" aria-label="Profiles & IDs">
      <h2>Profiles &amp; IDs</h2>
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
    {tab === 'Publications' && <section className="scholar-list" aria-label="Researcher publications">
      <h2>{studyLabel("Publications")}</h2>
      {papers.length > 0 && <div className="scholar-publication-filters">
        <BatchSize label="Publications" value={size} change={setSize}/><label>{studyLabel("Search loaded titles")}<input type="search" value={title} onChange={event => setTitle(event.target.value)} /></label>
        <label>{studyLabel("Year")}<select value={year} onChange={event => setYear(event.target.value)}><option value="">{studyLabel("All years")}</option>
          {[...new Set(papers.flatMap(({ paper }) => paper.year ? [paper.year] : []))].sort((a,b) => b-a).map(value => <option key={value}>{value}</option>)}</select></label>
        <label>{studyLabel("Type")}<select value={type} onChange={event => setType(event.target.value)}><option value="">{studyLabel("All types")}</option>
          {[...new Set(papers.flatMap(({ paper }) => paper.workType ? [paper.workType] : []))].sort().map(value => <option key={value}>{value}</option>)}</select></label>
        <label>POSI quartile<select value={quartile} onChange={event => setQuartile(event.target.value)}><option value="">{studyLabel("All quartiles")}</option>
          {['Q1', 'Q2', 'Q3', 'Q4', 'unknown'].map(value => <option key={value} value={value}>{value === 'unknown' ? 'Unknown' : 'C-' + value}</option>)}</select></label>
        <label>{studyLabel("Sort loaded papers")}<select value={order} onChange={event => setOrder(event.target.value)}><option value="newest">{studyLabel("Newest first")}</option><option value="citations">{studyLabel("Citations")}</option></select></label>
        <label className="scholar-checkbox"><input type="checkbox" checked={access} onChange={event => setAccess(event.target.checked)} />{studyLabel("Open-access links")}</label>
      </div>}
      {works.pending && <p role="status">Loading publications…</p>}
      {works.error && <p role="alert">{works.error}
        {!works.data && <button type="button" className="text-button" onClick={() => void fetchWorks(signal => scholarWorks(id, 1, signal, undefined, false, size))}>{studyLabel("Retry publications")}</button>}
      </p>}
      {works.data && <p role="status">{papers.length ? visible.length + ' of ' + papers.length + ' loaded publications shown' : 'No readable publications found.'}
        {works.data.skipped > 0 && ' Some provider records could not be read.'}</p>}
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
      {actions.projectFull && <p className="muted">This project has reached its source limit. You can still save papers to your Library.</p>}
    </section>}
    {preview && <PaperPreview paper={preview} onClose={() => setPreview(undefined)} actions={<div className="button-row">{saveActions(preview)}</div>} />}
  </div>;
}
