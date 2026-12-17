import { normalizeIssn } from './ranking';

export type Quartile = 'Q1' | 'Q2' | 'Q3' | 'Q4';

export type JournalQuartile = {
  quartile: Quartile;
  source: string;
  year: number;
  category: string;
  url: string;
  provisional?: boolean;
};

export type QuartileSnapshot = { edition: string; snapshot: string; year: number };
type QuartileIndex = {
  source: string;
  year: number;
  edition?: string;
  snapshot?: string;
  categories: string[];
  rows: string;
};

const categoryKeys = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const bucketCount = 8;
const rowWidth = 10;
const quartileIndexes = new Map<number, Promise<QuartileIndex | undefined>>();

function loadIndex(bucket: number): Promise<QuartileIndex | undefined> {
  let request = quartileIndexes.get(bucket);
  if (!request) {
    const base = import.meta.env?.BASE_URL || '/';
    request = fetch(`${base}data/journal-quartiles-${bucket}.json`, { signal: AbortSignal.timeout(4000) }).then(async response => {
      if (!response.ok) throw new Error('Journal quartiles are temporarily unavailable.');
      const index = await response.json() as Partial<QuartileIndex>;
      if (index?.source !== 'POSI' || !Number.isInteger(index.year) || !Array.isArray(index.categories)
          || typeof index.rows !== 'string' || index.rows.length % rowWidth !== 0) {
        throw new Error('Invalid journal quartile index.');
      }
      return index as QuartileIndex;
    }).catch(() => {
      // Bibliographic results remain usable when a rank shard cannot be loaded.
      quartileIndexes.delete(bucket);
      return undefined;
    });
    quartileIndexes.set(bucket, request);
  }
  return request;
}

function validIssns(values: readonly (string | null | undefined)[]): string[] {
  return values.flatMap(value => {
    if (!value) return [];
    try { return [normalizeIssn(value)]; } catch { return []; }
  });
}

/** Supply the venue's ISSN-L first. Print and electronic ISSNs are exact fallback keys. */
export async function findJournalQuartile(issns: readonly (string | null | undefined)[]): Promise<JournalQuartile | undefined> {
  return (await gradeIssns(issns)).find(entry => entry.rank)?.rank;
}

async function gradeIssns(issns: readonly (string | null | undefined)[]) {
  const identifiers = [...new Set(validIssns(issns))];
  return Promise.all(identifiers.map(async issn => {
    const compact = issn.replace('-', '');
    const bucket = [...compact.slice(0, 7)].reduce((sum, digit) => sum + Number(digit), 0) % bucketCount;
    const index = await loadIndex(bucket);
    return { index, rank: index && findInIndex(index, compact) };
  }));
}

export type QuartileLookup = {
  rank?: JournalQuartile; dataset?: QuartileSnapshot;
  status: 'ranked' | 'unranked' | 'no-issn' | 'unavailable';
};

/** Strict ranked portfolio lookup. A missing higher-priority shard can hide a preferred match. */
export async function classifyJournal(issns: readonly string[]): Promise<QuartileLookup> {
  const matches = await gradeIssns(issns);
  if (!matches.length) return { status: 'no-issn' };
  let dataset: QuartileSnapshot | undefined;
  for (const { index, rank } of matches) {
    if (!index || typeof index.edition !== 'string' || !index.edition || typeof index.snapshot !== 'string'
      || !/^\d{4}-\d{2}-\d{2}$/.test(index.snapshot)) return { dataset, status: 'unavailable' };
    if (dataset && (dataset.edition !== index.edition || dataset.snapshot !== index.snapshot || dataset.year !== index.year)) {
      return { dataset, status: 'unavailable' };
    }
    dataset = { edition: index.edition, snapshot: index.snapshot, year: index.year };
    if (rank) return { rank, dataset, status: 'ranked' };
  }
  return { dataset, status: 'unranked' };
}

function findInIndex(index: QuartileIndex, compact: string): JournalQuartile | undefined {
  let low = 0;
  let high = index.rows.length / rowWidth - 1;
  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    const offset = middle * rowWidth;
    const key = index.rows.slice(offset, offset + 8);
    if (key < compact) { low = middle + 1; continue; }
    if (key > compact) { high = middle - 1; continue; }
    const rank = Number(index.rows[offset + 9]);
    const category = index.categories[categoryKeys.indexOf(index.rows[offset + 8])];
    if (!category || rank < 1 || rank > 8 || !Number.isInteger(rank)) return undefined;
    const quartile = (['Q1', 'Q2', 'Q3', 'Q4'] as const)[(rank - 1) % 4];
    return { quartile, source: index.source, year: index.year, category, provisional: rank > 4,
      url: 'https://posi.panorama-sg.com/rankings/' };
  }
  return undefined;
}
