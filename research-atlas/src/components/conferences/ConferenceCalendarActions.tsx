import {useGuided} from '@/components/guided/context';
import {useStudyLabels,useStudyText} from '@/components/guided/studyLabels';
import { useState } from 'react';
import { CalendarDays, ExternalLink } from 'lucide-react';
import { calendarIcs, calendarSlots, googleCalendarUrl, showDate as englishDate, type Conference } from '@/lib/conferences';
import { download } from '@/lib/storage';

export function ConferenceCalendarActions({ event, today }: { event: Conference; today: string }) {
  const studyLabel=useStudyLabels();
  const ui=useStudyText();
  const {bn}=useGuided();
  const showDate=bn ? (day:string)=>new Date(day+'T00:00:00Z').toLocaleDateString('bn-BD',{timeZone:'UTC',dateStyle:'medium'}) : englishDate;
  const slots = calendarSlots(event, today);
  const [selection, setSelection] = useState('event');
  const [reminder, setReminder] = useState('0');
  const [customDays, setCustomDays] = useState('2');
  const slot = slots.find(item => item.id === selection) ?? slots[0];
  if (!slot) return null;
  const days = Number(reminder === 'custom' ? customDays : reminder);
  const validReminder = Number.isInteger(days) && days >= (reminder === 'custom' ? 1 : 0) && days <= 30;
  return <details className="conference-calendar">
    <summary><CalendarDays size={17} aria-hidden="true" /> {ui("Add to calendar")}</summary>
    <label>{ui("Which date do you want to save?")}
      <select aria-label={ui("Which date do you want to save?")} value={slot.id} onChange={change => setSelection(change.target.value)}>
        <option value="event">{studyLabel("Conference dates")}</option>
        {slots.slice(1).map(item => <option key={item.id} value={item.id}>{item.label} · {showDate(item.start)}</option>)}
      </select>
    </label>
    <p>{ui(event.provenance === 'discovery lead' ? 'Community listing. Confirm the date and time with the organizer.' : slot.startTime ? 'Uses the organizer’s verified time.' : 'All-day entry. Check the organizer for the exact cutoff.')} {ui('Google Calendar opens an editor. Review and save it there.')}</p>
    {slot.startTime && <p>{ui('Dhaka time')} · {new Intl.DateTimeFormat(bn?'bn-BD':'en-BD', { timeZone: 'Asia/Dhaka', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(slot.startTime))}</p>}
    <label>{studyLabel("Reminder for .ics files")}<select value={reminder} onChange={change => setReminder(change.target.value)}>
      <option value="0">{studyLabel("No reminder")}</option><option value="1">{studyLabel("One day before")}</option><option value="3">{studyLabel("Three days before")}</option>
      <option value="7">{studyLabel("One week before")}</option><option value="custom">{studyLabel("Custom")}</option>
    </select></label>
    {reminder === 'custom' && <label>{ui("Days before (1–30)")}<input type="number" min="1" max="30" step="1" value={customDays} onChange={change => setCustomDays(change.target.value)} /></label>}
    <p>{ui("Imported reminders vary by calendar app. These exports do not update automatically.")}</p>
    <div className="conference-actions">
      <a className="button secondary" href={googleCalendarUrl(slot)} rel="noreferrer">{studyLabel("Open Google Calendar")} <ExternalLink size={14} aria-hidden="true" /></a>
      <button className="button secondary" type="button" disabled={!validReminder} onClick={() => download(`${event.id}-${slot.id}.ics`, calendarIcs(event, slot, new Date(), days), 'text/calendar;charset=utf-8')}>{studyLabel("Download .ics")}</button>
    </div>
  </details>;
}
