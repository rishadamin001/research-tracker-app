import type { ScholarBookmarkActions } from '@/components/discovery/ScholarBookmarkButton';
import type { ScholarRoute } from '@/components/workspace/useAtlasNavigation';
import type { LibraryCategory } from '@/lib/scholar-bookmarks';
import type { RetainedReference } from '@/lib/atlas-library';
import type { Project } from '@/lib/model';

export type Props = {
  category: LibraryCategory;
  onCategory: (category: LibraryCategory) => void;
  scholarBookmarks: ScholarBookmarkActions;
  onOpenScholar: (route: ScholarRoute) => void;
  projects: Project[];
  retained: RetainedReference[];
  onSaveLibraryPapers: (papers: Project['papers']) => void;
  onChangeRetained: (references: RetainedReference[]) => void;
  resumeImport?:boolean;
  activeProjectId: string;
  ready: boolean;
  onChangeProjects: (projects: Project[]) => void;
  onOpenProject: (projectId: string, paperId: string) => void;
  onCreateProject: (onCreated?: (id: string) => void) => void;
  onFindPapers: () => void;
  notify: (message: string) => void;
};
