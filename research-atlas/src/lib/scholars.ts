import { z } from 'zod';
import { normalizeDoi, type Paper } from './model';
import { requestProviderData } from './provider-search-request';
import { parseWorks } from './providers';
import { findJournalQuartile } from './quartiles';
import { PaperSearchError } from './search-provenance';

type Entity = 'A' | 'I' | 'T' | 'W';
const openAlexHost = 'https://api.openalex.org';
const rorEndpoint = 'https://api.ror.org/v2/organizations';
export const scholarPageSize = 20;
export const scholarPageLimit = 25;

const label = z.string().trim().min(1).max(500);
const optionalLabel = label.nullish().catch(undefined);
const count = z.number().int().nonnegative().nullish().catch(undefined);
const rows = (key: 'items' | 'results') => z.object({ [key]: z.array(z.unknown()) });
const openAlexList = z.object({ results: z.array(z.unknown()), meta: z.object({ count, next_cursor: z.string().max(4096).nullish() }).nullish() });

export function openAlexId(value: unknown, kind: Entity) {
  if (typeof value !== 'string') return undefined;
  const id = value.replace(/^https:\/\/openalex\.org\//, '');
  return new RegExp('^' + kind + '[1-9][0-9]{0,14}$').test(id) ? id : undefined;
}

export function rorId(value: unknown) {
  return typeof value === 'string' && /^https:\/\/ror\.org\/0[0-9a-hj-km-np-tv-z]{6}[0-9]{2}$/.test(value) ? value : undefined;
}

export function orcidUrl(value: unknown) {
  if (typeof value !== 'string') return undefined;
  const match = /^(?:https:\/\/orcid\.org\/)?(\d{4}-\d{4}-\d{4}-\d{3}[\dX])$/.exec(value);
  if (!match) return undefined;
  const digits = match[1].replaceAll('-', '');
  const check = (12 - [...digits.slice(0, -1)].reduce((total, digit) => (total + Number(digit)) * 2, 0) % 11) % 11;
  return digits.at(-1) === (check === 10 ? 'X' : String(check)) ? 'https://orcid.org/' + match[1] : undefined;
}

export type Institution = {
  name: string;
  ror?: string;
  openAlex?: string;
  country?: string;
  city?: string;
  website?: string;
  types: string[];
  aliases: string[];
  relationships: { name: string; ror: string; type: 'parent' | 'child' }[];
  source: 'ROR' | 'OpenAlex';
};

const rorSchema = z.object({
  id: label, names: z.array(z.object({ value: label, types: z.array(z.string()) })).min(1),
  types: z.array(label).catch([]),
  locations: z.array(z.object({ geonames_details: z.object({ country_name: optionalLabel, name: optionalLabel }).nullish() })).catch([]),
  links: z.array(z.object({ type: label, value: z.url().refine(value => value.startsWith('https://')) })).catch([]),
  relationships: z.array(z.object({ id: label, label, type: z.string() })).catch([]),
});

export function parseRorInstitutions(raw: unknown): Institution[] {
  return rows('items').parse(raw).items.flatMap(row => {
    const result = rorSchema.safeParse(row);
    if (!result.success) return [];
    const item = result.data, ror = rorId(item.id);
    if (!ror) return [];
    const name = (item.names.find(entry => entry.types.includes('ror_display')) ?? item.names[0]).value;
    return [{
      name, ror, country: item.locations[0]?.geonames_details?.country_name ?? undefined,
      city: item.locations[0]?.geonames_details?.name ?? undefined, website: item.links.find(link => link.type === 'website')?.value, types: item.types,
      aliases: [...new Set(item.names.map(entry => entry.value))].filter(value => value !== name),
      relationships: item.relationships.flatMap(entry => {
        const id = rorId(entry.id);
        return id && (entry.type === 'parent' || entry.type === 'child') ? [{ name: entry.label, ror: id, type: entry.type }] : [];
      }),
      source: 'ROR',
    }];
  });
}

const institutionSchema = z.object({ id: label, display_name: label, ror: optionalLabel, country_code: optionalLabel, type: optionalLabel });
function institutionFromOpenAlex(raw: unknown): Institution[] {
  const result = institutionSchema.safeParse(raw);
  if (!result.success) return [];
  const item = result.data, id = openAlexId(item.id, 'I');
  return id ? [{ name: item.display_name, openAlex: id, ror: rorId(item.ror), country: item.country_code ?? undefined,
    types: item.type ? [item.type] : [], aliases: [], relationships: [], source: 'OpenAlex' }] : [];
}

const taxonomy = z.object({ id: label, display_name: label });
const topicSchema = taxonomy.extend({ domain: taxonomy.nullish().catch(null), field: taxonomy.nullish().catch(null), subfield: taxonomy.nullish().catch(null) });
type Taxonomy = { id: string; name: string };
export type ScholarTopic = Taxonomy & { domain?: Taxonomy; field?: Taxonomy; subfield?: Taxonomy };
export type TopicScope = 'topic' | 'subfield' | 'field' | 'domain';

function taxonomyEntry(value: z.infer<typeof taxonomy> | null | undefined, scope: Exclude<TopicScope, 'topic'>) {
  const id = value?.id.replace('https://openalex.org/' + scope + 's/', '');
  return value && id && /^[1-9]\d{0,5}$/.test(id) ? { id, name: value.display_name } : undefined;
}

function scholarTopics(raw: unknown[]): ScholarTopic[] {
  return raw.flatMap(item => {
    const result = topicSchema.safeParse(item);
    if (!result.success) return [];
    const value = result.data, id = openAlexId(value.id, 'T');
    return id ? [{ id, name: value.display_name, domain: taxonomyEntry(value.domain, 'domain'),
      field: taxonomyEntry(value.field, 'field'), subfield: taxonomyEntry(value.subfield, 'subfield') }] : [];
  });
}

const authorSchema = z.object({
  id: label, display_name: label, orcid: optionalLabel, works_count: count, cited_by_count: count,
  summary_stats: z.object({ h_index: count }).nullish().catch(undefined),
  topics: z.array(z.unknown()).catch([]),
  affiliations: z.array(z.object({ institution: z.unknown(), years: z.array(z.number().int().min(1000).max(9999)).catch([]) })).catch([]),
  last_known_institutions: z.array(z.unknown()).catch([]),
});

export type Scholar = {
  id: string; name: string; orcid?: string; works?: number; citations?: number; hIndex?: number;
  topics: ScholarTopic[]; affiliations: (Institution & { years: number[] })[];
  activity?: { year: number; publications: number; citations?: number }[];
};

const yearlyCounts = z.object({ counts_by_year: z.array(z.object({ year: z.number().int().min(1000).max(9999),
  works_count: z.number().int().nonnegative(), cited_by_count: count })).catch([]) });

function scholarFromOpenAlex(raw: unknown): Scholar[] {
  const result = authorSchema.safeParse(raw);
  if (!result.success) return [];
  const item = result.data, id = openAlexId(item.id, 'A');
  if (!id) return [];
  const affiliations = new Map<string, Scholar['affiliations'][number]>();
  for (const entry of [...item.affiliations, ...item.last_known_institutions.map(institution => ({ institution, years: [] }))]) {
    for (const institution of institutionFromOpenAlex(entry.institution)) {
      const key = institution.openAlex!;
      const prior = affiliations.get(key);
      affiliations.set(key, { ...institution, years: [...new Set([...(prior?.years ?? []), ...entry.years])].sort((a, b) => a - b) });
    }
  }
  return [{ id, name: item.display_name, orcid: orcidUrl(item.orcid), works: item.works_count ?? undefined,
    citations: item.cited_by_count ?? undefined, hIndex: item.summary_stats?.h_index ?? undefined,
    topics: scholarTopics(item.topics), affiliations: [...affiliations.values()],
    activity: yearlyCounts.parse(raw).counts_by_year.map(row => ({ year: row.year, publications: row.works_count, citations: row.cited_by_count ?? undefined })) }];
}

export type ScholarPage<T> = { size?: number; cursor?: string | null; records: T[]; total?: number; received: number; page: number; retrievedAt: string; skipped: number };
function parsePage<T>(raw: unknown, page: number, parse: (item: unknown) => T[]): ScholarPage<T> {
  const { results, meta } = openAlexList.parse(raw);
  const records = results.flatMap(parse);
  return { records, cursor: meta?.next_cursor, total: meta?.count ?? undefined, received: results.length, page, retrievedAt: new Date().toISOString(), skipped: results.length - records.length };
}

const oa = (entity: string, params?: URLSearchParams) => openAlexHost + '/' + entity + (params ? '?' + params : '');
const checkedQuery = (value: string) => label.min(2).max(150).parse(value);
const paging = (page: number, size: number) => new URLSearchParams({ page: String(z.number().int().min(1).max(scholarPageLimit).parse(page)), per_page: String(size) });

export async function findInstitutions(input: string, signal: AbortSignal) {
  const query = checkedQuery(input);
  const params = new URLSearchParams({ query });
  try {
    return await requestProviderData('ROR', rorEndpoint + '?' + params, parseRorInstitutions, signal);
  } catch (error) {
    signal.throwIfAborted();
    if (typeof navigator !== 'undefined' && !navigator.onLine) throw error;
    return requestProviderData('OpenAlex', oa('institutions', new URLSearchParams({ search: query, per_page: '20' })),
      raw => openAlexList.parse(raw).results.flatMap(institutionFromOpenAlex), signal);
  }
}

export async function institutionById(value: string, signal: AbortSignal) {
  const ror = rorId(value);
  if (ror) {
    const matches = await requestProviderData('ROR', rorEndpoint + '?' + new URLSearchParams({ query: '"' + ror + '"' }), parseRorInstitutions, signal);
    return matches.find(item => item.ror === ror);
  }
  const id = openAlexId(value, 'I');
  if (!id) throw new Error('Invalid institution identifier.');
  return requestProviderData('OpenAlex', oa('institutions/' + id), raw => institutionFromOpenAlex(raw).find(item => item.openAlex === id), signal);
}

export async function resolveInstitution(item: Institution, signal: AbortSignal) {
  if (item.openAlex) return [item];
  const ror = rorId(item.ror);
  if (!ror) return [];
  return requestProviderData('OpenAlex', oa('institutions', new URLSearchParams({ filter: 'ror:' + ror, per_page: '20' })), raw => {
    return openAlexList.parse(raw).results.flatMap(institutionFromOpenAlex)
      .filter(match => match.ror === ror)
      .map(match => ({ ...item, name: match.name, openAlex: match.openAlex }));
  }, signal);
}

export function searchScholarTopics(query: string, signal: AbortSignal) {
  return requestProviderData('OpenAlex', oa('topics', new URLSearchParams({ search: checkedQuery(query), per_page: '12' })),
    raw => scholarTopics(openAlexList.parse(raw).results), signal);
}

export function disciplineTopics(id: string, signal: AbortSignal) {
  if (!/^[1-9]\d{0,5}$/.test(id)) throw new Error('Invalid OpenAlex field.');
  return requestProviderData('OpenAlex', oa('topics', new URLSearchParams({ filter: 'field.id:' + id, per_page: '6' })),
    raw => scholarTopics(openAlexList.parse(raw).results), signal);
}

export type ScholarMode = 'institution' | 'researcher' | 'topic';
export type ScholarSuggestion = { id: string; name: string; hint?: string; institution?: Institution };
const suggestionCache = new Map<string, { until: number; items: ScholarSuggestion[] }>();

export async function scholarSuggestions(mode: ScholarMode | 'work', query: string, signal: AbortSignal) {
  const term = checkedQuery(query), key = mode + ':' + term.toLowerCase();
  const cached = suggestionCache.get(key);
  if (cached && cached.until > Date.now()) return cached.items;
  const entity = mode === 'institution' ? 'institutions' : mode === 'researcher' ? 'authors' : mode === 'work' ? 'works' : 'topics';
  let items: ScholarSuggestion[];
  try {
    items = await requestProviderData('OpenAlex', oa('autocomplete/' + entity, new URLSearchParams({ q: term })), raw =>
      openAlexList.parse(raw).results.flatMap(entry => {
        const result = z.object({ id: label, display_name: label, hint: optionalLabel, external_id: optionalLabel }).safeParse(entry);
        if (!result.success) return [];
        const row = result.data, id = openAlexId(row.id, mode === 'institution' ? 'I' : mode === 'researcher' ? 'A' : mode === 'work' ? 'W' : 'T');
        if (!id) return [];
        const hint = row.hint?.slice(0, 140);
        const institution: Institution | undefined = mode === 'institution' ? {
          name: row.display_name, openAlex: id, ror: rorId(row.external_id), country: hint, types: [], aliases: [],
          relationships: [], source: 'OpenAlex',
        } : undefined;
        return [{ id, name: row.display_name, hint, institution }];
      }).slice(0, 7), signal);
  } catch (error) {
    signal.throwIfAborted();
    if (mode !== 'institution') throw error;
    const params = new URLSearchParams({ query: term });
    items = (await requestProviderData('ROR', rorEndpoint + '?' + params, parseRorInstitutions, signal)).slice(0, 7)
      .map(item => ({ id: item.ror!, name: item.name, hint: [item.city, item.country, item.types[0]].filter(Boolean).join(' · '), institution: item }));
  }
  signal.throwIfAborted();
  suggestionCache.delete(key);
  if (suggestionCache.size >= 48) suggestionCache.delete(suggestionCache.keys().next().value!);
  suggestionCache.set(key, { until: Date.now() + 300_000, items });
  return items;
}

export type ScholarFilters = {
  name?: string; institution?: string; country?: string;
  topic?: { scope: TopicScope; id: string };
  sort: 'default' | 'citations' | 'publications';
};
const topicFilters = { topic: 'topics.id', domain: 'topics.domain.id', field: 'topics.field.id', subfield: 'topics.subfield.id' } as const;

export function searchScholars(filters: ScholarFilters, page: number, signal: AbortSignal, size = scholarPageSize, cursor?: string) {
  const params = paging(page, z.union([z.literal(20),z.literal(50),z.literal(100)]).parse(size)), terms: string[] = [];
  if (cursor) { params.delete('page'); params.set('cursor', cursor); }
  if (filters.name) params.set('search', checkedQuery(filters.name));
  const institution = openAlexId(filters.institution, 'I');
  if (institution) terms.push('last_known_institutions.id:' + institution);
  if (filters.country && /^[A-Z]{2}$/.test(filters.country)) terms.push('last_known_institutions.country_code:' + filters.country);
  if (filters.topic) {
    const { id, scope } = filters.topic;
    if (scope === 'topic' ? openAlexId(id, 'T') : /^[1-9]\d{0,5}$/.test(id)) terms.push(topicFilters[scope] + ':' + id);
  }
  if (!filters.name && !terms.length) throw new Error('Choose an institution or topic, or enter a researcher name.');
  if (terms.length) params.set('filter', terms.join(','));
  if (filters.sort !== 'default') params.set('sort', filters.sort === 'citations' ? 'cited_by_count:desc' : 'works_count:desc');
  params.set('select', 'id,display_name,orcid,last_known_institutions,topics,works_count,cited_by_count');
  return requestProviderData('OpenAlex', oa('authors', params), raw => ({ ...parsePage(raw, page, scholarFromOpenAlex), size }), signal);
}

export function researcherById(value: string, signal: AbortSignal) {
  const id = openAlexId(value, 'A');
  if (!id) throw new Error('Invalid researcher identifier.');
  return requestProviderData('OpenAlex', oa('authors/' + id), raw => {
    const researcher = scholarFromOpenAlex(raw).find(item => item.id === id);
    if (!researcher) throw new Error('Researcher identity could not be confirmed.');
    return researcher;
  }, signal);
}

export type Years = { from: number; to: number };
export type ScholarWork = { id: string; doi?: string; date?: string; journalId?: string; issns: string[]; paper: Paper };
export function hasAuthorInstitution(raw: unknown, author: string, institution: string) {
  const entries = z.object({ authorships: z.array(z.object({
    author: z.object({ id: optionalLabel }), institutions: z.array(z.object({ id: optionalLabel })).catch([]),
  }).catch({ author: {}, institutions: [] })) }).safeParse(raw);
  return entries.success && entries.data.authorships.some(entry =>
    openAlexId(entry.author.id, 'A') === author && entry.institutions.some(item => openAlexId(item.id, 'I') === institution));
}

const workIdentity = z.object({ id: label, doi: optionalLabel,
  primary_location: z.object({ source: z.object({
    id: optionalLabel, issn_l: optionalLabel, issn_print: optionalLabel, issn_electronic: optionalLabel,
    issn: z.array(z.string()).nullish().catch(undefined),
  }).nullish() }).nullish().catch(null) });
function scholarWork(raw: unknown): ScholarWork[] {
  const result = workIdentity.safeParse(raw);
  if (!result.success) return [];
  const item = result.data, id = openAlexId(item.id, 'W'), source = item.primary_location?.source;
  if (!id) return [];
  let doi: string | undefined;
  try { if (item.doi) doi = normalizeDoi(item.doi); } catch { /* An invalid DOI is not an identity. */ }
  try {
    const [paper] = parseWorks({ results: [{ ...(raw as object), id: 'https://openalex.org/' + id, doi: doi ?? null }] });
    const issns = [...new Set([source?.issn_l, source?.issn_print, source?.issn_electronic, ...(source?.issn ?? [])]
      .filter((value): value is string => Boolean(value)))].slice(0, 12);
    const journalId = source?.id?.match(/^https:\/\/openalex\.org\/(S[1-9]\d{0,14})$/)?.[1];
    return [{ id, doi, date: paper.publicationDate, journalId, issns, paper }];
  } catch {
    return [];
  }
}

export function scholarWorks(author: string, page: number, signal: AbortSignal, years?: Years, quick = false, size = scholarPageSize) {
  const id = openAlexId(author, 'A');
  if (!id) throw new Error('Invalid researcher identifier.');
  const params = paging(page, quick ? 50 : years ? 100 : size);
  const filter = ['authorships.author.id:' + id];
  if (years) filter.push('from_publication_date:' + years.from + '-01-01', 'to_publication_date:' + years.to + '-12-31');
  params.set('filter', filter.join(','));
  params.set('sort', quick ? 'cited_by_count:desc' : 'publication_date:desc');
  if (years) params.set('select', 'id,doi,display_name,publication_year,publication_date,type,is_retracted,cited_by_count,primary_location');
  return requestProviderData('OpenAlex', oa('works', params), async raw => {
    const result = parsePage(raw, page, scholarWork);
    if (years) return result;
    const records = await Promise.all(result.records.map(async work => work.paper.venueType === 'journal' && work.issns.length
      ? { ...work, paper: { ...work.paper, journalQuartile: await findJournalQuartile(work.issns) } } : work));
    return { ...result, records, size };
  }, signal);
}

export function hasScholarPage<T>(page: ScholarPage<T>, size = page.size ?? scholarPageSize) {
  return page.cursor !== null && page.received > 0 && page.page < scholarPageLimit && (page.total == null ? page.received === size : page.page * size < page.total);
}

export function uniqueWorks(works: readonly ScholarWork[]) {
  const ids = new Set<string>(), dois = new Set<string>();
  return works.filter(work => {
    const seen = ids.has(work.id) || Boolean(work.doi && dois.has(work.doi));
    ids.add(work.id);
    if (work.doi) dois.add(work.doi);
    return !seen;
  });
}

export function scholarError(error: unknown) {
  if (error instanceof PaperSearchError) {
    if (error.status === 429 || /at its (?:free request )?limit|wait until/i.test(error.message)) return 'The data provider reached its request limit or asked Atlas to wait. Try again later.';
    if (/offline/i.test(error.message)) return 'You’re offline. Reconnect to continue. Any loaded results are still available.';
    return error.message.replace(/ Earlier papers are preserved[.;]?(?:;)?/g, ' Earlier results are preserved.');
  }
  return 'Atlas couldn’t retrieve these records. Try again.';
}
