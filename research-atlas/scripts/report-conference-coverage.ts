import { readFileSync } from 'node:fs';
import { parseFeed } from '../src/lib/conference-feed';
import { isCalendarDate, isSubmissionDeadline, localDateKey, nextDeadline } from '../src/lib/conferences';
import { conferenceSubmission, hasOpenCall } from '../src/lib/conference-filters';
import { isCurrentPublication, isHistoricalPublication } from '../src/lib/conference-publications';

const date = process.argv[2] ?? localDateKey();
if (!isCalendarDate(date)) throw Error('Use a valid ISO report date.');
const raw: unknown = JSON.parse(readFileSync(process.argv[3] ?? 'public/data/conferences-v1.json', 'utf8'));
const { events, sources, duplicates } = parseFeed(raw);
const upcoming = events.filter(event => event.end >= date && event.status !== 'cancelled' && event.status !== 'postponed');
const counts = (values: string[]) => {
  const result: Record<string, number> = {};
  for (const value of values) result[value] = (result[value] ?? 0) + 1;
  return Object.fromEntries(Object.entries(result).sort(([a], [b]) => a.localeCompare(b)));
};
console.log(JSON.stringify({
  asOf: date, unique: events.length, upcoming: upcoming.length, duplicates,
  openSubmissions: upcoming.filter(event => nextDeadline(event, date, true, Date.parse(date + 'T00:00:00Z'))).length,
  verifiedOpenCalls: upcoming.filter(event => hasOpenCall(event, date, Date.parse(date + 'T00:00:00Z'))).length,
  verifiedRemotePresentation: upcoming.filter(event => event.remotePresentation).length,
  verifiedRemoteOpenCalls: upcoming.filter(event => event.remotePresentation && hasOpenCall(event, date, Date.parse(date + 'T00:00:00Z'))).length,
  knownSubmissionDeadlines: upcoming.filter(event => event.deadlines.some(isSubmissionDeadline)).length,
  unknownSubmissionStatus: upcoming.filter(event => conferenceSubmission(event, date) === 'unknown').length,
  publication: {
    sourceRecordsWithRelationships: sources.flatMap(source => source.events).filter(event => event.publications?.length).length,
    eventsWithRelationships: upcoming.filter(event => event.publications?.length).length,
    currentEditionOpportunities: upcoming.filter(event => event.publications?.some(isCurrentPublication)).length,
    previousEditionEvidence: upcoming.filter(event => event.publications?.some(isHistoricalPublication) ||
      event.indexing?.some(item => item.status === 'previous edition')).length,
    exactEditionIndexEvidence: upcoming.filter(event => event.indexing?.some(item => item.status === 'exact edition')).length,
    verifiedSeriesIndexEvidence: upcoming.filter(event => event.indexing?.some(item => item.status === 'series only')).length,
    verifiedPreviousIndexEvidence: upcoming.filter(event => event.indexing?.some(item => item.status === 'previous edition')).length,
    bangladeshCurrentEditionOpportunities: upcoming.filter(event => event.countryCode === 'BD' && event.publications?.some(isCurrentPublication)).length,
  },
  automatedSources: sources.filter(source => source.frequency !== 'manual review').length,
  reviewedSources: sources.filter(source => source.frequency === 'manual review').length,
  sourceRecords: sources.reduce((total, source) => total + source.events.length, 0),
  ccfddl: sources.find(source => source.organization === 'CCFDDL contributors')?.events.length ?? 0,
  provenance: counts(upcoming.map(event => event.provenance ?? (event.checked ? 'organizer' : 'unknown'))),
  disciplines: counts(upcoming.flatMap(event => event.disciplines ?? [])),
  countries: counts(upcoming.map(event => event.countryCode ?? 'unknown')),
  sources: sources.map(source => ({ organization: source.organization, events: source.events.length, pending: source.pending.length, status: source.status })),
}, null, 2));
