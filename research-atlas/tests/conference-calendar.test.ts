import assert from 'node:assert/strict';
import test from 'node:test';
import { acceptConferenceCatalogue, calendarIcs, calendarSlots, conferences, googleCalendarUrl } from '../src/lib/conferences';
import { catalogueCountries, emptyConferenceFilters, filterConferences, updateTrackedConference } from '../src/lib/conference-filters';

test('reviewed catalogue validates URLs and preserves the previous catalogue on rejected imports', () => {
  const event = conferences.find(item => item.id === 'idaa-2027')!;
  assert.equal(conferences.length, 18);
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
  assert.equal(filterConferences(conferences, { ...emptyConferenceFilters, showPast: true }, '2028-01-01').length, 18);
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
