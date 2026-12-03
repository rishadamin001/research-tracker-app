import { ArrowRight, BookOpen, Check, Compass, FlaskConical, GitCompareArrows, LibraryBig, PenLine, Search, ShieldCheck, Target } from 'lucide-react';
import { practiceLessons } from '@/lib/practice-lessons';
import type { OpenSection } from './ResearchPlannerTypes';

const icons = [Compass, Target, Search, ShieldCheck, LibraryBig, GitCompareArrows, FlaskConical, PenLine, BookOpen];
const tones = ['violet', 'blue', 'green', 'rose', 'amber'] as const;
const activityOrder = ['research', 'question', 'search', 'evaluate', 'interpret', 'gap', 'methods', 'writing', 'publish'];
const activities = activityOrder.map(id => practiceLessons.find(lesson => lesson.id === id)!);

export function JourneyGuides({ onStart, openSection, initialLesson, applied }: {
  onStart: () => void; openSection?: OpenSection; initialLesson?: string; applied: readonly string[];
}) {
  return <>
    <header className="atlas-navy academy-banner">
      <div><BookOpen size={24} aria-hidden="true" /><h2>Atlas Academy</h2><p>Build research skills by making real decisions and recording your work.</p></div>
      <div><label htmlFor="academy-progress">{applied.length} of {activities.length} activities applied</label>
        <progress id="academy-progress" max={activities.length} value={applied.length} />
        <small>Based on research actions recorded on this device.</small>
      </div>
    </header>
    <section className="atlas-guide-grid academy-activities" aria-label="Research guides">
      {activities.map((lesson, index) => {
        const Icon = icons[index];
        const complete = applied.includes(lesson.id);
        return <article className="panel academy-activity" key={lesson.id} data-tone={tones[index % tones.length]}>
          <div className="academy-card-heading"><span className="atlas-journey-symbol section-symbol"><Icon size={20} aria-hidden="true" /></span>
            {complete && <span className="academy-applied"><Check size={15} aria-hidden="true" />Applied</span>}
          </div>
          <h2>{lesson.id === 'research' ? 'Discover your research interests' : lesson.title}</h2><p>{lesson.takeaway}</p>
          {lesson.id === 'research' ? <button className="button secondary" onClick={onStart}>Open Atlas Journey <ArrowRight size={16} aria-hidden="true" /></button> :
            openSection && <button className="button secondary" onClick={() => openSection(lesson.application.target)}>{lesson.application.label}<ArrowRight size={15} aria-hidden="true" /></button>}
          <details open={initialLesson === lesson.id}>
            <summary>Worked examples</summary>
            {lesson.examples.map(item => <section key={item.discipline}><h3>{item.discipline}</h3><p>{item.scenario}</p><p>{item.reasoning}</p></section>)}
            <p>{lesson.application.task}</p>
          </details>
        </article>;
      })}
    </section>
  </>;
}
