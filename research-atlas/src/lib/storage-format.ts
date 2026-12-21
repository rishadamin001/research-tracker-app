import type { Project } from './model';

export const workspaceFormatVersion = 10;

export function hasDetailedBudget(projects: readonly Project[]) {
  return projects.some(project => {
    const budget = project?.researchPlan?.budget;
    return budget && typeof budget === 'object' && 'version' in budget && budget.version === 2;
  });
}

export function workspaceVersionForSave(projects: readonly Project[], previousVersion: number | undefined,
  hasManager: boolean, hasRetained: boolean) {
  // Deletion and restore can move the last detailed budget or manager record into
  // a snapshot. Older clients must still refuse to rewrite the workspace then.
  if (previousVersion === workspaceFormatVersion || hasDetailedBudget(projects)) return workspaceFormatVersion;
  if (previousVersion === 9 || hasManager) return 9;
  if (projects.some(p => p.dailyObjectives || p.contradictions || p.submissions ||
    p.writingStudio?.comments || p.manuscriptVersions?.some(v => v.writingStudio?.comments))) return 8;
  if (projects.some(p => p.manuscriptVersions?.length)) return 7;
  if (projects.some(p => p.writingStudio?.setup?.materials || p.writingStudio?.journeyDraft?.setup.materials)) return 6;
  return hasRetained ? 5 : 4;
}
