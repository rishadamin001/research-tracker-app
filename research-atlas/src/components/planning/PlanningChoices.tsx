import {useStudyLabels} from '@/components/guided/studyLabels';
import { useState } from 'react';
import { Building2, Calendar, Database, FileText, MapPin, Monitor, Users } from 'lucide-react';
import { ChoiceCards } from '@/components/shared/ChoiceCards';
import { PlanningTextField } from './PlanningTextField';

const units = [
  { value: 'People', label: 'People', detail: 'Individuals or groups', icon: Users, examples: ['Students', 'Employees', 'Customers', 'Patients'] },
  { value: 'Organizations', label: 'Organizations', detail: 'Institutions as cases', icon: Building2, examples: ['Businesses', 'Universities', 'Public institutions'] },
  { value: 'Documents or publications', label: 'Documents or publications', detail: 'Materials you can read and compare', icon: FileText, examples: ['Research papers', 'Reports', 'Policies', 'Archival documents'] },
  { value: 'Events or activities', label: 'Events or activities', icon: Calendar, examples: ['Meetings', 'Workshops', 'Service visits'] },
  { value: 'Locations or communities', label: 'Locations or communities', icon: MapPin, examples: ['Neighborhoods', 'Schools', 'Online communities'] },
  { value: 'Datasets or measurements', label: 'Datasets or measurements', icon: Database, examples: ['Public records', 'Sensor readings', 'Survey responses'] },
  { value: 'Systems or artifacts', label: 'Systems or artifacts', icon: Monitor, examples: ['Software applications', 'Information systems', 'Prototypes'] },
  { value: 'Not sure yet', label: 'Not sure yet', examples: [] },
  { value: 'Something else', label: 'Something else', examples: [] },
];

export function UnitChoices({ value, apply }: { value: string; apply: (value: string) => void }) {
  const studyLabel=useStudyLabels();
  const [category, choose] = useState('');
  const [example, setExample] = useState('');
  const options = units.find(unit => unit.value === category)?.examples ?? [];
  const proposed = example || category;
  return <div className="guided-draft">
    <ChoiceCards studyOptions label="What are you studying?" options={units} selected={[category]} onChoose={next => { choose(next); setExample(''); }} />
    {options.length > 0 && <ChoiceCards studyOptions label="Narrow the unit (optional)" options={options.map(value => ({ value, label: value }))} selected={[example]} onChoose={setExample} />}
    {category === 'Not sure yet' && <p>Keep the unit open until you know what each observation or source will represent.</p>}
    {category && !['Not sure yet', 'Something else'].includes(category) && <button type="button" className="button secondary" onClick={() => { if (!value.trim() || value === proposed || window.confirm('Replace the recorded unit with this starting point?')) apply(proposed); }}>Use {proposed}</button>}
    {value && <p>{studyLabel("Recorded unit")} <strong>{value}</strong></p>}
    <details open={category === 'Something else' || undefined}><summary>{studyLabel("Describe or edit your own unit")}</summary>
      <PlanningTextField label="Unit of analysis" value={value} onChange={apply} />
    </details>
  </div>;
}

const limits = [
  ['Limited time','Available duration or deadline'], ['Limited budget','Budget range or amount'],
  ['Limited access to data','Information you cannot access'], ['Limited research experience','Skills or support you need'],
  ['Recruitment difficulties','Recruitment barrier'], ['Equipment or software limitations','Equipment or software needed'],
  ['Permission requirements','Permission you need to check'], ['No significant known constraint',''], ['Not assessed yet',''],
] as const;

export function ConstraintChoices({ value, apply, label }: { value: string; apply: (value: string) => void; label: string }) {
  const studyLabel=useStudyLabels();
  const [selected, select] = useState<string[]>([]);
  const [details, setDetails] = useState<Record<string, string>>({});
  const preview = limits.filter(([item]) => selected.includes(item)).map(([item]) => [item, details[item]?.trim()].filter(Boolean).join(' — ')).join('\n');
  return <div className="guided-draft">
    <ChoiceCards studyOptions label="What might limit your study?" options={limits.map(([value]) => ({value, label: value}))} selected={selected} onChoose={item => select(current =>
      current.includes(item) ? current.filter(candidate => candidate !== item) :
        limits.some(([value, followUp]) => value === item && !followUp) ? [item] : [...current.filter(candidate => limits.some(([value, followUp]) => value === candidate && followUp)), item]
    )} />
    {limits.filter(([item, followUp]) => selected.includes(item) && followUp).map(([item, followUp]) =>
      <label className="field" key={item}><span>{followUp} (optional)</span><input value={details[item] ?? ''} maxLength={300} onChange={event => setDetails({ ...details, [item]: event.target.value })} /></label>)}
    {preview && <><p className="guided-preview">{preview}</p><button type="button" className="button secondary" disabled={value.length + preview.length + 1 > 20000}
      onClick={() => { apply([value, preview].filter(Boolean).join('\n')); select([]); }}>{studyLabel("Add to recorded constraints")}</button></>}
    {value && <p className="guided-preview">{value}</p>}
    <details><summary>{studyLabel("Edit the recorded summary")}</summary><PlanningTextField label={label} value={value} onChange={apply} multiline /></details>
  </div>;
}
