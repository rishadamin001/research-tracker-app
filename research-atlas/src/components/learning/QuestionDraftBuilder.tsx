import {useStudyLabels} from '@/components/guided/studyLabels';
import { useState } from 'react';
import { PencilLine } from 'lucide-react';
import { ChoiceCards } from '@/components/shared/ChoiceCards';

const objectives = [
  ['describe', 'Describe a pattern'], ['compare', 'Compare two conditions'], ['explore', 'Explore experiences'],
] as const;
export function QuestionDraftBuilder({ topic, onDraft, scope, examples, expanded = scope !== undefined }: {
  topic: string; onDraft: (draft: string) => void; scope?: string; examples?: string[]; expanded?: boolean;
}) {
  const studyLabel=useStudyLabels();
  const [objective, setObjective] = useState<typeof objectives[number][0]>('describe');
  const [population, setPopulation] = useState(scope ?? '');
  const [evidence, setEvidence] = useState('');
  const populations = examples ?? (evidence === 'Published work' ? ['Published studies', 'Policy documents', 'Research reports'] :
    evidence === 'Existing records' ? ['Public records', 'Organizations', 'Recorded events'] : ['First-year students', 'Commuter students', 'Local small businesses']);
  const group = population.trim().toLowerCase() || '[group you can study]';
  const subject = topic.trim().toLowerCase() || '[your topic]';
  const wording = objective === 'compare' ? `How does ${subject} differ for ${group} between [condition A] and [condition B]?`
    : objective === 'explore' ? `How do ${group} describe their experiences with ${subject} in [setting]?`
      : `What patterns in ${subject} can be observed among ${group} during [time period]?`;
  const evidencePhrase = evidence === 'Published work' ? 'published studies'
    : evidence === 'Existing records' ? 'existing records' : evidence === 'New observations' ? 'new observations' : '';
  const draft = evidencePhrase ? `Using ${evidencePhrase}, ${wording[0].toLowerCase()}${wording.slice(1)}` : wording;

  return <details className="academy-question-builder" open={expanded || undefined}>
    <summary><PencilLine size={16} aria-hidden="true" />{studyLabel("Build a question from a template")}</summary>
    <p>Choose an objective and a group. Replace bracketed text with details you can investigate.</p>
    {scope !== undefined && <ChoiceCards label="What evidence could you access?"
      options={['Published work','Existing records','New observations','Not sure yet'].map(value=>({value,label:value}))}
      selected={evidence ? [evidence] : []} onChoose={setEvidence} />}
    <div className="two-col">
      <label className="field"><span>{studyLabel("Research objective")}</span><select aria-label={studyLabel("Research objective")} value={objective}
        onChange={event => setObjective(event.target.value as typeof objective)}>
        {objectives.map(([id, label]) => <option value={id} key={id}>{label}</option>)}
      </select></label>
    </div>
    <div className="button-row" role="group" aria-label="Example populations">{populations.map(item =>
      <button type="button" key={item} aria-pressed={population === item} className="button secondary small"
        onClick={() => setPopulation(item)}>{item}</button>)}</div>
    {population && <p>Selected group or unit <strong>{population}</strong></p>}
    <details><summary>{studyLabel("Choose another group")}</summary><label className="field"><span>{studyLabel("Population or group")}</span><input maxLength={200} value={population}
      onChange={event => setPopulation(event.target.value)} /></label></details>
    <p className="practice-scenario" aria-live="polite">{draft}</p>
    <button className="button secondary" type="button" onClick={() => onDraft(draft)}>{studyLabel("Use as editable draft")}</button>
    <p className="muted">This prompt is a starting point. Check its scope and supporting literature before committing it.</p>
  </details>;
}
