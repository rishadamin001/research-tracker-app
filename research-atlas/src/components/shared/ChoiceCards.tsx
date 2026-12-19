import {useStudyText} from '@/components/guided/studyLabels';
import { Check, type LucideIcon } from 'lucide-react';
import './choice-cards.css';

export type AtlasOption<Value extends string> = {
  value: Value;
  label: string;
  detail?: string;
  icon?: LucideIcon;
  disabled?: boolean;
};

export function ChoiceCards<Value extends string>({ label, options, selected, onChoose, studyOptions }: {
  label: string;
  studyOptions?: boolean;
  options: readonly AtlasOption<Value>[];
  selected?: readonly Value[];
  onChoose: (value: Value) => void;
}) {
  const ui=useStudyText();
  return <fieldset className="atlas-choice-set">
    <legend>{ui(label)}</legend>
    <div className="atlas-choice-grid">{options.map(({ value, label, detail, icon: Icon, disabled }) =>
      <button type="button" className="atlas-choice" key={value} disabled={disabled}
        aria-pressed={selected?.includes(value)} onClick={() => onChoose(value)}>
        {Icon && <span className="atlas-choice-icon"><Icon size={18} aria-hidden="true" /></span>}
        <span><strong>{studyOptions?ui(label):label}</strong>{detail && <small>{studyOptions?ui(detail):detail}</small>}</span>
        {selected && <Check className="atlas-choice-check" size={15} aria-hidden="true" />}
      </button>)}</div>
  </fieldset>;
}
