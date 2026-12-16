import { parseFeed } from '../src/lib/conference-feed';
import assert from 'node:assert/strict';
import test from 'node:test';
import { acceptConferenceCatalogue, calendarIcs, calendarSlots, conferences, googleCalendarUrl } from '../src/lib/conferences';
import { catalogueCountries, emptyConferenceFilters, filterConferences, filterPendingConferences, updateTrackedConference } from '../src/lib/conference-filters';

test('reviewed catalogue validates URLs and preserves the previous catalogue on rejected imports', () => {
  const event = conferences.find(item => item.id === 'idaa-2027')!;
  assert.ok(conferences.some(event => event.id === 'name-2027'));
  assert.ok(catalogueCountries(conferences).some(([code]) => code === 'BD'));
  const earlier = [event];
  for (const bad of [{ ...event, url: 'javascript:alert(1)' }, { ...event, source: 'https://example.org/\r\nATTENDEE:bad' },
    { ...event, start: '2027-02-30' }]) {
    assert.deepEqual(acceptConferenceCatalogue([bad], earlier), { accepted: false, events: earlier });
  }
  const next = { ...event, checked: '2026-12-04', status: 'cancelled' as const };
  assert.deepEqual(acceptConferenceCatalogue([event, next, { ...event, id: 'duplicate' }]).events, [next]);
  const saved = updateTrackedConference({ ...event, notes: 'My note' }, next);
  assert.equal(saved.status, 'cancelled');
  assert.equal(saved.notes, 'My note');
  assert.deepEqual(calendarSlots(saved, '2026-12-03'), []);
});

test('conference filters combine discipline, country, dates, format and known open submissions', () => {
  const filters = { ...emptyConferenceFilters, query: 'engineering dhaka', country: 'BD', discipline: 'Engineering and technology',
    format: 'hybrid', from: '2027-01-01', through: '2027-01-31', sort: 'relevance' };
  assert.deepEqual(filterConferences(conferences, filters, '2026-12-03').map(item => item.id), ['iceeict-2027']);
  assert.deepEqual(filterConferences(conferences, { ...filters, open: true }, '2026-12-03'), []);
  assert.deepEqual(filterConferences(conferences, { ...emptyConferenceFilters, format: 'online' }, '2026-12-03').map(item => item.id), ['iocas-2027']);
  assert.equal(filterConferences(conferences, emptyConferenceFilters, '2028-01-01').length, 0);
  assert.equal(filterConferences(conferences, { ...emptyConferenceFilters, showPast: true }, '2028-01-01').length, conferences.length);
});

test('calendar preserves date boundaries and verified times, folds UTF-8 and blocks field injection', () => {
  const egu = conferences.find(item => item.id === 'egu-2027')!;
  const event = { ...egu, title: 'গবেষণা, café; '.repeat(10) + '\r\nATTENDEE:injected' };
  const [attendance, deadline] = calendarSlots(event, '2026-12-03');
  assert.equal(new URL(googleCalendarUrl(attendance)).searchParams.get('dates'), '20270404/20270410');
  assert.equal(new URL(googleCalendarUrl(attendance)).searchParams.get('text'), event.title);
  assert.equal(new URL(googleCalendarUrl(deadline)).searchParams.get('dates'), '20270112T120000Z/20270112T120000Z');
  const stamp = new Date('2026-12-03T09:00:00Z');
  const file = calendarIcs(event, deadline, stamp, 3);
  assert.match(file, /DTSTAMP:20261203T090000Z\r\nDTSTART:20270112T120000Z/);
  assert.match(file, /TRIGGER:-P3D\r\nACTION:DISPLAY/);
  assert.ok(file.split('\r\n').every(line => Buffer.byteLength(line) <= 75));
  assert.ok(!file.replace(/\r\n /g, '').includes('\r\nATTENDEE:'));
  assert.ok(file.replace(/\r\n /g, '').includes('\\nATTENDEE:injected'));
  assert.notEqual(calendarIcs(event, attendance, stamp).match(/UID:[^\r]+/)?.[0], file.match(/UID:[^\r]+/)?.[0]);
  assert.match(calendarIcs(event, attendance, stamp), /DTEND;VALUE=DATE:20270410/);
  assert.doesNotMatch(calendarIcs(event, attendance, stamp, 31), /VALARM/);
});

test('new source partitions cannot replace organizer editions with leads or publish empty catalogues', () => {
  const attempted = '2026-12-12T10:00:00Z';
  const event = conferences.find(e => e.id === 'chi-2027')!;
  const lead = {...event, id: 'ccf-chi27', title: 'Alternate title', provenance: 'discovery lead'};
  const source = {organization: 'Directory', url: event.url, method: 'calendar', status: 'ok',
    attempted, success: attempted, events: [lead]};
  const raw = {version: 1, attempted, sources: {'directory-2': source}};
  const {events,duplicates} = parseFeed(raw);
  assert.equal(duplicates, 1);
  assert.deepEqual(events.find(e => e.id === event.id), event);
  assert.ok(!events.some(e => e.id === lead.id));
  assert.throws(() => parseFeed({...raw, sources: {directory: {...source, events: []}}}));
  assert.throws(() => parseFeed({...raw, sources: {'name/path': source}}));
});

test('international pending editions filter without inventing dated matches', () => {
  const pending = { id: 'test-pending', edition: 2027, title: 'Test socio-legal conference', organizer: 'Example University',
    region: 'international' as const, field: 'Law', country: 'Pakistan', countryCode: 'PK',
    reason: 'Dates conflict', url: 'https://example.org/edition' };
  const filters = { ...emptyConferenceFilters, country: 'PK', discipline: 'Law', query: 'socio legal' };
  assert.deepEqual(filterPendingConferences([pending], filters, 'all'), [pending]);
  assert.deepEqual(filterPendingConferences([pending], { ...filters, country: 'BD' }, 'all'), []);
  assert.deepEqual(filterPendingConferences([pending], { ...filters, from: '2027-01-01' }, 'all'), []);
  assert.deepEqual(filterPendingConferences([pending], { ...filters, submission: 'open' }, 'all'), []);
});

test('same-edition duplicates retain evidence and distinct co-located events', () => {
  const attempted = '2026-12-15T10:00:00Z';
  const first = { ...conferences[0], id: 'test-law-edition', title: 'Sample Academic Law Congress', city:'Sample City',
    start: '2027-11-01', end: '2027-11-02', country: 'Thailand', countryCode: 'TH', region: 'international',
    provenance: 'organizer', checked: '2026-12-15', url: 'https://example.org/law', source: 'https://example.org/organizer', deadlines: [] };
  const copy = { ...first, id: 'test-law-listing', title: 'Sample academic law congress', provenance:'discovery lead',
    url: 'https://example.org/updated-law-link', source: 'https://example.org/listing' };
  const adjacent = { ...first, id:'test-arts', title:'Sample Academic Arts Congress' };
  const next = { ...first, id:'test-law-next', start:'2028-11-01', end:'2028-11-02' };
  const partition = (events: unknown[]) => ({ organization:'Example', url:first.url, method:'Calendar', status:'ok', attempted, success:attempted, events });
  const feed = parseFeed({ version:1, attempted, sources: {
    official:partition([first, adjacent, next]), directory:partition([copy]),
  }});
  assert.equal(feed.duplicates, 1);
  assert.deepEqual(feed.events.find(event => event.id === first.id)?.sourceEvidence, [first.source, copy.source]);
  assert.ok(feed.events.some(event => event.id === adjacent.id));
  assert.ok(feed.events.some(event => event.id === next.id));
});

test('conference discovery separates outlet relationships, database status and publication sorting', () => {
  const template = conferences.find(item => item.id === 'idaa-2027')!;
  const date = '2026-12-16';
  const source = { evidence: template.url, checked: date };
  const active = { ...template, title:'Active', publications: [
    { ...source, organization:'IEEE Xplore', outlet:'Named proceedings', series:'Series A', role:'platform' as const, conditions:'Conditional submission' },
    { ...source, organization:'ACM', outlet:'Other journal', role:'invitation' as const, conditions:'Separate review' },
  ], indexing: [
    { ...source, database:'DBLP', status:'previous edition' as const, detail:'Previous edition only' },
    { ...source, database:'Scopus', status:'organizer intention' as const, detail:'Unverified coverage' },
  ] };
  const historical = { ...active, id:'history', title:'History', publications: [
    { ...active.publications[0], role:'historical proceedings' as const },
  ], indexing: undefined };
  const sponsored = { ...historical, id:'sponsor', title:'Sponsor', publications: [
    { ...active.publications[0], role:'technical sponsor' as const },
  ] };
  const unknown = { ...sponsored, id:'unknown', title:'Aardvark', publications: undefined, remotePresentation:template.url };
  const events = [unknown, sponsored, historical, active];
  const results = (filters: Partial<typeof emptyConferenceFilters>) =>
    filterConferences(events, { ...emptyConferenceFilters, ...filters }, date).map(item => item.id);
  assert.deepEqual(results({country:'BD', discipline:template.disciplines![0], publisher:'IEEE', outlet:'Series A', publicationScope:'current'}), [active.id]);
  assert.deepEqual(results({publisher:'IEEE', outlet:'Other journal'}), []);
  assert.deepEqual(results({database:'dblp', indexing:'organizer intention'}), []);
  assert.deepEqual(results({database:'scopus', indexing:'organizer intention'}), [active.id]);
  assert.deepEqual(results({publicationScope:'historical'}), [active.id, historical.id]);
  assert.deepEqual(results({publicationScope:'unavailable'}), [unknown.id, sponsored.id]);
  assert.deepEqual(results({sort:'publication'}), [active.id, historical.id, unknown.id, sponsored.id]);
  assert.equal(results({sort:'current-publication'})[0], active.id);
  assert.equal(results({sort:'remote'})[0], unknown.id);
});

test('compatible publication evidence survives replacement and tracker refresh while explicit conflicts win', () => {
  const source = conferences.find(item => item.id === 'chi-2027')!;
  const attempted = '2026-12-16T10:00:00Z';
  const latest = { ...source, checked:'2026-12-16', publications: undefined, indexing: undefined };
  const partition = (event: unknown) => ({ organization:'Organizer', url:source.url, method:'Announcement', status:'ok', attempted, success:attempted, events:[event] });
  const parse = (event: unknown) => parseFeed({ version:1, attempted, sources:{ official:partition(event) } }).events;
  const merged = parse(latest).find(item => item.id === source.id)!;
  assert.deepEqual(merged.publications, source.publications);
  assert.deepEqual(merged.indexing, source.indexing);
  const withdrawal = { ...source.publications![0], status:'withdrawn' as const, checked:latest.checked };
  const updated = updateTrackedConference(source, { ...latest, publications:[withdrawal] });
  assert.equal(updated.publications?.find(item => item.outlet === withdrawal.outlet)?.status, 'withdrawn');
  assert.equal(updated.publications?.length, source.publications?.length);
  const later = { ...latest, start:'2028-01-01', end:'2028-01-02' };
  assert.equal(updateTrackedConference(source, later), source);
  assert.equal(parse(later).filter(item => item.id.startsWith(source.id)).length, 2);
});
