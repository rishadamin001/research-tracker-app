import { z } from 'zod';
import { acceptConferenceCatalogue, conferences, conferenceSchema, safeConferenceUrl } from './conferences';

const dateTime = z.iso.datetime({ offset: true });
const partition = z.object({
  organization: z.string().max(200), url: z.string().refine(value => Boolean(safeConferenceUrl(value))),
  method: z.string().max(80), status: z.string().max(160), success: dateTime.optional(), attempted: dateTime,
  pending: z.array(z.object({id:z.string().max(100),title:z.string().max(200),edition:z.number().int(),region:z.enum(['bangladesh','international']),field:z.string().max(100),organizer:z.string().max(200),reason:z.string().max(400),url:z.string().refine(value=>Boolean(safeConferenceUrl(value)))})).max(100).default([]),
  events: z.array(conferenceSchema).max(2000),
});
const feed = z.object({version: z.literal(1), attempted: dateTime, sources: z.object({egu: partition, assa: partition, icerie: partition, itd: partition, icmria: partition})});
export function parseFeed(raw: unknown) {
  const parsed = feed.parse(raw);
  const merged = new Map(conferences.map(event => [event.id, event]));
  for (const source of Object.values(parsed.sources)) {
    if (!source.events.length && !source.pending.length && source.success) throw Error('Empty successful source');
    if (!source.events.length) continue;
    const checked = acceptConferenceCatalogue(source.events);
    if (!checked.accepted || checked.events.length !== source.events.length) throw Error('Invalid source partition');
    for (const event of checked.events) {
      const old = merged.get(event.id);
      merged.set(event.id, {...old, ...event, disciplines: [...new Set([...(old?.disciplines ?? []), ...(event.disciplines ?? [])])], deadlines: event.deadlines.length ? event.deadlines : old?.deadlines ?? []});
    }
  }
  return {events: [...merged.values()], sources: Object.values(parsed.sources), attempted: parsed.attempted};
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
