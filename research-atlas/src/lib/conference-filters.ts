import type { PendingConference } from './conference-feed';
import { disciplines, isCalendarDate, isSubmissionDeadline, nextDeadline, shiftDate, type Conference } from './conferences';

export const conferenceFormats = { physical: 'In person', online: 'Online', hybrid: 'Hybrid' } as const;
export const emptyConferenceFilters = { query: '', provenance: '', eventType: '', publisher: '', indexing: '', deadlineThrough: '', country: '', discipline: '', format: '', from: '', through: '', open: false, submission: '', sort: 'event', showPast: false };
export type ConferenceFilters = typeof emptyConferenceFilters;

export function catalogueCountries(events: Conference[]) {
  const countries = new Map<string, string>();
  for (const event of events) if (event.countryCode && event.country) countries.set(event.countryCode, event.country);
  return [...countries].sort((a, b) => a[1].localeCompare(b[1]));
}

export function conferenceFilterError({ from, through }: ConferenceFilters) {
  if ([from, through].some(date => date && !isCalendarDate(date))) return 'Enter valid dates.';
  if (from && through && from > through) return 'The end of the date range must follow its start.';
  return '';
}

const normalize = (text: string) => text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
const synonyms: Record<string, string> = { uk: 'united kingdom', usa: 'united states', thai: 'thailand',
  'viet nam': 'vietnam', 'united states of america': 'united states' };
export function conferenceTerms(query: string) {
  const normalized = normalize(query).trim();
  return (synonyms[normalized] ?? normalized).match(/[\p{L}\p{N}]+/gu) ?? [];
}

function matchesTerm(text: string, term: string) {
  return term.length <= 3 ? text.split(/[^\p{L}\p{N}]+/u).includes(term) : text.includes(term);
}

export const submissionLabels = { open: 'Upcoming submission deadline', soon: 'Closing in 30 days', closed: 'Closed or attendance only', unknown: 'Unknown submission status' } as const;
export function conferenceSubmission(event: Conference, today: string) {
  if (event.status === 'cancelled' || event.status === 'postponed') return 'unavailable';
  const deadline = nextDeadline(event, today, true);
  if (deadline) return deadline.date <= shiftDate(today, 30) ? 'soon' : 'open';
  return event.submissionStatus || event.deadlines.some(isSubmissionDeadline) ? 'closed' : 'unknown';
}

export function filterPendingConferences(events: PendingConference[], filters: ConferenceFilters, view: string) {
  if (view === 'saved' || filters.open || (filters.submission && filters.submission !== 'unknown') ||
      filters.format || filters.publisher || filters.indexing || filters.deadlineThrough || filters.from || filters.through) return [];
  const terms = conferenceTerms(filters.query);
  return events.filter(event =>
    (view === 'all' || event.region === view) &&
    (!filters.provenance || filters.provenance === 'organizer') &&
    (!filters.eventType || filters.eventType === 'Conference') &&
    (!filters.country || filters.country === (event.countryCode ?? (event.region === 'bangladesh' ? 'BD' : 'unknown'))) &&
    (!filters.discipline || event.disciplines?.some(field => field === filters.discipline) || filters.discipline === event.field) &&
    terms.every(term => matchesTerm(normalize([event.title, event.edition, event.organizer, event.field, event.id, event.country, event.city].join(' ')), term)));
}
export function eventKind(event: Conference) {
  if (event.eventType) return event.eventType;
  if (/congress/i.test(event.title)) return 'Congress';
  if (/meeting|assembly/i.test(event.title)) return 'Research meeting';
  return /conference/i.test(event.title) ? 'Conference' : 'Other academic event';
}
export function filterConferences(events: Conference[], filters: ConferenceFilters, today: string) {
  const terms = conferenceTerms(filters.query);
  if (conferenceFilterError(filters)) return [];
  return events.flatMap(event => {
    if (filters.provenance && filters.provenance !== (event.provenance ?? (event.checked ? 'organizer' : 'personal'))) return [];
    if (filters.eventType && eventKind(event) !== filters.eventType) return [];
    const title = normalize(event.title);
    const notes = normalize([event.organizer, event.field, event.location, event.country, event.countryCode, event.city, event.venue,
      eventKind(event), event.host, event.acronym, event.id, event.start.slice(0,4), event.seriesId, ...(event.publications ?? []).flatMap(item => [item.organization,item.outlet,item.role,item.conditions,item.series,item.journal]), event.format && conferenceFormats[event.format], ...(event.topics ?? []), ...(event.disciplines ?? [])].join(' '));
    if (filters.country && (event.countryCode ?? 'unknown') !== filters.country ||
        filters.discipline && !event.disciplines?.includes(filters.discipline as typeof disciplines[number]) ||
        filters.format && event.format !== filters.format ||
        filters.from && event.end < filters.from || filters.through && event.start > filters.through ||
        !filters.showPast && event.end < today ||
        !terms.every(term => matchesTerm(title, term) || matchesTerm(notes, term))) return [];

    const activeDates = event.status !== 'cancelled' && event.status !== 'postponed';
    const submission = activeDates && nextDeadline(event, today, true);
    if (filters.publisher && !event.publications?.some(item => item.organization === filters.publisher)) return [];
    if (filters.indexing && !(event.indexing?.map(item => String(item.status)) ?? ['unverified']).includes(filters.indexing)) return [];
    if (filters.deadlineThrough && (!submission || submission.date > filters.deadlineThrough)) return [];
    if (filters.open && !submission) return [];
    if (filters.submission === 'open' ? !submission :
        filters.submission && conferenceSubmission(event, today) !== filters.submission) return [];
    return [{ event, score: terms.reduce((sum, term) => sum + (matchesTerm(title, term) ? 2 : 1), 0),
      submission: submission ? submission.date : '9999-12-31' }];
  }).sort((a, b) =>
    (filters.sort === 'relevance' ? b.score - a.score : filters.sort === 'deadline' ? a.submission.localeCompare(b.submission) : 0) ||
    a.event.start.localeCompare(b.event.start) || a.event.title.localeCompare(b.event.title)
  ).map(item => item.event);
}

export function updateTrackedConference(saved: Conference, latest?: Conference): Conference {
  if (!latest?.checked || saved.checked && latest.checked <= saved.checked) return saved;
  // Keep personal notes while showing newer organizer details. Preserve saved identity.
  const deadlines = [...latest.deadlines, ...saved.deadlines.filter(item => item.personal)];
  if (deadlines.length > 8) return saved;
  return { ...latest, id: saved.id, deadlines, notes: saved.notes, reviewNotes: saved.reviewNotes };
}

export function conferenceProvenance(event: Conference) {
  if (event.provenance === 'discovery lead') return 'Community lead · verify dates';
  if (event.provenance === 'society calendar') return 'Society listing';
  return event.checked ? 'Organizer source' : 'Personal entry';
}

export function conferenceFeeLabel(fee: NonNullable<Conference['fees']>[number]) {
  return fee.label + ' · ' + (fee.amount === 0 ? 'Free' : new Intl.NumberFormat(undefined, {
    style: 'currency', currency: fee.currency, currencyDisplay: 'code',
  }).format(fee.amount));
}
