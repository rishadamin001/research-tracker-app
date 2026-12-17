import { ArrowLeft, GraduationCap, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Paper } from '@/lib/model';
import { hasScholarPage, researcherById, scholarPageLimit, scholarPageSize, scholarWorks, uniqueWorks, type Scholar, type ScholarPage, type ScholarWork } from '@/lib/scholars';
import { PaperImpact, PublicationIdentity } from '@/components/shared/publication/RankingControls';
import { PaperPreview } from './PaperPreview';
import { ScholarPortfolio } from './ScholarPortfolio';
import { useScholarTask } from './useScholarTask';
import type { ScholarPaperActions } from './ScholarExplorer';

const format = new Intl.NumberFormat();
export const scholarAffiliationNote = 'Researchers are associated with institutions through scholarly publication records. This is not an official staff directory.';

export function ScholarIdentity({ scholar }: { scholar: Scholar }) {
  const initials = scholar.name.split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('').toLocaleUpperCase();
  return <span className="scholar-initials" aria-hidden="true">{initials || <GraduationCap size={23} />}</span>;
}

export function ScholarMetrics({ scholar, detailed }: { scholar: Scholar; detailed?: boolean }) {
  const metrics: [string, number | undefined][] = [['Publications', scholar.works], ['Citations', scholar.citations]];
  if (detailed) metrics.push(['H-index', scholar.hIndex]);
  return metrics.some(([, value]) => value != null) ? <div>
    <small className="muted">Lifetime OpenAlex metrics</small>
    <dl className="scholar-metrics">{metrics.map(([label, value]) => value != null && <div key={label}><dt>{label}</dt><dd>{format.format(value)}</dd></div>)}</dl>
  </div> : null;
}

function yearLabel(years: number[]) {
  if (years.length < 4) return years.join(', ');
  return years[0] + '–' + years.at(-1) + ' · ' + years.length + ' recorded years';
}

export function ScholarProfile({ id, initial, onBack, ...actions }: ScholarPaperActions & { id: string; initial?: Scholar; onBack: () => void }) {
  const identity = useScholarTask<Scholar>();
  const works = useScholarTask<ScholarPage<ScholarWork>>();
  const [preview, setPreview] = useState<Paper>();
  const heading = useRef<HTMLHeadingElement>(null);
  const nextHeading = useRef<HTMLHeadingElement>(null);
  const [firstAdded, setFirstAdded] = useState('');
  const { run: fetchIdentity, cancel: cancelIdentity } = identity;
  const { run: fetchWorks, cancel: cancelWorks } = works;
  useEffect(() => {
    heading.current?.focus();
    void fetchIdentity(signal => researcherById(id, signal));
    void fetchWorks(signal => scholarWorks(id, 1, signal));
    return () => { cancelIdentity(); cancelWorks(); };
  }, [id, fetchIdentity, cancelIdentity, fetchWorks, cancelWorks]);
  useEffect(() => { nextHeading.current?.focus(); }, [firstAdded]);

  const scholar = identity.data ?? initial;
  const papers = works.data ? uniqueWorks(works.data.records) : [];
  function loadMore() {
    const previous = works.data;
    if (!previous || !hasScholarPage(previous)) return;
    void works.run(async signal => {
      const next = await scholarWorks(id, previous.page + 1, signal);
      const records = uniqueWorks([...previous.records, ...next.records]);
      setFirstAdded(records[uniqueWorks(previous.records).length]?.id ?? '');
      return { ...next, records, skipped: previous.skipped + next.skipped };
    }, true);
  }

  return <div className="scholar-profile">
    <button type="button" className="text-button scholar-back" onClick={onBack}><ArrowLeft size={17} aria-hidden="true" />Back to scholars</button>
    <section className="panel scholar-search" aria-label="Researcher overview">
      <div className="scholar-card-title">
        {scholar && <ScholarIdentity scholar={scholar} />}
        <div><h2 ref={heading} tabIndex={-1}>{scholar?.name ?? 'Researcher profile'}</h2>
          <p className="scholar-external"><a href={'https://openalex.org/' + id} target="_blank" rel="noreferrer">OpenAlex · {id}</a>
            {scholar?.orcid && <a href={scholar.orcid} target="_blank" rel="noreferrer">ORCID · {scholar.orcid.split('/').at(-1)}</a>}</p>
        </div>
      </div>
      {identity.pending && <p role="status">Loading researcher details…</p>}
      {identity.error && <p role="alert">{identity.error} <button type="button" className="text-button" onClick={() => void fetchIdentity(signal => researcherById(id, signal), true)}>Retry profile</button></p>}
      {scholar && <>
        <ScholarMetrics scholar={scholar} detailed />
        <div><h3>Publication-derived affiliations</h3>
          {scholar.affiliations.length ? <ul className="scholar-affiliations">{scholar.affiliations.slice(0, 3).map(item =>
            <li key={item.openAlex}>{item.name}{item.years.length > 0 && <small className="muted"> · {yearLabel(item.years)}</small>}</li>)}</ul> : <p className="muted">OpenAlex has no affiliations for this record.</p>}
          <p className="muted">{scholarAffiliationNote}</p>
          {scholar.affiliations.length > 3 && <details><summary>More affiliations</summary><ul>{scholar.affiliations.slice(3).map(item =>
            <li key={item.openAlex}>{item.name}{item.years.length > 0 && <small className="muted"> · {yearLabel(item.years)}</small>}</li>)}</ul></details>}
        </div>
        {scholar.topics.length > 0 && <div><h3>Research topics</h3><p className="scholar-topics">{scholar.topics.slice(0, 6).map(topic => <span className="tag" key={topic.id}>{topic.name}</span>)}</p></div>}
      </>}
    </section>
    <ScholarPortfolio author={id} />
    <section className="scholar-list" aria-label="Researcher publications">
      <h2>Publications</h2>
      {works.pending && <p role="status">Loading publications…</p>}
      {works.error && <p role="alert">{works.error}
        {!works.data && <button type="button" className="text-button" onClick={() => void fetchWorks(signal => scholarWorks(id, 1, signal))}>Retry publications</button>}
      </p>}
      {works.data && <p role="status">{papers.length ? papers.length + ' loaded · newest first' : 'No readable publications found.'}
        {works.data.skipped > 0 && ' Some provider records could not be read.'}</p>}
      <ul className="scholar-results">{papers.map(({ paper, id: workId }) => <li className="panel scholar-paper" key={workId}>
        <h3 tabIndex={-1} ref={firstAdded === workId ? nextHeading : undefined}>{paper.title}</h3>
        <p className="muted">{[paper.year, paper.authors].filter(Boolean).join(' · ')}</p>
        <PublicationIdentity title={paper.journal} publisher={paper.publisher} type={paper.venueType} />
        <PaperImpact paper={paper} compact />
        <div className="search-save-actions">
          <button type="button" className="text-button" aria-haspopup="dialog" onClick={() => setPreview(paper)}>Preview paper</button>
          <button type="button" className="button secondary small" disabled={actions.inLibrary(paper)} onClick={() => actions.onSaveLibrary(paper)}>
            {actions.inLibrary(paper) ? 'Saved to Library' : 'Save to Library'}</button>
          <button type="button" className="button secondary small" disabled={actions.inProject(paper) || actions.projectFull}
            onClick={() => actions.onSaveProject(paper)}><Plus size={15} aria-hidden="true" />
            {actions.inProject(paper) ? 'Saved to project' : actions.hasProject ? 'Save to project' : 'Save paper to a new project'}</button>
        </div>
      </li>)}</ul>
      {works.data && hasScholarPage(works.data) && <button type="button" className="button secondary" disabled={works.pending} onClick={loadMore}>Load more publications</button>}
      {works.data?.page === scholarPageLimit && <p className="muted">Atlas stopped at {scholarPageLimit * scholarPageSize} provider records. See the OpenAlex profile for more publications.</p>}
      {actions.projectFull && <p className="muted">This project has reached its source limit. You can still save papers to your Library.</p>}
    </section>
    {preview && <PaperPreview paper={preview} onClose={() => setPreview(undefined)} />}
  </div>;
}
