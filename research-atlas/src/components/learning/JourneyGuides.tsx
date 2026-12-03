import { ArrowRight, BookOpen, Compass, FlaskConical, GitCompareArrows, LibraryBig, PenLine, Search, ShieldCheck, Target } from 'lucide-react';
import { practiceLessons } from '@/lib/practice-lessons';
import type { OpenSection } from './ResearchPlannerTypes';

const icons = [Compass, Target, Search, ShieldCheck, LibraryBig, GitCompareArrows, FlaskConical, PenLine, BookOpen];

export function JourneyGuides({ onStart, openSection, initialLesson }: { onStart: () => void; openSection?: OpenSection; initialLesson?: string }) {
  return <>
    <div className="button-row"><button className="button" onClick={onStart}><Compass size={18} aria-hidden="true" />Open Atlas Journey <ArrowRight size={16} aria-hidden="true" /></button></div>
    <section className="atlas-guide-grid" aria-label="Research guides">
      {practiceLessons.map((lesson, index) => {
        const Icon = icons[index];
        return <article className="panel" key={lesson.id}>
          <span className="atlas-journey-symbol section-symbol"><Icon size={20} aria-hidden="true" /></span>
          <h2>{lesson.title}</h2><p>{lesson.takeaway}</p>
          <details open={initialLesson === lesson.id}>
            <summary>Worked examples</summary>
            {lesson.examples.map(item => <section key={item.discipline}><h3>{item.discipline}</h3><p>{item.scenario}</p><p>{item.reasoning}</p></section>)}
            <p>{lesson.application.task}</p>
            {openSection && <button className="text-button" onClick={() => openSection(lesson.application.target)}>{lesson.application.label}</button>}
          </details>
        </article>;
      })}
    </section>
  </>;
}
