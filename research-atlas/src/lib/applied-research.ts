import type { JourneyDraft } from './atlas-journey';
import type { Project } from './model';

export function appliedResearch(projects: readonly Project[], draft: JourneyDraft): string[] {
  const result: string[] = [];
  const recorded = (id: string, done: boolean) => { if (done) result.push(id); };
  const has = (test: (project: Project) => unknown) => projects.some(project => Boolean(test(project)));
  recorded('research', Boolean(draft.answers.topic?.some(value => value.trim()) || draft.answers.interest?.some(value => value !== 'I’m not sure yet' && value.trim()) || has(project => project.topic.trim())));
  recorded('question', Boolean(draft.answers.question?.some(value => value.trim()) || draft.answers.suggestion?.some(value => value.trim()) || has(project => project.question.trim() || project.questionDraft?.trim())));
  recorded('search', draft.searches.some(search => search.count > 0) || has(project => project.lessons.includes('companion-search') || project.searches.some(search => search.count > 0)));
  recorded('evaluate', has(project => project.papers.some(paper => paper.decision !== 'unreviewed' && paper.reason.trim())));
  recorded('interpret', has(project => project.papers.some(paper => (paper.finding.trim() && paper.locator.trim()) || paper.evidenceClaims?.length)));
  recorded('gap', has(project => project.gap.trim() && project.gapStatus !== 'idea'));
  recorded('methods', has(project => project.design.trim() && (project.analysis.trim() || project.sampling.trim())));
  recorded('writing', has(project => project.manuscript.trim() || project.writingStudio?.sections.some(section => section.body.trim())));
  recorded('publish', has(project => project.researchPlan.venue.trim() && Object.values(project.researchPlan.requirements).some(value => value.trim())));
  return result;
}
