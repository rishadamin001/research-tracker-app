import type { Project } from './model';
import { roadmap, taskStatus } from './workflow';

export function projectContext(project: Project) {
  const pending = project.papers.filter(paper => paper.decision === 'unreviewed' || paper.decision === 'maybe' || !paper.reason.trim());
  const included = project.papers.filter(paper => paper.decision === 'include');
  const claims = project.papers.flatMap(paper => paper.evidenceClaims ?? []);
  const needsEvidence = included.find(paper => !paper.evidenceClaims?.some(claim => claim.claimType === 'finding' && claim.reviewStatus === 'reviewed') && !(paper.finding.trim() && paper.locator.trim()));
  return {
    project,
    milestones: roadmap.map(task => ({ ...task, status: taskStatus(project, task.id) })),
    pending, included, needsEvidence,
    unreviewedClaims: claims.filter(claim => claim.reviewStatus !== 'reviewed'),
    recentPaper: project.papers.at(-1),
    recentNote: (project.notebookNotes ?? []).reduce<NonNullable<Project['notebookNotes']>[number] | undefined>(
      (latest, note) => !latest || note.updatedAt > latest.updatedAt ? note : latest, undefined),
    reviewedEvidence: included.some(paper => paper.evidenceClaims?.some(claim => claim.reviewStatus === 'reviewed') || (paper.finding.trim() && paper.locator.trim())),
  };
}
export type ProjectContext = ReturnType<typeof projectContext>;
