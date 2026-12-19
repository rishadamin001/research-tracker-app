import {useStudyLabels} from '@/components/guided/studyLabels';
import { useState, type FormEvent } from 'react';
import { decisionLabels, screeningEventLimit, screeningStages, type ScreeningEvent } from '@/lib/evidence-ledger';
import type { Paper, Project } from '@/lib/model';
import { ReferencePageButtons } from '@/components/references/ReferencePageButtons';

type Decision = Exclude<ScreeningEvent['decision'], 'unreviewed'>;
type Batch = Map<string, { before: Paper; event: ScreeningEvent }>;
const pageSize = 20;

export function BulkScreening({ project, update }: { project: Project; update: (patch: Partial<Project>) => void }) {
  const studyLabel=useStudyLabels();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [decision, setDecision] = useState<Decision>('include');
  const [stage, setStage] = useState<ScreeningEvent['stage']>('title_abstract');
  const [reason, setReason] = useState('');
  const [batch, setBatch] = useState<Batch>();
  const [message, setMessage] = useState('');
  const counts = new Map<string, number>();
  for (const paper of project.papers) counts.set(paper.id, (counts.get(paper.id) ?? 0) + 1);
  // Leave room for both the decision and a dated undo entry.
  const eligible = project.papers.filter(paper => paper.id.trim() && counts.get(paper.id) === 1 &&
    (paper.screeningEvents?.length ?? 0) <= screeningEventLimit - 2);
  const term = query.trim().toLowerCase();
  const matching = eligible.filter(paper => [paper.title, paper.authors, paper.doi, paper.journal].some(text => text?.toLowerCase().includes(term)));
  const chosen = eligible.filter(paper => selected.has(paper.id));
  const pageCount = Math.ceil(matching.length / pageSize);
  const currentPage = Math.min(page, Math.max(0, pageCount - 1));

  function apply(event: FormEvent) {
    event.preventDefault();
    if (!chosen.length || !reason.trim()) return;
    const at = new Date().toISOString();
    const next: Batch = new Map(chosen.map(before => [before.id, { before, event: {
      id: crypto.randomUUID(), at, decision, stage, reason: reason.trim(), reviewer: 'Local reviewer',
      sourceReference: [before.source, before.doi || before.id].filter(Boolean).join(' · ').slice(0, 1200),
    } }]));
    update({
      papers: project.papers.map(paper => {
        const saved = next.get(paper.id)?.event;
        return saved ? { ...paper, decision, reason: saved.reason, screeningDraft: undefined, screeningEvents: [...(paper.screeningEvents ?? []), saved] } : paper;
      }),
      decisions: [...project.decisions.slice(-299), { at, note: `Bulk screening: ${decisionLabels[decision]} applied to ${next.size} sources.` }],
    });
    setSelected(new Set());
    setBatch(next);
    setMessage(`Decision applied to ${next.size} sources.`);
  }

  function undo() {
    if (!batch) return;
    const at = new Date().toISOString();
    let restored = 0;
    const papers = project.papers.map(paper => {
      const entry = batch.get(paper.id);
      const history = paper.screeningEvents ?? [];
      if (!entry || counts.get(paper.id) !== 1 || history.at(-1)?.id !== entry.event.id ||
        history.length >= screeningEventLimit || paper.screeningDraft) return paper;
      restored++;
      const { decision: previousDecision, reason: previousReason, screeningDraft } = entry.before;
      return { ...paper, decision: previousDecision, reason: previousReason, screeningDraft, screeningEvents: [...history, {
        ...entry.event, id: crypto.randomUUID(), at, decision: previousDecision,
        reason: `Undid bulk decision. Previous reason: ${previousReason}`.slice(0, 20000),
      }] };
    });
    if (restored) update({ papers, decisions: [...project.decisions.slice(-299), { at, note: `Undid bulk screening for ${restored} sources.` }] });
    setMessage(restored === batch.size ? `Restored ${restored} previous decisions.` :
      `Restored ${restored} of ${batch.size} previous decisions. Sources changed since the bulk decision were skipped.`);
    setBatch(undefined);
  }

  return <details className="panel">
    <summary>{studyLabel("Screen multiple papers")}</summary>
    <form onSubmit={apply}>
      <label className="field"><span>{studyLabel("Find papers for bulk screening")}</span><input type="search" value={query} onChange={event => { setQuery(event.target.value); setPage(0); }} /></label>
      <div className="button-row">
        <button type="button" className="button secondary small" disabled={!matching.length} onClick={() => setSelected(new Set([...selected, ...matching.map(paper => paper.id)]))}>{studyLabel("Select all matching papers")}</button>
        <button type="button" className="button secondary small" disabled={!selected.size} onClick={() => setSelected(new Set())}>{studyLabel("Clear selection")}</button>
      </div>
      {matching.slice(currentPage * pageSize, (currentPage + 1) * pageSize).map(paper => <label key={paper.id} className="reference-select">
        <input type="checkbox" checked={selected.has(paper.id)} onChange={event => {
          const next = new Set(selected);
          if (event.target.checked) next.add(paper.id);
          else next.delete(paper.id);
          setSelected(next);
        }} /> <span>{paper.title} · {decisionLabels[paper.decision]}</span>
      </label>)}
      <ReferencePageButtons name="Bulk screening pages" page={currentPage} total={pageCount} onChange={setPage} />
      <p role="status">{chosen.length} selected · {matching.length} matching papers</p>
      {eligible.length < project.papers.length && <p className="muted">Papers need a unique ID and room in their decision history to use bulk screening.</p>}
      <div className="two-col">
        <label className="field"><span>{studyLabel("Bulk decision")}</span><select value={decision} onChange={event => setDecision(event.target.value as Decision)}>
          <option value="include">{studyLabel("Include")}</option><option value="maybe">{studyLabel("Maybe")}</option><option value="exclude">{studyLabel("Exclude")}</option>
        </select></label>
        <label className="field"><span>{studyLabel("Material reviewed for selected papers")}</span><select value={stage} onChange={event => setStage(event.target.value as ScreeningEvent['stage'])}>
          {Object.entries(screeningStages).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select></label>
      </div>
      <label className="field"><span>{studyLabel("Reason for all selected papers")}</span><textarea required maxLength={20000} rows={2} value={reason} onChange={event => setReason(event.target.value)} /></label>
      <div className="button-row">
        <button type="submit" className="button" disabled={!chosen.length || !reason.trim()}>{studyLabel("Apply bulk decision")}</button>
        {batch && <button type="button" className="button secondary" onClick={undo}>{studyLabel("Undo last bulk decision")}</button>}
      </div>
      {message && <p role="status">{message}</p>}
    </form>
  </details>;
}
