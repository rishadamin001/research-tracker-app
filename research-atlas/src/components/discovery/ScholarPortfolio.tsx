import {useStudyLabels} from '@/components/guided/studyLabels';
import { BarChart3 } from 'lucide-react';
import { useState } from 'react';
import { portfolioYears, rankPortfolio, retrievePortfolio, type PortfolioRetrieval } from '@/lib/scholar-portfolio';
import { useScholarTask } from './useScholarTask';
import { cachedDetails, rememberDetails, ScholarDistribution, type PortfolioAnalysis } from './ScholarQuickPortfolio';

const format = new Intl.NumberFormat();
const percentage = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 1 });
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

function citationLabel({ total, missing }: { total: number; missing: number }, count: number) {
  if (!count) return '—';
  if (missing === count) return 'Unavailable';
  return format.format(total) + (missing ? ' known · ' + missing + ' missing' : '');
}

export function ScholarPortfolio({ author }: { author: string }) {
  const studyLabel=useStudyLabels();
  const [years] = useState(portfolioYears);
  const portfolio = useScholarTask<PortfolioAnalysis>();
  const [citations, setCitations] = useState(false);
  const { stats, retrieval } = portfolio.data ?? cachedDetails(author) ?? {};
  const continueFrom = retrieval?.nextPage ? retrieval : undefined;
  function analyze(previous?: PortfolioRetrieval) {
    void portfolio.run(async signal => {
      const retrieval = await retrievePortfolio(author, years, signal, previous);
      const result = { retrieval, stats: await rankPortfolio(retrieval.works, years, signal) };
      rememberDetails(author, result);
      return result;
    }, true);
  }
  const groups = stats ? [
    ...Object.entries(stats.quartileCounts).map(([quartile, detail]) => ({
      key: quartile.toLowerCase(), label: 'C-' + quartile, official: detail.official, provisional: detail.provisional,
      total: detail.official + detail.provisional, citations: detail.citations,
    })),
    { key: 'unknown', label: 'Unranked or unknown', official: stats.unknown, provisional: 0, total: stats.unknown, citations: undefined },
  ] : [];

  return <section className="panel scholar-search scholar-portfolio" aria-label={studyLabel("Journal portfolio")}>
    <div className="scholar-list-heading"><div><h2>{studyLabel("Journal portfolio")}</h2>
      <p className="muted">All topics and affiliations · {years.from}–{years.to}</p></div>
      {!stats && <button type="button" className="button secondary" disabled={portfolio.pending} onClick={() => analyze()}>
        <BarChart3 size={17} aria-hidden="true" />{studyLabel("Analyze portfolio")}</button>}
    </div>
    {!stats && !portfolio.pending && <p>See journal quartiles for this researcher’s articles over the last ten complete calendar years.</p>}
    {portfolio.pending && <p role="status">Retrieving records and checking journal identifiers…</p>}
    {portfolio.error && <p role="alert">{portfolio.error}</p>}
    {stats && retrieval && <>
      <p role="status"><strong>{retrieval.complete ? 'Complete OpenAlex retrieval' : 'Partial OpenAlex retrieval'}</strong>
        {' · '}{format.format(stats.eligible)} eligible {stats.eligible === 1 ? 'article' : 'articles'} analyzed.</p>
      {!retrieval.complete && <p className="muted">Additional publications may exist. {retrieval.limitation}</p>}
      {retrieval.retrievedAt && <small className="muted">Retrieved {dateFormat.format(new Date(retrieval.retrievedAt))} · {format.format(retrieval.processed)} provider records
        {retrieval.skipped > 0 && ' · ' + retrieval.skipped + ' unreadable'}</small>}
      {stats.eligible > 0 ? <>
        <p><strong>{format.format(stats.official + stats.provisional)} ranked</strong> · {percentage.format(stats.coverage ?? 0)} coverage
          {stats.provisional > 0 && ' · Includes ' + format.format(stats.provisional) + ' provisional'}</p>
        <div className="scholar-modes" role="group" aria-label="Portfolio measure">
          <button type="button" className="button secondary small" aria-pressed={!citations} onClick={() => setCitations(false)}>{studyLabel("Journal articles")}</button>
          <button type="button" className="button secondary small" aria-pressed={citations} onClick={() => setCitations(true)}>{studyLabel("Lifetime citations")}</button>
        </div>
        <ScholarDistribution stats={stats} citations={citations} />
        <ul className="scholar-quartile-legend" aria-label="POSI Citation Quartile counts and shares">
          {groups.map(group => <li key={group.key}><span className={'scholar-segment-' + group.key} aria-hidden="true" />
            <div><strong>{group.label}</strong> · {group.total} ({percentage.format(group.total / stats.eligible)})
              {group.key !== 'unknown' && <small>{group.official} official · {group.provisional} provisional</small>}
              {group.citations && group.total > 0 && <small>Lifetime citations · {citationLabel(group.citations, group.total)}</small>}
            </div></li>)}
        </ul>
        <p>Lifetime citations to eligible articles · <strong>{citationLabel(stats.citations, stats.eligible)}</strong></p>
        {(stats.unmatched > 0 || stats.noIssn > 0 || stats.unavailable > 0) && <p className="muted">
          {[stats.unmatched && stats.unmatched + ' without a POSI match', stats.noIssn && stats.noIssn + ' without a valid ISSN',
            stats.unavailable && stats.unavailable + ' with unavailable classification data'].filter(Boolean).join(' · ')}</p>}
        {stats.eligible < 10 && <small className="muted">A few articles can change these shares substantially.</small>}
        {stats.activity.length > 0 && <details><summary>{studyLabel("Journal articles by publication year")}</summary>
          <ul className="scholar-year-counts">{stats.activity.map(([year, count]) => <li key={year}><strong>{year}</strong> · {count}</li>)}</ul>
          <p className="muted">Shows years with eligible articles in the retrieved set.</p></details>}
      </> : <p>No eligible journal articles were found in the retrieved records.</p>}
      {(stats.uncertain > 0 || stats.excluded > 0) && <small className="muted">
        {stats.excluded} outside portfolio criteria · {stats.uncertain} with eligibility unconfirmed</small>}
      <details><summary>{studyLabel("Data and methodology")}</summary><p className="muted">POSI Citation Quartiles describe journals under the dataset snapshot. They do not measure researcher or article quality or show historical journal rank.</p></details>
      {stats.dataset && <small>
        <a href="https://posi.panorama-sg.com/rankings/" target="_blank" rel="noreferrer">POSI Citation Quartiles</a>
        {' · '}{stats.dataset.edition} · snapshot <time className="scholar-snapshot-date" dateTime={stats.dataset.snapshot}>{stats.dataset.snapshot}</time>
      </small>}
      <div className="button-row">
        {continueFrom && <button type="button" className="button" disabled={portfolio.pending} onClick={() => analyze(continueFrom)}>{studyLabel("Continue analysis")}</button>}
        {(!retrieval.complete || stats.unavailable > 0) && <button type="button" className="button secondary" disabled={portfolio.pending}
          onClick={() => stats.unavailable > 0 && retrieval.complete
            ? void portfolio.run(async signal => {
              const result = { retrieval, stats: await rankPortfolio(retrieval.works, years, signal) };
              rememberDetails(author, result);
              return result;
            }, true)
            : analyze()}> {stats.unavailable > 0 && retrieval.complete ? 'Retry journal classifications' : 'Restart analysis'}</button>}
      </div>
    </>}
  </section>;
}
