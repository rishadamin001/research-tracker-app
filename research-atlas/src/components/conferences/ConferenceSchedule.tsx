import {useStudyLabels} from '@/components/guided/studyLabels';
import { useState } from 'react';
import { showDate, shiftDate, shiftMonths, type Conference } from '@/lib/conferences';

const kinds = ['Conference dates','Abstract','Full paper','Registration','Acceptance notification','Camera-ready submission','Other milestones'];
function milestoneKind(kind = '') {
  if (kind === 'abstract') return 'Abstract';
  if (kind === 'paper') return 'Full paper';
  if (kind === 'acceptance') return 'Acceptance notification';
  if (kind === 'camera-ready') return 'Camera-ready submission';
  return /registration/i.test(kind) ? 'Registration' : 'Other milestones';
}
export function ConferenceSchedule({ events, today, timeline, open }: { events: Conference[]; today: string; timeline: boolean; open: (event: Conference) => void }) {
  const studyLabel=useStudyLabels();
  const [month,setMonth] = useState(today.slice(0,7));
  const [hidden,setHidden] = useState<string[]>([]);
  const [day,setDay] = useState('');
  const [count,setCount] = useState(30);
  const items = events.filter(e => e.status !== 'cancelled' && e.status !== 'postponed').flatMap(event => [
    {event,date:event.start,end:event.end,label:event.provenance==='discovery lead'?'Community lead · Conference dates':'Conference dates',kind:kinds[0]},
    ...event.deadlines.map(d => ({event,date:d.date,end:d.date,label:(d.personal || !event.checked ? 'Personal target · ' : event.provenance==='discovery lead'?'Community lead · ':'')+d.label+(d.track?' · '+d.track:''),kind:milestoneKind(d.kind ?? d.label)})),
  ]).filter(item => !hidden.includes(item.kind)).sort((a,b)=>a.date.localeCompare(b.date));
  function changeMonth(value: string) {
    if (!/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(value)) return;
    setMonth(value);
    setDay('');
    setCount(30);
  }
  const first = month+'-01';
  const days = new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5)),0)).getUTCDate();
  const visible = items.filter(item => timeline ? item.end >= today : day ? item.date <= day && item.end >= day : item.date <= month+'-31' && item.end >= first);
  return <section className="panel"><h2>{timeline ? 'Planning timeline' : 'Conference calendar'}</h2>
    <div className="button-row">{kinds.map(kind=><label key={kind}><input type="checkbox" checked={!hidden.includes(kind)} onChange={()=>setHidden(previous=>previous.includes(kind)?previous.filter(k=>k!==kind):[...previous,kind])} /> {kind}</label>)}</div>
    {!timeline && <><div className="button-row">
      <button className="text-button" onClick={()=>changeMonth(shiftMonths(first,-1).slice(0,7))}>{studyLabel("Previous month")}</button>
      <label>Calendar month <input type="month" value={month} onChange={e=>changeMonth(e.target.value)}/></label>
      <button className="text-button" onClick={()=>changeMonth(shiftMonths(first,1).slice(0,7))}>{studyLabel("Next month")}</button>
    </div>
    <div className="event-month">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=><small key={d}>{d}</small>)}{Array.from({length:days},(_,i)=>{const date=shiftDate(first,i); const total=items.filter(item=>item.date<=date && item.end>=date).length;
      return <button key={date} style={i===0?{gridColumnStart:(new Date(first+'T12:00:00Z').getUTCDay()+6)%7+1}:undefined} type="button" disabled={!total} aria-label={showDate(date)+' · '+total+' items'} aria-pressed={day===date} onClick={()=>setDay(day===date?'':date)}>{i+1}{total>0 && <small>{total}</small>}</button>;})}</div></>}
    {!visible.length && <p>{studyLabel("No recorded milestones in this selection.")}</p>}
    <ul>{visible.slice(0,count).map((item,i)=><li key={item.event.id+':'+i}><button className="text-button" onClick={()=>open(item.event)}>{showDate(item.date)}{item.end!==item.date && ' – '+showDate(item.end)} · {item.label} · {item.event.title}</button></li>)}</ul>
    {visible.length>count && <button className="button secondary" onClick={()=>setCount(count+30)}>{studyLabel("Show more milestones")}</button>}
  </section>;
}
