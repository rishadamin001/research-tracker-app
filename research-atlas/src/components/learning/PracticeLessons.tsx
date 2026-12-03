import { useRef, useState } from 'react';
import { ArrowRight, Award, BookOpen, ClipboardCheck, FilePenLine, HelpCircle, Network, Quote, Search, ShieldCheck, Target } from 'lucide-react';
import { practiceLessons } from '@/lib/practice-lessons';
import type { PlannerTarget } from '@/lib/planner-guide';
import { External } from '@/components/shared/External';
import { readProgress, type LessonProgress, progressKey, emptyProgress, lessonMastered } from './practiceLessonProgress';
import { PracticeLessonExercise } from './PracticeLessonExercise';
import './practice-lessons.css';

const modules = [
  ['research', BookOpen, 'violet'], ['question', HelpCircle, 'amber'], ['search', Search, 'blue'],
  ['evaluate', ClipboardCheck, 'teal'], ['interpret', Quote, 'teal'], ['gap', Target, 'blue'],
  ['methods', Network, 'amber'], ['writing', FilePenLine, 'indigo'], ['publish', ShieldCheck, 'emerald'],
] as const;
const milestones = [
  ['Question Explorer', ['question']], ['Literature Explorer', ['search']], ['Evidence Investigator', ['evaluate', 'interpret']],
  ['Methods Planner', ['methods']], ['Academic Writer', ['writing']],
] as const;

export function PracticeLessons({ openSection, initialLesson, guided = true }: {
  openSection?: (target: PlannerTarget) => void; initialLesson?: string; guided?: boolean;
}) {
  const [progress, setProgress] = useState(readProgress);
  const [activeId, setActiveId] = useState(() => practiceLessons.find(lesson => lesson.id === initialLesson)?.id);
  const [review, setReview] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const dashboard = useRef<HTMLHeadingElement>(null);
  const active = practiceLessons.find(lesson => lesson.id === activeId);
  const done = practiceLessons.filter(lesson => lessonMastered(lesson, progress[lesson.id]));
  const due = practiceLessons.filter(lesson => (progress[lesson.id]?.revisitAt ?? Infinity) <= Date.now());
  const resumed = practiceLessons.filter(lesson => (progress[lesson.id]?.stage ?? 0) > 0 && !lessonMastered(lesson, progress[lesson.id]))
    .sort((a, b) => (progress[b.id].openedAt ?? 0) - (progress[a.id].openedAt ?? 0))[0];
  const next = resumed ?? practiceLessons.find(lesson => !lessonMastered(lesson, progress[lesson.id])) ?? due[0] ?? practiceLessons[0];
  const earned = milestones.filter(([, ids]) => ids.every(id => done.some(lesson => lesson.id === id)));

  function save(id: string, value: LessonProgress) {
    const next = { ...progress, [id]: value };
    setProgress(next);
    try { localStorage.setItem(progressKey, JSON.stringify(next)); setSaveFailed(false); }
    catch { setSaveFailed(true); }
  }

  function start(id: string, revisit = false) {
    const previous = progress[id] ?? emptyProgress;
    save(id, { ...previous, stage: revisit || !guided ? 2 : previous.stage ?? 0, openedAt: Date.now() });
    setReview(revisit);
    setActiveId(id);
  }

  function exit() {
    setActiveId(undefined);
    requestAnimationFrame(() => dashboard.current?.focus({ preventScroll: true }));
  }

  return <section className="planner-view academy" aria-labelledby="practice-title">
    <header className="academy-overview">
      <div><h2 id="practice-title" ref={dashboard} tabIndex={-1}>Practice research skills</h2>
        {guided && <p>Work through one short activity at a time, then try the skill in your own project.</p>}
      </div>
      <div><strong>{done.length} of {practiceLessons.length} skills demonstrated</strong>
        <progress className="academy-progress" aria-label="Skills demonstrated on this device" value={done.length} max={practiceLessons.length} />
        <small>Progress stays on this device</small>
      </div>
    </header>
    {active ? <PracticeLessonExercise key={active.id} lesson={active} progress={progress[active.id] ?? { ...emptyProgress, stage: guided ? 0 : 2 }}
      guided={guided} review={review} onProgress={value => save(active.id, value)} openSection={openSection} exit={exit} /> : <>
      <div className="button-row academy-controls">
        <button type="button" className="button" onClick={() => start(next.id, !resumed && due.some(item => item.id === next.id))}>{guided ? 'Continue learning' : 'Open next exercise'} <ArrowRight size={16} aria-hidden="true" /></button>
        {due.length > 0 && <button type="button" className="button secondary" onClick={() => start(due[0].id, true)}>Review challenge ({due.length} ready)</button>}
      </div>
      <ul className="academy-modules" aria-label="Practice lessons">
        {modules.map(([id, Icon, accent]) => {
          const lesson = practiceLessons.find(item => item.id === id)!;
          const learned = lessonMastered(lesson, progress[id]);
          const ready = due.some(item => item.id === id);
          return <li key={id} data-accent={accent}><button type="button" onClick={() => start(id, ready)}>
            <span className="academy-module-icon"><Icon size={21} aria-hidden="true" /></span>
            <strong>{lesson.title}</strong>
            {guided && <span>{lesson.takeaway}</span>}
            <small>{ready ? 'Ready to revisit' : learned ? 'Skill demonstrated' : progress[id] ? 'Continue' : 'Start lesson'}</small>
          </button></li>;
        })}
      </ul>
      {earned.length > 0 && <section className="academy-milestones" aria-label="My skill milestones">
        <h3>Skill milestones</h3><ul>{earned.map(([label]) => <li key={label}><Award size={15} aria-hidden="true" />{label}</li>)}</ul>
      </section>}
    </>}
    {saveFailed && <p role="alert">Practice progress could not be saved on this device. It remains available on this page.</p>}
    <details className="practice-sources"><summary>Learning approach and sources</summary>
      <p>Worked examples, practice from memory, and suggested review dates help you revisit skills. Apply the guidance with your instructor or supervisor.</p>
      <div className="planner-source-links">
        <External href="https://doi.org/10.1177/1529100612453266">Review of effective learning techniques</External>
        <External href="https://www.nationalacademies.org/read/24783/chapter/7">How People Learn II</External>
      </div>
    </details>
  </section>;
}
