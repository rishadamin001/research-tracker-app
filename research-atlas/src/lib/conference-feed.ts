import { z } from 'zod';
import { acceptConferenceCatalogue, conferences, conferenceSchema, disciplines, safeConferenceUrl, type Conference } from './conferences';
import { conferenceEdition, mergePublicationEvidence } from './conference-publications';

const dateTime = z.iso.datetime({ offset: true });
const sourceLink = z.string().refine(value => Boolean(safeConferenceUrl(value)));
const pendingConference = z.object({
  id: z.string().max(100), title: z.string().max(200), edition: z.number().int(),
  region: z.enum(['bangladesh','international']), field: z.string().max(100), organizer: z.string().max(200),
  country: z.string().max(80).optional(), city: z.string().max(100).optional(),
  countryCode: z.string().regex(/^[A-Z]{2}$/).optional(),
  disciplines: z.array(z.enum(disciplines)).max(disciplines.length).optional(),
  reason: z.string().max(400), url: sourceLink,
});
export type PendingConference = z.infer<typeof pendingConference>;
const partition = z.object({
  broad: z.boolean().optional(), organization: z.string().max(200), url: sourceLink,
  method: z.string().max(80), status: z.string().max(160), success: dateTime.optional(), attempted: dateTime,
  area: z.string().max(100).optional(), discipline: z.string().max(100).optional(), frequency: z.string().max(80).optional(),
  access: z.string().max(200).optional(), verification: z.string().max(200).optional(),
  pending: z.array(pendingConference).max(100).default([]), events: z.array(conferenceSchema).max(2000),
});
const registry = z.record(z.string().regex(/^[a-z][a-z0-9-]{0,39}$/), partition)
  .refine(sources => Object.keys(sources).length > 0 && Object.keys(sources).length <= 64);
const feed = z.object({version: z.literal(1), attempted: dateTime, sources: registry});

// Confirmed identities take precedence over lower-tier calendars. Only reviewed
// aliases are reconciled when event URLs and titles both differ.
const aliases = new Map([['ccf-aaai27','aaai-2027'], ['ccf-chi27','chi-2027'], ['ccf-icml27','icml-2027'], ['sust-icss-2027','icss-2027']]);
const normalizedIdentity = (value: string) => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
function identityKeys(event: Conference) {
  const url = new URL(event.url);
  url.hash = '';
  for (const key of [...url.searchParams.keys()]) if (/^utm_/i.test(key)) url.searchParams.delete(key);
  url.searchParams.sort();
  const time = [event.start, event.end, normalizedIdentity(event.title)].join('|');
  const place = normalizedIdentity(event.city || event.location);
  return [url.href.replace(/\/$/, '') + '|' + time,
    ...(event.countryCode && place ? [event.countryCode + '|' + place + '|' + time] : [])];
}

function evidenceRank(event: Conference) {
  return (event.provenance ?? 'organizer') === 'organizer' ? 2 : event.provenance === 'society calendar' ? 1 : 0;
}

export function parseFeed(raw: unknown) {
  const parsed = feed.parse(raw);
  const sources = Object.values(parsed.sources);
  if (!sources.some(source => source.success && source.events.length)) throw Error('No usable dated source');
  const merged = new Map(conferences.map(event => [event.id, event]));
  const identities = new Map(conferences.flatMap(event => identityKeys(event).map(key => [key, event.id] as const)));
  let duplicates = 0;
  // Process reviewed pages first so equally recent same-tier live organizer data wins.
  for (const source of [...sources].sort((a, b) => Number(b.frequency === 'manual review') - Number(a.frequency === 'manual review'))) {
    if (!source.events.length && !source.pending.length && source.success) throw Error('Empty successful source');
    if (!source.events.length) continue;
    const checked = acceptConferenceCatalogue(source.events);
    if (!checked.accepted || checked.events.length !== source.events.length) throw Error('Invalid source partition');
    for (const event of checked.events) {
      const keys = identityKeys(event);
      let id = aliases.get(event.id) ?? (merged.has(event.id) ? event.id : keys.map(key => identities.get(key)).find(Boolean)) ?? event.id;
      const existing = merged.get(id);
      if (existing && conferenceEdition(existing) !== conferenceEdition(event)) {
        // Some sources reuse an identity across years. Keep the editions separate.
        const editionSuffix = '-' + conferenceEdition(event);
        id = event.id.slice(0, 100 - editionSuffix.length) + editionSuffix;
      }
      const old = merged.get(id);
      if (id === 'ccf-cvpr27' && event.url === 'https://cvpr.thecvf.com/Conferences/2027') {
        event.indexing = [...(event.indexing ?? []), { database:'DBLP', status:'previous edition', checked:'2026-12-12',
          evidence:'https://dblp.org/db/conf/cvpr/cvpr2025.html', detail:'The 2025 proceedings are listed. Future coverage is unverified.' } as const].slice(0,12);
      }
      if (id === 'ccf-miccai27' && event.url === 'https://conferences.miccai.org/2027/en/') {
        event.publications = [...(event.publications ?? []), { organization:'Springer Nature', outlet:'MICCAI 2025 · Lecture Notes in Computer Science',
          role:'historical proceedings', checked:'2026-12-12', conditions:'Previous edition only. The 2027 publisher is unverified.',
          evidence:'https://conferences.miccai.org/2025/files/downloads/MICCAI2025-Program-Book.pdf#page=4' } as const].slice(0,12);
      }
      for (const key of keys) identities.set(key, id);
      if (!old) { merged.set(id, { ...event, id }); continue; }
      duplicates++;
      const preferred = evidenceRank(event) > evidenceRank(old) ||
        (evidenceRank(event) === evidenceRank(old) && (event.checked ?? '') >= (old.checked ?? '')) ? event : old;
      const alternative = preferred === event ? old : event;
      const sameDates = preferred.start === alternative.start && preferred.end === alternative.end;
      const preserveDetails = sameDates && evidenceRank(preferred) === evidenceRank(alternative) &&
        (event.id === old.id || aliases.get(event.id) === old.id);
      const deadlines = [...preferred.deadlines];
      if (preserveDetails) for (const prior of alternative.deadlines) {
        if (deadlines.length < 8 && !deadlines.some(item => item.label === prior.label && item.track === prior.track)) deadlines.push(prior);
      }
      const sourceEvidence = [...new Set([preferred.source || preferred.url, alternative.source || alternative.url,
        ...(preferred.sourceEvidence ?? []), ...(alternative.sourceEvidence ?? [])])].slice(0, 12);
      merged.set(id, {
        ...(preserveDetails ? alternative : undefined), ...preferred, id, deadlines, ...(sourceEvidence.length > 1 ? { sourceEvidence } : {}),
        ...mergePublicationEvidence(preferred, alternative),
        disciplines: preserveDetails ? [...new Set([...(preferred.disciplines ?? []), ...(alternative.disciplines ?? [])])] : preferred.disciplines,
      });
    }
  }
  return {events: [...merged.values()], sources, attempted: parsed.attempted, duplicates};
}
export const feedPath = 'https://raw.githubusercontent.com/rishadamin001/research-tracker-app/main/research-atlas/public/data/conferences-v1.json';
export async function readFeed(url: string, signal: AbortSignal) {
  const res = await fetch(url,{signal, credentials:'omit', referrerPolicy:'no-referrer', redirect:'error'});
  if (!res.ok || !res.body) throw Error('Catalogue unavailable');
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let size = 0, text = '';
  while (true) {
    const {done, value} = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 2_000_000) { await reader.cancel(); throw Error('Catalogue too large'); }
    text += decoder.decode(value,{stream:true});
  }
  text += decoder.decode();
  return { data: parseFeed(JSON.parse(text)), text };
}
