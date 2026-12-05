import { ArrowRight } from 'lucide-react';
import type { Project } from '@/lib/model';
import { roadmap, taskStatus } from '@/lib/workflow';
import { nextUsefulAction } from '@/lib/workspace-navigation';
import type { Navigate } from './project-navigation-types';

export function NextAction({ project, onNavigate, showNavigator = true }: { project: Project; onNavigate: Navigate; showNavigator?: boolean }) {
  const action = nextUsefulAction(project);
  const completed = roadmap.filter(task => taskStatus(project, task.id) === 'Complete').length;
  return <div className={showNavigator ? "research-next-grid" : undefined}><section data-tour="project-next" className="next-task contextual-next" aria-label="Your next action"><div><span className="eyebrow">NEXT USEFUL ACTION</span><h2>{action.title}</h2><p>{action.detail}</p></div><button className="button" onClick={() => onNavigate(action.target)}>Continue <ArrowRight size={16} /></button></section>
    {showNavigator && <details className="panel research-navigator"><summary>Research Navigator</summary>
      <label>Project steps recorded as complete <progress value={completed} max={roadmap.length} /> {completed} of {roadmap.length}</label>
      <p>{action.detail}</p>
      {project.needsReview.length > 0 && <p>{project.needsReview.length} project steps need review after a question change.</p>}
      <div className="button-row"><button className="text-button" onClick={() => onNavigate('question')}>Review your question</button><button className="text-button" onClick={() => onNavigate('screen')}>Review saved literature</button><button className="text-button" onClick={() => onNavigate('writing')}>Open Manuscript Studio</button></div>
    </details>}
  </div>;
}
