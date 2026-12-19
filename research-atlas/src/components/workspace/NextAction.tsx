import {useStudyLabels,useStudyText} from '@/components/guided/studyLabels';
import { ArrowRight, Compass } from 'lucide-react';
import type { ProjectContext } from '@/lib/project-context';
import { nextUsefulAction, type Recommendation } from '@/lib/workspace-navigation';
import type { Navigate } from './project-navigation-types';

const token = (action: Recommendation) => JSON.stringify([action.id, action.condition]);

export function NextAction({ compactQueue, context, onNavigate, showNavigator = true, explain = showNavigator, postponed, onPostpone, onOpenSource }: {
  compactQueue?: boolean; context: ProjectContext; onNavigate: Navigate; showNavigator?: boolean; explain?: boolean; postponed?: ReadonlySet<string>;
  onPostpone?: (key: string) => void; onOpenSource?: (target: 'screen' | 'extract', id: string) => void;
}) {
  const studyLabel=useStudyLabels();
  const ui=useStudyText();
  const actions = nextUsefulAction(context.project, context);
  const available = actions.filter(action => !postponed?.has(token(action)));
  const [action, ...alternatives] = available;
  const completed = context.milestones.filter(task => task.status === 'Complete').length;
  function open(item: Recommendation) {
    if (item.paperId && onOpenSource && (item.target === 'screen' || item.target === 'extract')) onOpenSource(item.target, item.paperId);
    else onNavigate(item.target);
  }
  if (compactQueue) return <section className="fs-queue" aria-label={ui("Your next action")}>
    <h2>{studyLabel("Work queue")}</h2>
    <div className="fs-chips">
      {available.map(item => <button type="button" key={item.id} onClick={() => open(item)}>{item.title}<ArrowRight size={15} aria-hidden="true"/></button>)}
      {!available.length && <small>{studyLabel("Choose a project task below.")}</small>}
    </div>
  </section>;
  return <div className={showNavigator ? 'research-next-grid' : undefined}>
    <section data-tour="project-next" className="next-task contextual-next" aria-label={ui("Your next action")}>
      <div><span className="eyebrow"><Compass size={16} aria-hidden="true" /> {ui("ATLAS RESEARCH QUEST")}</span>
        <h2>{ui(action?.title ?? 'Review your research plan')}</h2>
        {explain && <p>{ui(action?.detail ?? 'Open the roadmap to decide where to continue.')}</p>}
      </div>
      <div className="companion-next-tools">
        <button className="button" onClick={() => action ? open(action) : onNavigate('roadmap')}>{ui(action ? 'Continue' : 'Open roadmap')} <ArrowRight size={16} aria-hidden="true" /></button>
        {action && onPostpone && <button type="button" className="text-button" onClick={() => onPostpone(token(action))}>{studyLabel("Set aside until reload")}</button>}
      </div>
    </section>
    {showNavigator && <details className="panel research-navigator"><summary>{studyLabel("Research Navigator")}</summary>
      <label>Project steps recorded as complete <progress value={completed} max={context.milestones.length} /> {completed} of {context.milestones.length}</label>
      {context.project.needsReview.length > 0 && <p>{context.project.needsReview.length} project steps need review after a question change.</p>}
      <div className="button-row">{alternatives.map(item => <button className="text-button" key={item.id} onClick={() => open(item)}>{item.title}</button>)}</div>
    </details>}
  </div>;
}
