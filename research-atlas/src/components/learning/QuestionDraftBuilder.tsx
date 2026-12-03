import { useState } from 'react';
import { PencilLine } from 'lucide-react';

const objectives = [
  ['describe', 'Describe a pattern'], ['compare', 'Compare two conditions'], ['explore', 'Explore experiences'],
] as const;
const populations = ['First-year students', 'Commuter students', 'Local small businesses'];

export function QuestionDraftBuilder({ topic, onDraft }: { topic: string; onDraft: (draft: string) => void }) {
  const [objective, setObjective] = useState<typeof objectives[number][0]>('describe');
  const [population, setPopulation] = useState('');
  const group = population.trim().toLowerCase() || '[group you can study]';
  const subject = topic.trim().toLowerCase() || '[your topic]';
  const draft = objective === 'compare' ? `How does ${subject} differ for ${group} between [condition A] and [condition B]?`
    : objective === 'explore' ? `How do ${group} describe their experiences with ${subject} in [setting]?`
      : `What patterns in ${subject} can be observed among ${group} during [time period]?`;

  return <details className="academy-question-builder">
    <summary><PencilLine size={16} aria-hidden="true" />Build a question from a template</summary>
    <p>Choose an objective and a group. Replace bracketed text with details you can investigate.</p>
    <div className="two-col">
      <label className="field"><span>Research objective</span><select aria-label="Research objective" value={objective}
        onChange={event => setObjective(event.target.value as typeof objective)}>
        {objectives.map(([id, label]) => <option value={id} key={id}>{label}</option>)}
      </select></label>
      <label className="field"><span>Population or group</span><input maxLength={80} value={population}
        onChange={event => setPopulation(event.target.value)} placeholder="For example, commuters" /></label>
    </div>
    <div className="button-row" role="group" aria-label="Example populations">{populations.map(item =>
      <button type="button" key={item} aria-pressed={population === item} className="button secondary small"
        onClick={() => setPopulation(item)}>{item}</button>)}</div>
    <p className="practice-scenario">{draft}</p>
    <button className="button secondary" type="button" onClick={() => onDraft(draft)}>Use as editable draft</button>
    <p className="muted">This prompt is a starting point. Check its scope and supporting literature before committing it.</p>
  </details>;
}
