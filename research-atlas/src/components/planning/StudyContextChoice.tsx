import {useStudyLabels} from '@/components/guided/studyLabels';
import { ChoiceCards } from '@/components/shared/ChoiceCards';

export function StudyContextChoice({ label, value, options, onChange, visual }: {
  label: string; value: string; options: readonly (readonly [string, string, string?])[];
  onChange: (value: string) => void; visual?: boolean;
}) {
  const studyLabel=useStudyLabels();
  if (visual) return <ChoiceCards label={label} options={options.map(([value,label,detail])=>({value,label,detail}))} selected={value ? [value] : []} onChoose={onChange} />;
  return <label className="field"><span>{label}</span><select aria-label={label} value={value} onChange={event => onChange(event.target.value)}>
    <option value="">{studyLabel("Choose a response")}</option>
    {options.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
  </select></label>;
}
