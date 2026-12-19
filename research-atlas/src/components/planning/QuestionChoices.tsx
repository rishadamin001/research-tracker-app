import {useStudyLabels} from '@/components/guided/studyLabels';
import { useState } from 'react';
import { ChoiceCards } from '@/components/shared/ChoiceCards';
import { PlanningTextField } from './PlanningTextField';
import type { Project } from '@/lib/model';

const objectiveOptions = [
  'Describe a pattern', 'Compare groups or cases', 'Examine relationships', 'Explore experiences',
  'Review published evidence', 'Evaluate an intervention', 'Test a proposed explanation', 'Develop or evaluate an artifact',
];

export function ObjectiveChoices({ project, apply }: { project: Project; apply: (value: string) => void }) {
  const studyLabel=useStudyLabels();
  const [custom, setCustom] = useState('');
  const [editing, edit] = useState<number>();
  const items = project.objectives ? project.objectives.split('\n') : [];
  const priorities = project.studyType === 'literature' ? [4, 1, 0] : project.studyType === 'qualitative' ? [3, 1, 0]
    : project.purpose === 'design' ? [7, 5, 1] : [0, 1, 2];
  const options = [...priorities, ...objectiveOptions.keys()].filter((item, index, list) => list.indexOf(item) === index);
  function save(next: string[]) { const value = next.join('\n'); if (value.length <= 20000) apply(value); }
  function move(index: number, direction: number) {
    const next = [...items];
    [next[index], next[index + direction]] = [next[index + direction], next[index]];
    edit(undefined); save(next);
  }
  function add(value: string) {
    if (!value.trim() || items.includes(value)) return;
    save([...items, value]); setCustom('');
  }
  return <div className="guided-draft">
    <ChoiceCards label="What steps will help answer your question?" options={options.map(index => {
      const value = objectiveOptions[index];
      return {value, label: value, disabled: items.includes(value), detail: project.topic ? `Consider whether this helps you study ${project.topic.slice(0,120)}.` : undefined};
    })} selected={items} onChoose={add} />
    {items.length > 0 && <ol aria-label="Recorded objectives" className="guided-records">{items.map((item, index) => <li key={index}>
      {editing === index ? <label className="field"><span>Objective {index + 1}</span><input value={item} maxLength={20000} onChange={event => save(items.map((entry, i) => i === index ? event.target.value : entry))} /></label> : <p>{item || 'Blank line'}</p>}
      <div className="button-row">
        <button type="button" className="text-button" aria-label={`${editing === index ? 'Done' : 'Edit'} objective ${index + 1}`} onClick={() => edit(editing === index ? undefined : index)}>{editing === index ? 'Done' : 'Edit'}</button>
        <button type="button" className="text-button" aria-label={`Move up objective ${index + 1}`} disabled={index === 0} onClick={() => move(index, -1)}>{studyLabel("Move up")}</button>
        <button type="button" className="text-button" aria-label={`Move down objective ${index + 1}`} disabled={index === items.length - 1} onClick={() => move(index, 1)}>{studyLabel("Move down")}</button>
        <button type="button" className="text-button" aria-label={`Remove objective ${index + 1}`} onClick={() => { edit(undefined); save(items.filter((_, i) => i !== index)); }}>{studyLabel("Remove")}</button>
      </div>
    </li>)}</ol>}
    <details><summary>{studyLabel("Add a custom objective")}</summary><PlanningTextField label="Custom objective" value={custom} onChange={setCustom} />
      <button type="button" className="button secondary" disabled={!custom.trim()} onClick={() => add(custom.trim())}>{studyLabel("Add objective")}</button></details>
  </div>;
}

const hypothesisChoices = ['I want to test a prediction', 'I’m exploring experiences or meanings', 'I’m reviewing existing studies', 'I’m not sure'];
const hypothesisParts = ['Variables or concepts', 'Expected relationship or difference', 'Population or context', 'Evidence needed to test the prediction'];

export function HypothesisChoices({ value, apply }: { value: string; apply: (value: string) => void }) {
  const studyLabel=useStudyLabels();
  const [choice, choose] = useState('');
  const [parts, change] = useState<string[]>([]);
  const [wording, write] = useState<string>();
  const preview = `In ${parts[2]?.trim() || '[population or context]'}, I expect ${parts[1]?.trim() || '[relationship or difference]'} in ${parts[0]?.trim() || '[variables or concepts]'}.\nEvidence to test this: ${parts[3]?.trim() || '[evidence needed]'}.`;
  return <div className="guided-draft">
    <ChoiceCards label="Does your study need a hypothesis?" options={hypothesisChoices.map(value => ({ value, label: value }))} selected={[choice]} onChoose={choose} />
    <p>Exploratory and evidence-review studies can proceed with a question. A prediction needs a design that can test it.</p>
    {choice === hypothesisChoices[0] && <>
      <div className="two-col">{hypothesisParts.map((label,index) => <label className="field" key={label}><span>{label}</span><input value={parts[index] ?? ''} maxLength={300} onChange={event => { const next = [...parts]; next[index] = event.target.value; change(next); }} /></label>)}</div>
      <p className="guided-preview">{wording ?? preview}</p>
      <details><summary>{studyLabel("Edit the prediction preview")}</summary><PlanningTextField label="Provisional prediction" value={wording ?? preview} onChange={write} multiline /></details>
      <button type="button" className="button secondary" onClick={() => { if (!value.trim() || window.confirm('Replace your recorded hypothesis with this editable prediction?')) apply((wording ?? preview).slice(0,20000)); }}>{studyLabel("Use as provisional hypothesis")}</button>
    </>}
    {value && <p className="guided-preview">{value}</p>}
    <details><summary>{value ? 'Edit recorded hypothesis' : 'Write your own hypothesis'}</summary><PlanningTextField label="Hypothesis" value={value} onChange={apply} multiline /></details>
  </div>;
}
