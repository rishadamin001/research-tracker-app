import { runPaperSearch, continuePaperSearch } from './providers';
import { runAdditionalSearch } from './additional-search';
import { refinement } from './refined-query';
import { PaperSearchError, type SearchProvider, type SearchRun } from './search-provenance';
import { searchOptionsFromRun, type SearchOptions } from './search-options';

export const searchProviders = {
  OpenAlex: { label: 'All disciplines · OpenAlex', description: 'Broad scholarly discovery across disciplines. Citation relationships and available journal fees are supplied by OpenAlex.' },
  'Europe PMC': { label: 'Medicine & life sciences · Europe PMC', description: 'Biomedical and life-science literature, including PubMed records. Abstracts, open copies and citation counts are shown when supplied.' },
  Crossref: { label: 'Journal articles across disciplines · Crossref', description: 'Publisher-deposited journal article DOI metadata, including some notices and brief reports. Bibliographic matching can be weak for broad medical topics; try Europe PMC or OpenAlex for topic exploration.' },
} as const;

export function searchYear(run?: SearchRun): string {
  return run?.filters.join(',').match(/(?:from_publication_date:|from-pub-date:|FIRST_PDATE:\[)(\d{4})/)?.[1] ?? '';
}
export function searchOpenAccess(run?: SearchRun) {
  return Boolean(run?.filters.some(filter => filter === 'is_oa:true' || filter === 'OPEN_ACCESS:Y'));
}
async function retrieve(provider: SearchProvider, query: string, year: string, openAccess: boolean,
  options: SearchOptions, signal?: AbortSignal, previous?: SearchRun) {
  const filter = refinement(query);
  const seed = filter?.seed ?? query;
  const prior = previous && { ...previous, userQuery: seed };
  const describe = (run: SearchRun): SearchRun => ({
    ...run, userQuery: query, supportedOperators: ['local metadata filter'],
  });
  try {
    const result = provider === 'OpenAlex'
      ? prior ? await continuePaperSearch(prior, signal) : await runPaperSearch(seed, year, openAccess, signal, undefined, options)
      : await runAdditionalSearch(provider, seed, year, openAccess, signal, prior, options);
    if (!filter) return result;
    const papers = result.papers.filter(filter.accepts);
    const resultIds = [...new Set([...(previous?.resultIds ?? []), ...papers.map(p => p.id)])];
    return { papers, run: { ...describe(result.run), resultIds } };
  } catch (error) {
    if (filter && error instanceof PaperSearchError && error.run) throw new PaperSearchError(error.message, describe(error.run));
    throw error;
  }
}

export function runPublicationSearch(provider: SearchProvider, query: string, year: string, openAccess: boolean, signal?: AbortSignal, options: SearchOptions = {}) {
  return retrieve(provider, query, year, openAccess, options, signal);
}
export function continuePublicationSearch(run: SearchRun, signal?: AbortSignal) {
  return retrieve(run.provider, run.userQuery, searchYear(run), searchOpenAccess(run), searchOptionsFromRun(run), signal, run);
}
