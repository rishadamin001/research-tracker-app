import {useStudyText} from '@/components/guided/studyLabels';
export function PlanningSelectField<T extends string>({ label, value, choices, onChange }: {
  label: string;
  value: T;
  choices: ReadonlyArray<readonly [T, string]>;
  onChange: (value: T) => void;
}) {
  const ui=useStudyText();
  return (
    <label className="field">
      <span>{ui(label)}</span>
      <select value={value} onChange={event => onChange(event.target.value as T)}>
        {value && !choices.some(([key]) => key === value) && <option value={value}>{value}</option>}
        {choices.map(([key, name]) => <option key={key} value={key}>{ui(name)}</option>)}
      </select>
    </label>
  );
}
