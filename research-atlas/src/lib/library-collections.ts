import { z } from 'zod';
import type { LibraryEntry } from './atlas-library';
import type { Paper } from './model';

export const collectionNames = {
  favorites: 'Favorites', recent: 'Latest saved in each project', awaiting: 'Awaiting screening', included: 'Included studies', excluded: 'Excluded studies', open: 'Open-access papers',
  missingEvidence: 'No evidence notes', q1: 'Q1 ranking available', unknown: 'Unknown publication information',
};
export type CollectionType = keyof typeof collectionNames;
const savedCollection = z.object({
  name: z.string().trim().min(1).max(48), query: z.string().max(300), project: z.string().max(500),
  reading: z.enum(['', 'unread', 'reading', 'read']), kind: z.enum(['', 'favorites', 'recent', 'awaiting', 'included', 'excluded', 'open', 'missingEvidence', 'q1', 'unknown']),
  year: z.string().regex(/^(\d{4})?$/),
});
export type SavedCollection = z.infer<typeof savedCollection>;
const key = 'atlas-library-collections-v1';

export function readCollections(): SavedCollection[] {
  try { return z.array(savedCollection).max(20).parse(JSON.parse(localStorage.getItem(key) ?? '[]')); }
  catch { return []; }
}

export function storeCollections(collections: SavedCollection[]) {
  try { localStorage.setItem(key, JSON.stringify(z.array(savedCollection).max(20).parse(collections))); return true; }
  catch { return false; }
}

export function matchesCollection(entry: LibraryEntry, filters: Pick<SavedCollection, 'project' | 'kind' | 'year' | 'reading'>, recent: ReadonlySet<Paper>) {
  const links = entry.links.length ? entry.links : [{ paper: entry.paper, projectId: '' }];
  return links.some(link => {
    const { paper } = link;
    if (filters.project && filters.project !== link.projectId) return false;
    if (filters.reading && filters.reading !== (paper.readingStatus ?? 'unread')) return false;
    if (filters.year && (paper.year === null || paper.year < Number(filters.year))) return false;
    if (!link.projectId && ['awaiting', 'included', 'excluded', 'missingEvidence'].includes(filters.kind)) return false;
    switch (filters.kind) {
      case 'favorites': return !!paper.tags?.includes('Favorite');
      case 'recent': return recent.has(paper);
      case 'awaiting': return paper.decision === 'unreviewed' || paper.decision === 'maybe';
      case 'included': return paper.decision === 'include';
      case 'excluded': return paper.decision === 'exclude';
      case 'open': return Boolean(paper.oa);
      case 'missingEvidence': return !paper.finding.trim() && !paper.evidenceClaims?.length;
      case 'q1': return paper.journalQuartile?.quartile === 'Q1';
      case 'unknown': return !paper.journal.trim() || !paper.publisher?.trim() || paper.year === null;
      default: return true;
    }
  });
}
