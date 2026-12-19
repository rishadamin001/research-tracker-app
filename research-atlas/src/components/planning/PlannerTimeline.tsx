import {useStudyLabels} from '@/components/guided/studyLabels';
import { useState } from 'react';
import { conferenceTrackerKey, isSubmissionDeadline, localDateKey, savedConferencesSchema } from '@/lib/conferences';
import { milestones as defaults, planMilestones, type ResearchPlan } from '@/lib/research-plan';
import type { ToolProps } from './PlannerWorkbenchTypes';

function savedDeadlines() {
  try {
    const events = savedConferencesSchema.parse(JSON.parse(localStorage.getItem(conferenceTrackerKey) ?? '[]'));
    const today = localDateKey();
    return events.filter(event => event.status !== 'cancelled' && event.status !== 'postponed').flatMap(event =>
      event.deadlines.filter(item => !item.personal && item.date >= today && isSubmissionDeadline(item))
        .map(item => ({ ...item, venue: event.title })));
  } catch { return []; }
}

export function PlannerTimeline({ plan, patch }: ToolProps) {
  const studyLabel=useStudyLabels();
  const milestones = planMilestones(plan);
  const [tracked] = useState(savedDeadlines);
  const [picked, setPicked] = useState('');
  const [editing, setEditing] = useState('');
  const candidate = picked ? tracked[Number(picked) - 1] : undefined;
  function useTracked() {
    if (!candidate) return;
    const cutoff = candidate.cutoff?.trim() ?? '';
    const time = cutoff.match(/^((?:[01]\d|2[0-3]):[0-5]\d)(?:\s+|$)(.*)$/);
    const zone = time?.[2] ?? cutoff;
    const clearZone = /^(?:AoE|[A-Z]{2,5}|UTC[+-]\d{1,2}(?::\d{2})?|[A-Za-z_]+\/[A-Za-z_]+)$/.test(zone) ? zone : '';
    patch({ deadline: candidate.date, deadlineTime: time?.[1] ?? '', deadlineZone: clearZone });
  }
  function applyPreset(scale: number) {
    const offsets = { ...plan.offsets };
    for (const item of defaults) offsets[item.id] ??= Math.max(1, Math.round(item.days * scale));
    patch({ offsets });
  }
  function setOffset(id: keyof ResearchPlan['offsets'], days?: number) {
    if (days !== undefined && (!Number.isInteger(days) || days < 0 || days > 3650)) return;
    const offsets = { ...plan.offsets };
    if (days === undefined) delete offsets[id];
    else offsets[id] = days;
    patch({ offsets });
  }
  return <section className="panel planner-tool" aria-labelledby="plan-timeline">
    <h3 id="plan-timeline">{studyLabel("Work backward from submission")}</h3>
    <div className="planner-fields">
      <label className="field"><span>{studyLabel("Submission deadline")}</span><input type="date" min="1900-01-01" max="2200-12-31" value={plan.deadline} onChange={event => {
        if (event.target.validity.valid) patch({ deadline: event.target.value });
      }} /></label>
    </div>
    {tracked.length > 0 && <details><summary>{studyLabel("Use a deadline from My tracker")}</summary>
      <label className="field"><span>{studyLabel("Tracked submission deadline")}</span><select aria-label={studyLabel("Tracked submission deadline")} value={picked} onChange={event => setPicked(event.target.value)}>
        <option value="">{studyLabel("Select a deadline")}</option>{tracked.map((item,index) => <option key={index} value={index+1}>{item.venue} · {item.label} · {item.date}</option>)}
      </select></label>
      {candidate && <p>{candidate.date}{candidate.cutoff && ` · ${candidate.cutoff}`}. Confirm the cutoff with the organizer.</p>}
      <button type="button" className="button secondary" onClick={useTracked} disabled={!candidate}>{studyLabel("Use this date")}</button>
    </details>}
    <details><summary>{studyLabel("Exact cutoff and time zone")}</summary><div className="planner-fields two">
      <label className="field"><span>{studyLabel("Venue’s deadline time")}</span><input type="time" value={plan.deadlineTime} onChange={event => patch({ deadlineTime: event.target.value })} /></label>
      <label className="field"><span>{studyLabel("Venue’s time zone")}</span><input value={plan.deadlineZone} maxLength={80} placeholder="Example: AoE (UTC−12)" onChange={event => patch({ deadlineZone: event.target.value })} /></label>
    </div><p className="muted">Use the zone listed by the venue. Dates below are calendar dates.</p></details>
    <details><summary>{studyLabel("Planning presets")}</summary>
      <p>Use suggested lead times for milestones without a custom date.</p>
      <div className="button-row"><button type="button" className="button secondary" onClick={() => applyPreset(1)}>{studyLabel("Standard plan")}</button>
        <button type="button" className="button secondary" onClick={() => applyPreset(.5)}>{studyLabel("Shorter plan")}</button></div>
    </details>
    {!plan.deadline && <p>{studyLabel("Set a date to see the estimated schedule.")}</p>}
    <ol className="planner-milestones">
      {milestones.map(item => <li key={item.id}>
        <span><strong>{item.name}</strong>{item.date ? <time dateTime={item.date}>{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(item.date))}</time> : <small>{item.daysBefore} days before submission</small>}</span>
        <button type="button" className="text-button" aria-label={`Adjust ${item.name}`} aria-expanded={editing === item.id} onClick={() => setEditing(editing === item.id ? '' : item.id)}>{studyLabel("Adjust")}</button>
        {editing === item.id && <div className="planner-milestone-edit">
        {plan.deadline && <label className="field"><span>{studyLabel("Milestone date")}</span><input type="date" max={plan.deadline} value={item.date} onChange={event => {
          if (!event.target.validity.valid || !event.target.value) return;
          setOffset(item.id, (Date.parse(plan.deadline) - Date.parse(event.target.value)) / 86_400_000);
        }} /></label>}
        <label className="field"><span>{studyLabel("Days before deadline")}</span><input aria-label={`${item.name} days before deadline`} type="number" min={0} max={3650} step={1} placeholder={String(item.days)} value={plan.offsets[item.id] ?? ''} onChange={event => {
          if (!event.target.validity.valid) return;
          setOffset(item.id, event.target.value === '' ? undefined : event.target.valueAsNumber);
        }} /></label>
        </div>}
      </li>)}
      <li className="planner-deadline"><span><strong>{studyLabel("Submit to the venue")}</strong>{plan.deadline && <time dateTime={plan.deadline}>{plan.deadline}{plan.deadlineTime && ` · ${plan.deadlineTime}`}{plan.deadlineZone && ` ${plan.deadlineZone}`}</time>}</span></li>
    </ol>
  </section>;
}
