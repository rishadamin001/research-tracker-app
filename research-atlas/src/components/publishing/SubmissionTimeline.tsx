import {useStudyLabels} from '@/components/guided/studyLabels';
import { useState } from 'react';
import { localDateKey } from '@/lib/conferences';
import { submissionStages } from '@/lib/project-tools';
import type { Project } from '@/lib/model';

export function SubmissionTimeline({ project, update }: {project:Project; update:(patch:Partial<Project>)=>void}) {
  const studyLabel=useStudyLabels();
  const [venue, setVenue] = useState(project.researchPlan.venue);
  const [reference, setReference] = useState('');
  const [date, setDate] = useState(localDateKey);
  const [stage, setStage] = useState<typeof submissionStages[number]>('Preparing');
  const entries = project.submissions ?? [];
  const replies = project.researchPlan.reviewerResponses;
  return <details className="atlas-tools"><summary>Submission timeline · {entries.length} updates</summary>
    <p>{replies.filter(r => r.response.trim() && r.location.trim()).length} of {replies.length} reviewer replies include a response and location.</p>
    <div className="tool-grid">
      <label className="field">{studyLabel("Submission venue")}<input list="shortlist" maxLength={300} value={venue} onChange={e => setVenue(e.target.value)} /></label>
      <datalist id="shortlist">{project.journalCandidates.map(j => <option key={j.id} value={j.title} />)}</datalist>
      <label className="field">{studyLabel("Manuscript reference")}<input maxLength={150} value={reference} onChange={e => setReference(e.target.value)} /></label>
      <label className="field">{studyLabel("Submission stage")}<select value={stage} onChange={e => setStage(e.target.value as typeof stage)}>{submissionStages.map(s => <option key={s}>{s}</option>)}</select></label>
      <label className="field">{studyLabel("Stage date")}<input type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
    </div>
    <button className="button" disabled={!venue.trim() || !/^\d{4}-\d\d-\d\d$/.test(date) || entries.length >= 100} onClick={() => update({
      submissions:[{id:crypto.randomUUID(), venue:venue.trim(), reference, stage, date}, ...entries]
    })}>{studyLabel("Record status")}</button>
    {entries.slice().sort((a,b) => b.date.localeCompare(a.date)).map(item => <article key={item.id}>{item.date} · {item.venue} · {item.reference} · <strong>{item.stage}</strong>
      <button className="text-button" onClick={() => update({submissions:entries.filter(i => i !== item)})}>{studyLabel("Remove update")}</button></article>)}
  </details>;
}
