import { type Project } from '@/lib/model';
import { type SearchRun } from '@/lib/search-provenance';

export interface EvidenceWorkspaceProps {
  project: Project;
  update: (patch: Partial<Project>) => void;
  notify: (message: string) => void;
  proposedKeywords?: { text: string };
  mode: 'discover' | 'screen' | 'extract';
  interfaceMode?: 'guided' | 'expert';
  onNote?: (paperId: string) => void;
  onScreen?: (paperId: string) => void;
  initialQuery?: string;
}

export interface PaperSearchProps {
  examples?: boolean;
  defaultOpenAccess?: boolean;
  suggestedTopic?: string;
  project?: Project;
  update?: EvidenceWorkspaceProps['update'];
  notify: EvidenceWorkspaceProps['notify'];
  initialQuery?: string;
  initialRun?: SearchRun;
  openProjects: () => void;
  onSaveToLibrary?: (paper: Project['papers'][number]) => void;
  isSavedToLibrary?: (paper: Project['papers'][number]) => boolean;
  onJourneyPaper?: (paper:Project['papers'][number], search?:Project['searches'][number])=>void;
  onCreateForPaper?: (paper: Project['papers'][number]) => void;
  onNote?: (paperId: string) => void;
  onScreen?: (paperId: string) => void;
}
