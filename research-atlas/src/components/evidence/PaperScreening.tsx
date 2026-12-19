import {useStudyLabels} from '@/components/guided/studyLabels';
import { decisionLabels, screeningEventLimit, screeningStages, type ScreeningCriterion, type ScreeningDraft, type ScreeningEvent } from '@/lib/evidence-ledger';
import { type Paper } from '@/lib/model';

export function PaperScreening({ paper, criteria, onDraft, onRecord, quickActions = false, compact = false }: {
  paper: Paper;
  criteria: ScreeningCriterion[];
  onDraft: (draft: ScreeningDraft) => void;
  onRecord: (event: ScreeningEvent) => void;
  quickActions?: boolean;
  compact?: boolean;
}) {
  const studyLabel=useStudyLabels();
  const history = paper.screeningEvents ?? [];
  const latest = history.at(-1);
  const draft: ScreeningDraft = paper.screeningDraft ?? {
    reason: paper.reason,
    stage: latest?.stage ?? 'title_abstract',
    criterionId: latest?.criterion?.id ?? '',
    reviewer: latest?.reviewer === 'Local reviewer' ? '' : latest?.reviewer ?? '',
  };
  const { reason, stage, reviewer, criterionId } = draft;
  const locked = history.length >= screeningEventLimit;
  const criterion = criteria.find(item => item.id === criterionId);

  function record(decision: ScreeningEvent['decision']) {
    if (locked || (decision !== 'unreviewed' && !reason.trim())) return;
    onRecord({
      id: crypto.randomUUID(),
      at: new Date().toISOString(),
      stage,
      decision,
      reason: reason.trim(),
      reviewer: reviewer.trim() || 'Local reviewer',
      sourceReference: [paper.source, paper.doi || paper.id].filter(Boolean).join(' · ').slice(0, 1200),
      criterion,
    });
  }

  return <>
    <fieldset disabled={locked} className="evidence-ledger-fields">
      <legend>{studyLabel("Record a screening decision")}</legend>
      {!compact && <p>Write a reason, then choose Include, Maybe or Exclude. Each choice saves a dated decision.</p>}
      <label className="field"><span>{studyLabel("Decision reason")}</span><textarea aria-label={studyLabel("Decision reason")} maxLength={20000} rows={2} placeholder="Example: The abstract does not identify the study population." value={reason} onChange={event => onDraft({ ...draft, reason: event.target.value })} /></label>
      {quickActions && <div className="button-row" role="group" aria-label="Quick source review actions">{(['include', 'maybe', 'exclude'] as const).map(decision => <button key={decision} type="button" className="button secondary small" aria-pressed={paper.decision === decision} disabled={!reason.trim()} onClick={() => record(decision)}>{decision === 'include' ? 'Include' : decision === 'exclude' ? 'Exclude' : 'Maybe'}</button>)}</div>}
      <label className="field"><span>{studyLabel("Screening stage")}</span><select aria-label={studyLabel("Screening stage")} value={stage} onChange={event => onDraft({ ...draft, stage: event.target.value === 'full_text' ? 'full_text' : 'title_abstract' })}>
        {Object.entries(screeningStages).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select></label>
      <label className="field"><span>{studyLabel("Screening criterion")}</span><select aria-label={studyLabel("Screening criterion")} value={criterion?.id ?? ''} onChange={event => onDraft({ ...draft, criterionId: event.target.value })}>
        <option value="">{studyLabel("No saved criterion selected")}</option>
        {criteria.map(item => <option key={item.id} value={item.id}>{item.kind === 'include' ? 'Include' : 'Exclude'} · {item.rule}</option>)}
      </select></label>
      <label className="field"><span>{studyLabel("Reviewer name or initials")}</span><input maxLength={120} value={reviewer} placeholder="Local reviewer" onChange={event => onDraft({ ...draft, reviewer: event.target.value })} /></label>
      <label className="field"><span>{studyLabel("Screening decision")}</span><select aria-label={studyLabel("Screening decision")} value={paper.decision} onChange={event => record(event.target.value as ScreeningEvent['decision'])}>
        <option value="unreviewed">{studyLabel("Unreviewed")}</option>
        <option value="include" disabled={!reason.trim() && paper.decision !== 'include'}>{studyLabel("Include")}</option>
        <option value="exclude" disabled={!reason.trim() && paper.decision !== 'exclude'}>{studyLabel("Exclude")}</option>
        <option value="maybe" disabled={!reason.trim() && paper.decision !== 'maybe'}>{studyLabel("Maybe")}</option>
      </select></label>
      {paper.decision !== 'unreviewed' && <button type="button" className="button secondary small" disabled={!reason.trim()} onClick={() => record(paper.decision)}>{studyLabel("Record current decision again")}</button>}
    </fieldset>
    {locked && <p role="status">This paper has 60 recorded decisions. Export a backup to preserve the complete history.</p>}
    <details>
      <summary>Decision history ({history.length})</summary>
      {history.length > 0 ? <ol className="evidence-ledger-list">{history.slice().reverse().map(entry => <li key={entry.id}>
        <strong>{decisionLabels[entry.decision]}</strong> · {screeningStages[entry.stage]} · {entry.reviewer} · <time dateTime={entry.at}>{new Date(entry.at).toLocaleString()}</time>
        {entry.criterion && <div>Criterion · {entry.criterion.kind === 'include' ? 'Include' : 'Exclude'} · {entry.criterion.rule}</div>}
        {entry.reason && <p>{entry.reason}</p>}
        <small>Source record · {entry.sourceReference || 'Unavailable'}</small>
      </li>)}</ol> : <p>{paper.decision === 'unreviewed' ? 'Decisions appear here after recording.' : `Existing decision · ${decisionLabels[paper.decision]}. ${paper.reason}`}</p>}
    </details>
  </>;
}
