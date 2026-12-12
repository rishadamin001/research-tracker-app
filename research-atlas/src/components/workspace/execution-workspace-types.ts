import { type Project } from '@/lib/model';
import type { WritingSelection } from '@/lib/writing-studio';
import type { ReactNode } from 'react';

export type Props = {
  project: Project;
  update: (patch: Partial<Project>) => void;
  mode: 'data' | 'writing' | 'publication';
  interfaceMode?: 'guided' | 'expert';
  defaultCitation?: NonNullable<Project['writingStudio']>['citationStyle'];
  initialSelection?: WritingSelection;
  onNote?: (paperId?: string) => void;
  saveState?: string;
  onEditingChange?: (editing: boolean) => void;
  headerTools?: ReactNode;
};

export type WorkspaceProps = Omit<Props, 'mode'>;

export type Journal = Project['journalCandidates'][number];
