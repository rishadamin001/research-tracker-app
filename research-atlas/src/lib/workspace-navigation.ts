import type { Project, Stage } from './model';
import { projectContext, type ProjectContext } from './project-context';

export const projectTabs = [
  ['roadmap', 'Overview'], ['question', 'Question'], ['screen', 'Literature'],
  ['methods', 'Study'], ['extract', 'Evidence'], ['notebook', 'Notebook'], ['writing', 'Write'], ['publication', 'Publish'],
] as const;
export type ProjectDestination = typeof projectTabs[number][0] | Stage | 'history' | 'projects' | 'guide' | 'paper-search' | 'preferences';
export function projectTab(view: string) {
  if (['profile', 'topic', 'question'].includes(view)) return 'question';
  if (['discover', 'screen'].includes(view)) return 'screen';
  if (['methods', 'data'].includes(view)) return 'methods';
  if (view === 'history') return 'roadmap';
  return view;
}
export function primaryDestination(view: string) {
  if (['roadmap', 'projects', 'history', 'notebook', 'profile', 'topic', 'question', 'screen', 'extract', 'methods', 'data', 'writing', 'publication'].includes(view)) return 'roadmap';
  if (view === 'references' || view === 'budget') return 'toolbar';
  if (view === 'explore') return 'paper-search';
  if (view === 'discover') return 'paper-search';
  if (view === 'conferences') return 'publish-hub';
  return view;
}
export type Recommendation = {
  id: string;
  target: ProjectDestination;
  title: string;
  detail: string;
  condition: string | number;
  paperId?: string;
  activity?: 'search';
};

export function nextUsefulAction(project: Project, context: ProjectContext = projectContext(project)): Recommendation[] {
  const actions: Recommendation[] = [];
  const { pending, unreviewedClaims, needsEvidence, milestones } = context;
  const review = project.needsReview[0];
  if (review) actions.push({ id: 'question-review', target: review, title: 'Review work affected by your question', detail: 'Earlier notes are preserved. Check that they still fit the current question.', condition: JSON.stringify([project.question, project.needsReview]) });
  if (!project.question.trim()) actions.push({ id: 'question', target: 'question', title: 'Draft a focused research question', detail: 'This project has no committed question yet. Name what you want to understand and in what setting.', condition: project.questionDraft ?? '' });
  if (pending.length) actions.push({ id: 'screen', target: 'screen', title: `Screen ${pending.length} reference${pending.length === 1 ? '' : 's'}`, detail: 'These references still need a final decision or a recorded reason.', condition: JSON.stringify(pending.map(paper => [paper.id, paper.decision, Boolean(paper.reason.trim())])), paperId: pending[0].id });
  if (unreviewedClaims.length) actions.push({ id: 'review-claims', target: 'extract', title: `Review ${unreviewedClaims.length} evidence claim${unreviewedClaims.length === 1 ? '' : 's'}`, detail: 'Check each pending claim against its source and page or section locator.', condition: JSON.stringify(unreviewedClaims.map(claim => [claim.id, claim.reviewStatus])) });
  if (needsEvidence) actions.push({ id: 'record-evidence', target: 'extract', title: 'Record a finding from an included paper', detail: 'An included reference still needs a reviewed finding or a finding with a source locator.', condition: needsEvidence.id, paperId: needsEvidence.id });
  if (!project.papers.length || (!context.included.length && !pending.length)) actions.push({ id: 'search', target: 'discover', title: 'Find evidence for your question', detail: project.papers.length ? 'All saved references were excluded. Look for sources that fit your screening criteria.' : 'No references are saved yet. Search with a few focused keywords and save a promising source.', condition: JSON.stringify([project.question, project.topic, project.papers.map(paper => paper.id)]), activity: 'search' });
  if (context.reviewedEvidence && milestones.find(task => task.id === 'writing')?.status === 'Not started') actions.push({ id: 'write', target: 'writing', title: 'Start a manuscript with your evidence', detail: 'You have source-linked evidence that can give your first section a starting point.', condition: project.question });
  if (!project.design.trim()) actions.push({ id: 'study-design', target: 'methods', title: 'Plan a study that fits your question', detail: 'There is no recorded study design. Consider evidence access, ethics and feasibility.', condition: project.question });
  if (project.design.trim() && !project.analysisRecord.trim()) actions.push({ id: 'analysis', target: 'data', title: 'Plan or record your analysis', detail: 'Your project has a study design and no analysis record. Document the plan or the analysis already performed.', condition: project.design });
  const task = milestones.find(item => ['Not started', 'In progress'].includes(item.status) && !actions.some(action => action.target === item.id));
  if (task) actions.push({ id: `roadmap-${task.id}`, target: task.id, title: task.title, detail: task.detail, condition: task.status });
  return actions.slice(0, 3);
}
