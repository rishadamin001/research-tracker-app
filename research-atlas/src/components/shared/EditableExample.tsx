export function EditableExample({ text, value, apply, disabled }: { text: string; value: string; apply: (example: string) => void; disabled?: boolean }) {
  return <details className="atlas-editable-example"><summary>Try an example</summary>
    <p className="muted">Sample wording you can edit.</p><blockquote>{text}</blockquote>
    <button type="button" className="button secondary small" disabled={disabled || Boolean(value.trim())} onClick={() => {
      if (!disabled && !value.trim()) apply(text);
    }}>Use Example</button>
    {value.trim() && <small> Your current text is kept. You can copy the example separately.</small>}
  </details>;
}
