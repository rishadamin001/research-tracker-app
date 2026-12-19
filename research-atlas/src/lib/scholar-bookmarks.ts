import { z } from 'zod';
import { openAlexId, orcidUrl, rorId } from './scholar-identity';
import type { Institution, Scholar } from './scholars';

const label = z.string().trim().min(1).max(500);
const metadata = { name: label, savedAt: z.iso.datetime() };
function openAlexBookmarkId(kind: 'A' | 'I') {
  return z.string().transform(value => openAlexId(value.trim().replace(/^https:\/\/openalex[.]org\//i, '').toUpperCase(), kind)).pipe(z.string());
}
const ror = z.string().transform(value => rorId(value.trim().toLowerCase().replace(/\/$/, ''))).pipe(z.string());

const researcherSchema = z.object({
  kind: z.literal('researcher'), ...metadata, id: openAlexBookmarkId('A'),
  orcid: z.string().refine(value => orcidUrl(value) === value).optional(),
  affiliations: z.array(label).max(2), topics: z.array(label).max(4),
});
const institutionSchema = z.object({
  kind: z.literal('institution'), ...metadata, ror: ror.optional(), openAlex: openAlexBookmarkId('I').optional(),
  city: label.optional(), country: label.optional(),
});
const bookmarkSchema = z.discriminatedUnion('kind', [researcherSchema, institutionSchema])
  .refine(item => item.kind === 'researcher' || Boolean(item.ror || item.openAlex));
export type ScholarBookmark = z.infer<typeof bookmarkSchema>;
export type ScholarBookmarkPages = 'researchers' | 'institutions';
export type LibraryCategory = 'papers' | ScholarBookmarkPages;
export const bookmarkLimit = 500;
export const scholarBookmarksSchema = z.array(bookmarkSchema).max(bookmarkLimit)
  .transform(records => mergeScholarBookmarks([], records));

export function researcherBookmark(scholar: Scholar): ScholarBookmark {
  return researcherSchema.parse({
    kind: 'researcher', id: scholar.id, name: scholar.name, orcid: scholar.orcid,
    affiliations: scholar.affiliations.slice(0, 2).map(item => item.name),
    topics: scholar.topics.slice(0, 4).map(item => item.name), savedAt: new Date().toISOString(),
  });
}

export function institutionBookmark(item: Institution): ScholarBookmark {
  return bookmarkSchema.parse({
    kind: 'institution', ror: item.ror, openAlex: item.openAlex, name: item.name,
    city: item.city, country: item.country, savedAt: new Date().toISOString(),
  });
}

export function bookmarkKey(item: ScholarBookmark) {
  return item.kind === 'researcher' ? item.id : (item.ror ?? item.openAlex)!;
}

export function sameBookmark(a: ScholarBookmark, b: ScholarBookmark) {
  if (a.kind === 'researcher' && b.kind === 'researcher') return a.id === b.id;
  if (a.kind !== 'institution' || b.kind !== 'institution') return false;
  // A ROR ID takes precedence if a provider supplied conflicting mappings.
  if (a.ror && b.ror) return a.ror === b.ror;
  return Boolean(a.openAlex && a.openAlex === b.openAlex);
}

export function mergeScholarBookmarks(current: readonly ScholarBookmark[], incoming: readonly ScholarBookmark[]) {
  const result = [...current];
  for (const item of incoming) {
    const matches = result.filter(record => sameBookmark(record, item));
    const first = matches[0];
    if (!first) {
      result.push(item);
      continue;
    }
    if (first.kind === 'researcher' || item.kind === 'researcher') continue;
    const institutions = matches.filter(record => record.kind === 'institution');
    const merged = {
      ...first, ror: first.ror ?? item.ror, openAlex: first.openAlex ?? item.openAlex,
      country: first.country ?? item.country, city: first.city ?? item.city,
    };
    result.splice(result.indexOf(first), 1, merged);
    for (const duplicate of institutions.slice(1)) result.splice(result.indexOf(duplicate), 1);
  }
  return result;
}
