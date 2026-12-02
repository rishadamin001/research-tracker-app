import type { ReactNode } from 'react';
import { AtlasDialog } from './AtlasDialog';

export function ConfirmRemoval({ title, children, confirmLabel, onCancel, onConfirm }: {
  title: string; children: ReactNode; confirmLabel: string; onCancel: () => void; onConfirm: () => void;
}) {
  return <AtlasDialog title={title} onClose={onCancel}>
    {children}
    <div className="button-row">
      <button data-initial-focus type="button" className="button secondary" onClick={onCancel}>Cancel</button>
      <button type="button" className="button danger" onClick={onConfirm}>{confirmLabel}</button>
    </div>
  </AtlasDialog>;
}
