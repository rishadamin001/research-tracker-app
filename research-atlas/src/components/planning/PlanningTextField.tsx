import {useStudyText} from '@/components/guided/studyLabels';
import { useId } from 'react';
import { EditableExample } from '@/components/shared/EditableExample';

type TextFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  multiline?: boolean;
  example?: string;
};

export function PlanningTextField({ label, value, onChange, hint, multiline, example }: TextFieldProps) {
  const ui=useStudyText();
  const id = useId();
  const attributes = {
    id,
    value,
    maxLength: 20_000,
    'aria-describedby': hint ? `${id}-hint` : undefined,
  };

  return (
    <div className="field">
      <label htmlFor={id}>{ui(label)}</label>
      {hint && <small id={`${id}-hint`}>{ui(hint)}</small>}
      {multiline ? (
        <textarea {...attributes} rows={3} onChange={event => onChange(event.target.value)} />
      ) : (
        <input {...attributes} onChange={event => onChange(event.target.value)} />
      )}
      {example && <EditableExample text={example} value={value} apply={onChange} />}
    </div>
  );
}
