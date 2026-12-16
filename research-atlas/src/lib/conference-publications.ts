import type { Conference } from './conferences';

type Publication = NonNullable<Conference['publications']>[number];
type IndexEvidence = NonNullable<Conference['indexing']>[number];
const nameKey = (text: string) => text.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ');
export const indexEvidenceKey = (item: IndexEvidence) => [databaseKey(item.database), item.status, item.evidence].join('|');
export const indexingStrength = (status: IndexEvidence['status']) =>
  ({ conflicting: 8, discontinued: 7, 'exact edition': 6, 'series only': 5, 'previous edition': 4, submitted: 3, 'organizer intention': 2, unverified: 1 })[status];
export const conferenceEdition = (event: Conference) => event.edition ?? Number(event.start.slice(0,4));

const aliases = new Map([
  ['ieee xplore', 'IEEE'], ['institute of electrical and electronics engineers', 'IEEE'],
  ['association for computing machinery', 'ACM'],
  ['elsevier bv', 'Elsevier'], ['elsevier b.v.', 'Elsevier'],
  ['sage publications', 'SAGE'], ['john wiley & sons', 'Wiley'], ['wiley-blackwell', 'Wiley'],
  ['taylor and francis', 'Taylor & Francis'], ['proceedings of machine learning research', 'PMLR'],
]);
export const publisherName = (name: string) => aliases.get(nameKey(name)) ?? name.trim();
export const databaseKey = (name: string) => {
  const normalized = nameKey(name);
  if (normalized === 'web of science core collection') return 'web of science';
  if (normalized === 'directory of open access journals') return 'doaj';
  if (normalized === 'engineering village compendex' || normalized === 'compendex') return 'ei compendex';
  return normalized;
};

export const publicationRoles = {
  proceedings: 'Proceedings announced',
  platform: 'Conditional platform submission',
  'poster abstracts': 'Poster abstracts',
  'special issue': 'Special issue · separate review',
  invitation: 'Invitation · separate review',
  'historical proceedings': 'Previous edition',
  'abstract book': 'Abstract book announced',
  'technical sponsor': 'Technical sponsorship',
  sponsor: 'Sponsorship',
  organizer: 'Organizer',
  host: 'Host',
} satisfies Record<Publication['role'], string>;

const currentRoles = new Set<Publication['role']>(['proceedings','platform','poster abstracts','special issue','invitation','abstract book']);
export const isCurrentPublication = (item: Publication) => !item.status && currentRoles.has(item.role);
export const isHistoricalPublication = (item: Publication) => !item.status && item.role === 'historical proceedings';
export const publicationLabel = (item: Publication) => item.status === 'withdrawn' ? 'Withdrawn' :
  item.status === 'conflicting' ? 'Conflicting evidence' : publicationRoles[item.role];
export const publicationKey = (item: Publication) => [publisherName(item.organization), item.outlet, item.role].map(nameKey).join('|');

export function publicationStrength(item: Publication) {
  if (item.status) return -1;
  if (['proceedings','abstract book','poster abstracts'].includes(item.role)) return 4;
  if (isCurrentPublication(item)) return 3;
  return isHistoricalPublication(item) ? 2 : 0;
}

// A newer explicit withdrawal or conflict supersedes the corresponding claim.
// Evidence for a different role or edition scope remains separately visible.
export function mergePublicationEvidence(preferred: Conference, previous: Conference) {
  if (conferenceEdition(preferred) !== conferenceEdition(previous)) {
    return { publications: preferred.publications, indexing: preferred.indexing };
  }
  const publications = new Map<string, Publication>();
  for (const item of [...(preferred.publications ?? []), ...(previous.publications ?? [])]) {
    const key = publicationKey(item);
    const existing = publications.get(key);
    if (!existing || item.checked > existing.checked ||
        (item.checked === existing.checked && item.status && !existing.status)) publications.set(key, item);
  }
  const indexing = new Map<string, IndexEvidence>();
  for (const item of [...(preferred.indexing ?? []), ...(previous.indexing ?? [])]) {
    const key = indexEvidenceKey(item);
    const existing = indexing.get(key);
    if (!existing || item.checked > existing.checked) indexing.set(key, item);
  }
  const indexRows = [...indexing.values()];
  const warnings = indexRows.filter(item => item.status === 'discontinued' || item.status === 'conflicting');
  const indexEvidence = indexRows.filter(item => ['previous edition','series only','discontinued','conflicting'].includes(item.status) ||
    !warnings.some(warning => databaseKey(warning.database) === databaseKey(item.database) && warning.checked >= item.checked));
  return {
    publications: publications.size ? [...publications.values()].slice(0,12) : undefined,
    indexing: indexEvidence.length ? indexEvidence.slice(0,12) : undefined,
  };
}

export const publicationOutlets = (item: Publication) => [...new Set([item.outlet,item.series,item.journal].filter((value): value is string => Boolean(value?.trim())))];
