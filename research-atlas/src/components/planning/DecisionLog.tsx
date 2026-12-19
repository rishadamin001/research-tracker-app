import {useStudyLabels} from '@/components/guided/studyLabels';
import { useState } from 'react';
import { BookOpen, ClipboardList, FileSearch, FileText, PenLine, Workflow } from 'lucide-react';
import { ChoiceCards, type AtlasOption } from '@/components/shared/ChoiceCards';
import type { Project } from '@/lib/model';

const categories: readonly AtlasOption<string>[] = [
  { value: 'question', label: 'Changed my question', icon: PenLine },
  { value: 'method', label: 'Changed my method', icon: Workflow },
  { value: 'evidence', label: 'Reconsidered evidence', icon: FileSearch },
  { value: 'papers', label: 'Updated my literature selection', icon: BookOpen },
  { value: 'publication', label: 'Changed my publication plan', icon: FileText },
  { value: 'other', label: 'Other', icon: ClipboardList },
];
const reasons: Record<string,string[]> = {
  question: ['Narrow the scope', 'Clarify a term', 'Reflect accessible evidence'],
  method: ['Use a feasible method', 'Address a limitation', 'Respond to ethics or access advice'],
  evidence: ['A source conflicts with a finding', 'A claim needs more support', 'A locator or interpretation changed'],
  papers: ['Revise inclusion criteria', 'Add relevant literature', 'Remove a duplicate'],
  publication: ['Change target venue', 'Adjust the schedule', 'Respond to feedback'],
};

export function DecisionLog({ project, update, direct }: {
  project: Project; update: (patch: Partial<Project>) => void; direct: boolean;
}) {
  const studyLabel=useStudyLabels();
  const [category, setCategory] = useState('');
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [edited, setEdited] = useState(false);
  const selected = categories.find(item => item.value === category);
  function chooseReason(value: string) {
    setReason(value);
    if (!edited) setNote(value ? `${selected?.label} · ${value}` : selected?.label ?? '');
  }
  function record() {
    if (!note.trim()) return;
    update({ decisions: [...project.decisions.slice(-299), { at: new Date().toISOString(), note: note.trim() }] });
    setCategory(''); setNote(''); setReason(''); setEdited(false);
  }
  return <details className="panel"><summary>{studyLabel("Decision log")}</summary>
    {!direct && <ChoiceCards studyOptions label="What changed?" options={categories} selected={category ? [category] : []}
      onChoose={value => {
        setCategory(value); setReason('');
        if (!edited) setNote(value === 'other' ? '' : categories.find(item => item.value === value)?.label ?? '');
      }} />}
    {!direct && reasons[category] && <ChoiceCards studyOptions label="Why did it change? (optional)"
      options={reasons[category].map(value => ({ value, label:value }))} selected={reason ? [reason] : []} onChoose={chooseReason} />}
    {(direct || selected || edited) && <form className="decision-form" onSubmit={event => { event.preventDefault(); record(); }}>
      <label className="field"><span>{studyLabel("Decision and rationale")}</span><input value={note} onChange={event => { setEdited(true); setNote(event.target.value); }} maxLength={20000} /></label>
      <button className="button secondary" disabled={!note.trim()}>{studyLabel("Record decision")}</button>
    </form>}
    {project.decisions.length > 0 && <ol className="decision-log" aria-label="Recorded decisions">{[...project.decisions].reverse().map((entry,index) =>
      <li key={`${entry.at}-${index}`}><time dateTime={entry.at}>{new Date(entry.at).toLocaleString()}</time><p>{entry.note}</p></li>)}</ol>}
  </details>;
}
