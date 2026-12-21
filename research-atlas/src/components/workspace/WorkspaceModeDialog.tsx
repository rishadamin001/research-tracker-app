import {useGuided} from '../guided/context';
import {useStudyText} from '@/components/guided/studyLabels';
import { Check, Compass, PanelsTopLeft } from 'lucide-react';
import { AtlasDialog } from '@/components/shared/AtlasDialog';

export const workspaceModes = [
  { id: 'guided', name: 'Guided Explorer', description: 'Explore research tools at your own pace.', detail: 'Short examples and optional help.', icon: Compass, tone: 'violet' },
  { id: 'expert', name: 'Focus Studio', description: 'Work efficiently with professional research tools.', detail: 'Quick navigation, smart collections, compact views and Zen Writing.', icon: PanelsTopLeft, tone: 'green' },
] as const;
export type WorkspaceMode = typeof workspaceModes[number]['id'];

export function WorkspaceModeDialog({ mode, onChoose, onClose }: { mode: WorkspaceMode; onChoose: (mode: WorkspaceMode) => void; onClose: () => void }) {
  const ui=useStudyText();
  const {bn}=useGuided();
  return <AtlasDialog title={ui("Choose a workspace")} closeLabel={bn?'বন্ধ করুন':undefined} description={ui("Both workspaces use the same research projects, sources and drafts.")} onClose={onClose}>
    <div className="workspace-mode-choices">
      {workspaceModes.map(({ id, name, description, detail, icon: Icon, tone }) =>
        <button type="button" key={id} className="atlas-choice workspace-mode-card" data-tone={tone} aria-label={name} aria-pressed={id === mode}
          data-initial-focus={id === mode ? true : undefined} onClick={() => onChoose(id)}>
          <span className="atlas-choice-icon"><Icon size={21} aria-hidden="true" /></span>
          <span><strong>{name}</strong><small>{bn && id==='guided'?'নিজের গতিতে গবেষণার সরঞ্জাম দেখুন।':ui(description)}</small><small>{bn && id==='guided'?'ছোট উদাহরণ ও ঐচ্ছিক সাহায্য।':ui(detail)}</small></span>
          {id === mode && <Check size={18} aria-hidden="true" />}
        </button>)}
    </div>
  </AtlasDialog>;
}
