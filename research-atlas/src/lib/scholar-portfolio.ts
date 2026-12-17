import { classifyJournal, type Quartile, type QuartileLookup } from './quartiles';
import { scholarError, scholarWorks, uniqueWorks, type ScholarWork, type Years } from './scholars';

export function portfolioYears(now = new Date()): Years {
  const year = now.getFullYear();
  return { from: year - 10, to: year - 1 };
}

export function portfolioEligibility(work: ScholarWork, years: Years) {
  const year = work.date ? Number(work.date.slice(0, 4)) : work.paper.year;
  if (year == null || !Number.isInteger(year)) return 'uncertain';
  if (year < years.from || year > years.to || work.paper.isRetracted) return 'excluded';
  if (!work.paper.workType) return 'uncertain';
  if (!['article', 'review'].includes(work.paper.workType)) return 'excluded';
  if (!work.paper.venueType) return 'uncertain';
  if (work.paper.venueType !== 'journal') return 'excluded';
  if (!work.journalId && !work.issns.length && work.paper.journal === 'Source not supplied') return 'uncertain';
  return 'eligible';
}

const quartiles = ['Q1', 'Q2', 'Q3', 'Q4'] as const;
const citationTotal = () => ({ total: 0, missing: 0 });
type CitationTotal = ReturnType<typeof citationTotal>;
function recordCitations(target: CitationTotal, value: number | undefined) {
  if (value == null) target.missing++;
  else target.total += value;
}

export function aggregatePortfolio(works: readonly ScholarWork[], years: Years, ranks: ReadonlyMap<string, QuartileLookup>) {
  const quartileCounts = Object.fromEntries(quartiles.map(quartile =>
    [quartile, { official: 0, provisional: 0, citations: citationTotal() }])) as Record<Quartile, { official: number; provisional: number; citations: CitationTotal }>;
  const unique = uniqueWorks(works);
  const datasets = new Map([...ranks.values()].flatMap(value => value.dataset ? [[JSON.stringify(value.dataset), value.dataset]] : []));
  const conflicts = datasets.size > 1;
  const dataset = !conflicts ? datasets.values().next().value : undefined;
  let eligible = 0, official = 0, provisional = 0, unknown = 0, unmatched = 0, noIssn = 0, unavailable = 0, uncertain = 0, excluded = 0;
  const citations = citationTotal(), activity = new Map<number, number>();
  for (const work of unique) {
    const eligibility = portfolioEligibility(work, years);
    if (eligibility === 'uncertain') { uncertain++; continue; }
    if (eligibility === 'excluded') { excluded++; continue; }
    eligible++;
    const year = work.date ? Number(work.date.slice(0, 4)) : work.paper.year!;
    activity.set(year, (activity.get(year) ?? 0) + 1);
    recordCitations(citations, work.paper.citedByCount);
    const classification = ranks.get(work.id);
    if (classification?.rank && !conflicts) {
      const q = quartileCounts[classification.rank.quartile];
      if (classification.rank.provisional) { q.provisional++; provisional++; }
      else { q.official++; official++; }
      recordCitations(q.citations, work.paper.citedByCount);
    } else {
      unknown++;
      if (classification?.status === 'unranked' && !conflicts) unmatched++;
      else if (classification?.status === 'no-issn') noIssn++;
      else unavailable++;
    }
  }
  return { eligible, official, provisional, unknown, unmatched, noIssn, unavailable, uncertain, excluded, quartileCounts, dataset,
    citations, activity: [...activity].sort(([a], [b]) => a - b), coverage: eligible ? (official + provisional) / eligible : undefined };
}

export const portfolioPageSize = 100;
export const portfolioPageLimit = 25;
export const portfolioBatchSize = 5;
export type PortfolioRetrieval = {
  works: ScholarWork[]; processed: number; skipped: number; nextPage?: number; total?: number; stableCount: boolean;
  complete: boolean; retrievedAt?: string; limitation?: string;
};

export async function retrievePortfolio(
  author: string, years: Years, signal: AbortSignal, previous?: PortfolioRetrieval, load = scholarWorks,
): Promise<PortfolioRetrieval> {
  let nextPage = previous?.nextPage ?? 1, processed = previous?.processed ?? 0, skipped = previous?.skipped ?? 0;
  let total = previous?.total, stableCount = previous?.stableCount ?? true, retrievedAt = previous?.retrievedAt;
  const works = [...(previous?.works ?? [])];
  let limitation: string | undefined;
  let complete = false;

  for (let step = 0; step < portfolioBatchSize; step++) {
    try {
      const page = await load(author, nextPage, signal, years);
      signal.throwIfAborted();
      retrievedAt = page.retrievedAt;
      if (!processed) total = page.total;
      stableCount &&= page.total != null && total === page.total;
      processed += page.received;
      skipped += page.skipped;
      works.push(...page.records);
      nextPage++;
      if (page.received < portfolioPageSize || (page.total != null && processed >= page.total)) {
        complete = stableCount && total === processed && total === new Set(works.map(work => work.id)).size && !skipped;
        if (!complete) limitation = 'Provider counts changed or some records could not be confirmed. Run the analysis again for a fresh snapshot.';
        return { works, processed, skipped, total, stableCount, retrievedAt, complete, limitation };
      }
      if (nextPage > portfolioPageLimit) {
        limitation = 'Atlas reached the 2,500-record browser limit.';
        return { works, processed, skipped, total, stableCount, retrievedAt, complete, limitation };
      }
    } catch (error) {
      signal.throwIfAborted();
      limitation = scholarError(error);
      if (!processed) throw error;
      break;
    }
  }
  return { works, processed, skipped, total, stableCount, nextPage, retrievedAt, complete,
    limitation: limitation ?? 'More publication pages are available. Continue the analysis when ready.' };
}

export async function rankPortfolio(works: ScholarWork[], years: Years, signal: AbortSignal) {
  const rankByIssns = new Map<string, Promise<QuartileLookup>>();
  const ranks = await Promise.all(uniqueWorks(works).filter(work => portfolioEligibility(work, years) === 'eligible').map(async work => {
    const key = work.issns.join('|');
    let classification = rankByIssns.get(key);
    if (!classification) { classification = classifyJournal(work.issns); rankByIssns.set(key, classification); }
    return [work.id, await classification] as const;
  }));
  signal.throwIfAborted();
  return aggregatePortfolio(works, years, new Map(ranks));
}
