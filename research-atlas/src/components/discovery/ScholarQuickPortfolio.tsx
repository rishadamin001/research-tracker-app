import { BarChart3 } from 'lucide-react';
import { useId, useState } from 'react';
import { portfolioYears, rankPortfolio, type PortfolioRetrieval } from '@/lib/scholar-portfolio';
import { scholarWorks } from '@/lib/scholars';

export type ScholarStats = Awaited<ReturnType<typeof rankPortfolio>>;
export type PortfolioAnalysis = { retrieval: PortfolioRetrieval; stats: ScholarStats };
export type ScholarSummary = { stats: ScholarStats; kind: 'sample' | 'partial' | 'complete'; retrievedAt?: string };
const quickCache = new Map<string, { expires: number; summary: ScholarSummary }>();
const detailedCache = new Map<string, PortfolioAnalysis>();
const key = (id: string) => id + ':' + portfolioYears().to;

export function cachedDetails(id: string) {
  return detailedCache.get(key(id));
}

export function rememberDetails(id: string, analysis: PortfolioAnalysis) {
  const k = key(id);
  detailedCache.delete(k);
  if (detailedCache.size >= 4) detailedCache.delete(detailedCache.keys().next().value!);
  detailedCache.set(k, analysis);
}

export function cachedSummary(id: string): ScholarSummary | undefined {
  const detailed = cachedDetails(id);
  if (detailed) return { stats: detailed.stats, kind: detailed.retrieval.complete ? 'complete' : 'partial', retrievedAt: detailed.retrieval.retrievedAt };
  const cached = quickCache.get(key(id));
  if (cached && cached.expires > Date.now()) return cached.summary;
}

export async function analyzeScholarSample(id: string, signal: AbortSignal) {
  const cached = cachedSummary(id);
  if (cached) return cached;
  const years = portfolioYears(), page = await scholarWorks(id, 1, signal, years, true);
  const stats = await rankPortfolio(page.records, years, signal);
  const summary = { stats, kind: 'sample' as const, retrievedAt: page.retrievedAt };
  if (quickCache.size >= 32) quickCache.delete(quickCache.keys().next().value!);
  quickCache.set(key(id), { expires: Date.now() + 300_000, summary });
  return summary;
}

export function ScholarDistribution({ stats, citations = false }: { stats: ScholarStats; citations?: boolean }) {
  const mask = useId();
  const quartiles = Object.entries(stats.quartileCounts).map(([q, data]) =>
    ({ q, count: citations ? data.citations.total : data.official + data.provisional,
      provisional: citations ? 0 : data.provisional, missing: citations ? data.citations.missing : 0 }));
  const unknown = citations ? Math.max(0, stats.citations.total - quartiles.reduce((sum, group) => sum + group.count, 0)) : stats.unknown;
  const missingUnknown = citations ? Math.max(0, stats.citations.missing - quartiles.reduce((sum, group) => sum + group.missing, 0)) : 0;
  const groups = [...quartiles, { q: 'Unknown', count: unknown, provisional: 0, missing: missingUnknown }];
  const total = groups.reduce((sum, group) => sum + group.count, 0);
  let start = 0;
  return <div className="scholar-distribution">
    {total > 0 && <svg className="scholar-quartile-bar" viewBox="0 0 1000 24" preserveAspectRatio="none" aria-hidden="true">
      <defs><pattern id={mask} width="12" height="8" patternUnits="userSpaceOnUse"><path d="M-1 7L8 -2M2 10L14 -2M11 10L16 5" /></pattern></defs>
      {groups.map(({ q, count, provisional }) => {
        const width = 1000 * count / total, x = start;
        start += width;
        return count > 0 && <g key={q}><rect className={'scholar-segment-' + q.toLowerCase()} x={x} width={width} height={24} />
          {provisional > 0 && <rect x={x + width - 1000 * provisional / total} width={1000 * provisional / total} height={24} fill={'url(#' + mask + ')'} />}</g>;
      })}
    </svg>}
    <ul className="scholar-distribution-key" aria-label={citations ? 'Recorded citations by journal quartile' : 'Journal articles by quartile'}>
      {groups.map(({ q, count, provisional, missing }) => <li key={q}>{q === 'Unknown' ? q : 'C-' + q} <strong>{count.toLocaleString()}</strong>
        {provisional > 0 && <small> ({provisional} provisional)</small>}{missing > 0 && <small> ({missing} missing)</small>}</li>)}
    </ul>
  </div>;
}

export function ScholarQuickPortfolio({ summary, analyze, pending, disabled, name }: { summary?: ScholarSummary; analyze: () => void; pending: boolean; disabled?: boolean; name: string }) {
  const [citations, setCitations] = useState(false);
  if (!summary) return <button type="button" className="text-button" aria-label={'Analyze portfolio for ' + name} disabled={disabled || pending} onClick={analyze}>
    <BarChart3 size={16} aria-hidden="true" />{pending ? 'Analyzing…' : 'Quick portfolio'}
  </button>;
  const years = portfolioYears(), { stats } = summary;
  return <div className="scholar-quick">
    <small>{summary.kind === 'sample' ? 'Retrieved sample' : summary.kind === 'complete' ? 'Full OpenAlex retrieval' : 'Partial retrieval'} · {years.from}–{years.to} · {stats.eligible} articles</small>
    <ScholarDistribution stats={stats} citations={citations} />
    {stats.coverage != null && <small>{Math.round(stats.coverage * 100)}% ranked{stats.dataset ? ' · POSI ' + stats.dataset.year : ''}</small>}
    {citations && <small>Known lifetime citations{stats.citations.missing > 0 && ' · ' + stats.citations.missing + ' articles missing counts'}</small>}
    <button type="button" className="text-button" aria-pressed={citations} onClick={() => setCitations(!citations)}>Show {citations ? 'publications' : 'citations'}</button>
  </div>;
}
