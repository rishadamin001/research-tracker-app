import {useStudyLabels,useStudyText} from '@/components/guided/studyLabels';
import { ArrowRight, BookOpen } from 'lucide-react';
import type { ProjectContext } from '@/lib/project-context';
import type { Navigate } from './project-navigation-types';
import './companion.css';

export function CompanionOverview({ context, onNavigate, onOpenSource, onPractice }: {
  context: ProjectContext; onNavigate: Navigate; onOpenSource: (id: string) => void; onPractice?: () => void;
}) {
  const studyLabel=useStudyLabels();
  const ui=useStudyText();
  const { project, milestones, recentPaper, recentNote } = context;
  const writing = milestones.find(task => task.id === 'writing');
  const hasWork = Boolean(project.question.trim() || project.questionDraft?.trim() || recentPaper || recentNote || writing && writing.status !== 'Not started');
  return <>
    {(hasWork || onPractice) && <div className="companion-overview">
      {hasWork &&
      <section className="panel" aria-labelledby="companion-resume">
        <h2 id="companion-resume">{studyLabel("Your research materials")}</h2>
        <div className="button-row">
          <button className="text-button" onClick={() => onNavigate('question')}>{project.question.trim() || project.questionDraft?.trim() ? 'Open research question' : 'Draft a question'}</button>
          {recentPaper && <button className="text-button" onClick={() => onOpenSource(recentPaper.id)}>{studyLabel("Reopen latest saved paper")}</button>}
          {recentNote && <button className="text-button" onClick={() => onNavigate('notebook')}>{studyLabel("Open Notebook")}</button>}
          {writing && writing.status !== 'Not started' && <button className="text-button" onClick={() => onNavigate('writing')}>{studyLabel("Open manuscript draft")}</button>}
        </div>
      </section>}
      {onPractice && <section className="panel companion-activity" aria-labelledby="companion-learning">
        <h2 id="companion-learning"><BookOpen size={19} aria-hidden="true" /> {ui("Learn while researching")}</h2>
        <button className="text-button" onClick={onPractice}>{studyLabel("Try a search activity")} <ArrowRight size={16} aria-hidden="true" /></button>
      </section>}
    </div>}
    <details className="panel companion-context">
      <summary>{studyLabel("Research context")}</summary>
      <dl>
        <dt>{studyLabel("Discipline and topic")}</dt><dd>{[project.discipline, project.domain, project.topic].filter(value => value.trim()).join(' · ') || 'Unrecorded'} <button className="text-button" onClick={() => onNavigate('topic')}>{studyLabel("Open topic")}</button></dd>
        <dt>{studyLabel("Question and objectives")}</dt><dd>{project.question.trim() || 'Question unrecorded'}{project.objectives.trim() && <p>{project.objectives}</p>} <button className="text-button" onClick={() => onNavigate('question')}>{studyLabel("Open question and objectives")}</button></dd>
        <dt>{studyLabel("Study design")}</dt><dd>{project.design.trim() || 'Unrecorded'} <button className="text-button" onClick={() => onNavigate('methods')}>{studyLabel("Open study plan")}</button></dd>
        <dt>{studyLabel("Literature and evidence")}</dt><dd>{project.papers.length} saved, {context.included.length} included <button className="text-button" onClick={() => onNavigate('screen')}>{studyLabel("Open saved literature")}</button></dd>
        <dt>{studyLabel("Decisions and preferences")}</dt><dd><div className="button-row"><button className="text-button" onClick={() => onNavigate('history')}>{studyLabel("Project history")}</button><button className="text-button" onClick={() => onNavigate('writing')}>{studyLabel("Writing preferences in Studio")}</button><button className="text-button" onClick={() => onNavigate('preferences')}>{studyLabel("Guidance preferences")}</button></div></dd>
      </dl>
    </details>
  </>;
}
