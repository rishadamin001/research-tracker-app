import {useStudyLabels,useStudyText} from '@/components/guided/studyLabels';
import { useGuided } from '../guided/context';
import { PublicationIdentity } from '@/components/shared/publication/PublicationIdentity';
import { useState } from 'react';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { Bookmark, Building2, CalendarDays, Check, Clock3, MapPin } from 'lucide-react';
import { External } from '@/components/shared/External';
import { conferenceCheckKeys, conferenceChecks, nextDeadline, shiftDate, showDate as englishDate, type Conference } from '@/lib/conferences';
import { ConferenceCalendarActions } from './ConferenceCalendarActions';
import { conferenceFeeLabel, conferenceFormats, conferenceProvenance, eventKind, hasOpenCall } from '@/lib/conference-filters';
import { indexEvidenceKey, indexingStrength, publicationKey, publicationLabel, publicationStrength } from '@/lib/conference-publications';

export function ConferenceCard({ event, today, isSaved, inTracker, scheduleChanged, onSave, onEdit }: {
  event: Conference; today: string; isSaved: boolean; inTracker: boolean; scheduleChanged?: boolean; onSave: () => void; onEdit: () => void;
}) {
  const studyLabel=useStudyLabels();
  const ui=useStudyText();
  const {bn} = useGuided();
  const showDate=bn ? (day:string)=>new Date(day+'T00:00:00Z').toLocaleDateString('bn-BD',{timeZone:'UTC',dateStyle:'medium'}) : englishDate;
  const [details,setDetails]=useState(false);
  const submission = nextDeadline(event, today, true);
  const deadline = submission ?? nextDeadline(event, today);
  const lead = event.provenance === 'discovery lead';
  const publications = [...(event.publications ?? [])].sort((a,b) => publicationStrength(b) - publicationStrength(a));
  const indexing = [...(event.indexing ?? [])].sort((a,b) => indexingStrength(b.status) - indexingStrength(a.status));
  const submitted = event.deadlines.some(item => !item.personal && (item.kind
    ? ['abstract','paper','extended','poster'].includes(item.kind)
    : /submission|abstract|paper/i.test(item.label) && !/registration/i.test(item.label)));
  const ended = event.end < today;
  const running = !ended && event.start <= today;
  const dates = event.start === event.end ? showDate(event.start) : `${showDate(event.start)} – ${showDate(event.end)}`;
  const stale = event.checked && shiftDate(event.checked, 30) < today;

  return <article className="conference-card">
    <div className="conference-card-top">
      <span className="conference-badge">{event.field || (event.region === 'bangladesh' ? 'Bangladesh' : 'International')}</span>
      <span className="conference-muted">{ui(event.status === 'cancelled' ? 'Cancelled' : event.status === 'postponed' ? 'Postponed' : ended ? 'Ended' : running ? 'In progress' : 'Upcoming')}</span>
    </div>
    <small className="conference-tier" data-lead={lead}>{ui(eventKind(event))} · {ui(conferenceProvenance(event))}</small>
    <h2>{event.title}</h2>
    {scheduleChanged && <p role="status">{ui("The organizer’s schedule or status changed. Check dates before using older calendar copies.")}</p>}
    {event.organizer && <p className="conference-icon-line conference-muted"><Building2 size={16} aria-hidden="true" />{event.organizer}</p>}
    {event.disciplines && event.disciplines.length > 1 && <small className="conference-muted">{event.disciplines.slice(1).join(' · ')}</small>}
    {event.fees?.[0] && <p className="conference-muted">{conferenceFeeLabel(event.fees[0])}</p>}
    <p className="conference-icon-line"><CalendarDays size={16} aria-hidden="true" /> {dates}</p>
    {(event.location || event.format) && <p className="conference-icon-line"><MapPin size={16} aria-hidden="true" /> {[event.location, event.format && ui(conferenceFormats[event.format])].filter(Boolean).join(' · ')}</p>}
    <div className="conference-deadline">
      <Clock3 size={17} aria-hidden="true" />
      {deadline ? <div><strong>{deadline.personal && 'Personal target · '}{deadline.label}{deadline.track && ' · '+deadline.track}</strong><span>{showDate(deadline.date)}{deadline.cutoff ? ` · ${deadline.cutoff}` : ''}</span></div>
        : <div>{studyLabel("No upcoming deadline listed")}</div>}
    </div>
    {!submission && event.checked && <small>{ui(event.submissionStatus === 'closed' ? 'Submissions closed' :
      event.submissionStatus === 'attendance only' ? 'Attendance only' : submitted ? 'Listed submission deadlines passed' : 'Submission dates unknown')}</small>}
    {submission && <small>{ui(lead ? 'Submission deadline reported by the listing' : hasOpenCall(event, today) ? 'Organizer-confirmed open call' : 'Upcoming submission deadline')}</small>}
    {event.studentEligibility && <small>{ui(event.studentEligibility === 'undergraduates' ? 'Undergraduate opportunity' : 'Students welcome')}</small>}
    {publications.length ? <div className="conference-publication">
      {publications.slice(0,2).map(route => <PublicationIdentity key={publicationKey(route)} publisher={route.organization} title={route.outlet} relationship={publicationLabel(route)} />)}
      {publications.length > 2 && <button type="button" className="text-button" aria-haspopup="dialog" onClick={() => setDetails(true)}>{bn?"প্রকাশের আরও সুযোগ":"More publication options"}</button>}
    </div> : <small className="conference-muted">{studyLabel("Publication details unavailable")}</small>}
    {indexing[0] && <small className="conference-muted">{indexing[0].database} · {indexing[0].status}</small>}
    {event.notes && <p className="conference-notes">{event.notes}</p>}
    {inTracker && <details>
      <summary>{bn?"আপনার যাচাই":"Your conference checks"}</summary>
      <p>Use “Edit tracker entry” to record sources and follow up on open questions. These notes reflect your own review.</p>
      <dl>{conferenceCheckKeys.map(key => <div key={key}><dt>{conferenceChecks[key]}</dt><dd>{event.reviewNotes?.[key] || 'Still to check'}</dd></div>)}</dl>
    </details>}
    <div className="conference-source">
      {event.url && <External href={event.url}>{ui(event.checked ? (lead || event.provenance === 'society calendar' ? 'Listed event page' : 'Organizer’s event page') : 'Saved event source')}</External>}
      <small>{bn?(event.checked?`উৎস যাচাই করা হয়েছে ${showDate(event.checked)}${stale?' · তারিখ আবার যাচাই করুন':''}`:'নিজের তালিকায় রাখা · অ্যাটলাস এই তথ্য যাচাই করেনি'):event.checked ? `Source checked ${showDate(event.checked)}${stale ? ' · Recheck dates' : ''}` : 'Personal tracker entry · details not checked by Atlas'}</small>
      {event.remotePresentation && <External href={event.remotePresentation}>{ui("Remote presentation details")}</External>}
      {event.submissionUrl && <External href={event.submissionUrl}>{ui("Online submission instructions")}</External>}
    </div>
    <div className="conference-actions">
      {inTracker ? <button type="button" className="button secondary" onClick={onEdit}>{bn?"সম্পাদনা করুন":"Edit tracker entry"}</button>
        : <button type="button" className="button secondary" disabled={isSaved} onClick={onSave}>{isSaved ? <Check size={16} aria-hidden="true" /> : <Bookmark size={16} aria-hidden="true" />}{isSaved ? (bn?"রাখা হয়েছে":"Saved") : (bn?"তালিকায় রাখুন":"Save to tracker")}</button>}
    </div>
    <button type="button" className="text-button" aria-haspopup="dialog" onClick={()=>setDetails(true)}>{bn?"বিস্তারিত":"Conference details"}</button>
    {details && <AtlasDialog title={ui("Conference details")} closeLabel={bn?'বন্ধ করুন':undefined} sheet onClose={()=>setDetails(false)}><h3>{event.title}</h3><dl className="venue-facts">
      <dt>{studyLabel("Organizer")}</dt><dd>{event.organizer || 'Check the official announcement'}</dd><dt>{studyLabel("When")}</dt><dd>{dates}</dd><dt>{studyLabel("Where")}</dt><dd>{event.location || 'Location unconfirmed'}</dd>
      <dt>{studyLabel("Disciplines")}</dt><dd>{event.disciplines?.join(', ') || event.field || 'Unspecified'}</dd>
      {event.venue && <><dt>{studyLabel("Venue")}</dt><dd>{event.venue}</dd></>}
      {event.fees?.length ? <><dt>{studyLabel("Registration rates")}</dt><dd>{event.fees.map(conferenceFeeLabel).join(' · ')}</dd></> : null}
      <dt>{studyLabel("Source check")}</dt><dd>{event.checked ? showDate(event.checked) : 'No independent check recorded'}</dd></dl>
      {publications.length ? <section className="conference-publication"><h4>{studyLabel("Publication relationships")}</h4>
        {publications.map(p => <section key={publicationKey(p)}><PublicationIdentity title={p.outlet} publisher={p.organization} relationship={publicationLabel(p)} />
          <p>{p.conditions}</p>
          {[p.series && `Series ${p.series}`, p.journal && `Journal ${p.journal}`, p.doi && `DOI ${p.doi}`, p.isbn && `ISBN ${p.isbn}`, p.issn && `ISSN ${p.issn}`].filter(Boolean).join(' · ') || null}
          <div><External href={p.evidence}>Publication evidence · {showDate(p.checked)}</External></div>
        </section>)}</section> : <p>{studyLabel("Publication details unavailable")}</p>}
      {indexing.length ? <section><h4>{studyLabel("Indexing evidence")}</h4>{indexing.map(i => <div key={indexEvidenceKey(i)}>
        <strong>{i.database} · {i.status}</strong><p>{i.detail}</p><External href={i.evidence}>Index evidence · {showDate(i.checked)}</External>
      </div>)}</section> : <p>{studyLabel("No edition-specific indexing evidence recorded.")}</p>}
      {event.deadlines.length > 0 && <ul>{event.deadlines.map((item, index) => <li key={index}>{item.personal && 'Personal target · '}{item.label}{item.track && ' · '+item.track} · {showDate(item.date)}{item.cutoff && ` · ${item.cutoff}`}</li>)}</ul>}
      {event.url && <External href={event.url}>Open event source</External>}
      {[...new Set([event.source, ...(event.sourceEvidence ?? [])])].filter((url): url is string => Boolean(url && url !== event.url))
        .map(url => <External key={url} href={url}>{url.includes('ccf-deadlines') ? 'CCFDDL community record' : 'Supporting listing'}</External>)}</AtlasDialog>}
    <ConferenceCalendarActions event={event} today={today} />
  </article>;
}
