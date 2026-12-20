import { useGuided } from '../guided/context';
import { banglaLesson } from '../guided/AcademyBn';
import { useRef, useState } from 'react';
import { ArrowRight, Award, BookOpen, ClipboardCheck, FilePenLine, HelpCircle, Network, Quote, Search, ShieldCheck, Target } from 'lucide-react';
import { practiceLessons as originalLessons } from '@/lib/practice-lessons';
import type { PlannerTarget } from '@/lib/planner-guide';
import { External } from '@/components/shared/External';
import { readProgress, type LessonProgress, progressKey, emptyProgress, lessonMastered } from './practiceLessonProgress';
import { PracticeLessonExercise } from './PracticeLessonExercise';
import { AtlasArtwork } from '@/components/workspace/AtlasArtwork';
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

export function PracticeLessons({ openSection, initialLesson, recommended, projectTitle }: {
  openSection?: (target: PlannerTarget) => void; initialLesson?: string; recommended?: string; projectTitle?: string;
}) {
  const {bn}=useGuided();
  const practiceLessons=bn?originalLessons.map(banglaLesson):originalLessons;
  const skillNames:Record<typeof milestones[number][0],string>={
    'Question Explorer':'গবেষণার প্রশ্ন','Literature Explorer':'গবেষণাপত্র খোঁজা','Evidence Investigator':'প্রমাণ যাচাই',
    'Methods Planner':'পদ্ধতির পরিকল্পনা','Academic Writer':'গবেষণাপত্র লেখা',
  };
  const [progress, setProgress] = useState(readProgress);
  const [activeId, setActiveId] = useState(() => practiceLessons.find(lesson => lesson.id === initialLesson)?.id);
  const [review, setReview] = useState(false);
  const [shelf, setShelf] = useState<'all'|'review'>();
  const [saveFailed, setSaveFailed] = useState(false);
  const dashboard = useRef<HTMLHeadingElement>(null);
  const active = practiceLessons.find(lesson => lesson.id === activeId);
  const done = practiceLessons.filter(lesson => lessonMastered(lesson, progress[lesson.id]));
  const due = practiceLessons.filter(lesson => (progress[lesson.id]?.revisitAt ?? Infinity) <= Date.now());
  const resumed = practiceLessons.filter(lesson => (progress[lesson.id]?.stage ?? 0) > 0 && !lessonMastered(lesson, progress[lesson.id]))
    .sort((a, b) => (progress[b.id].openedAt ?? 0) - (progress[a.id].openedAt ?? 0))[0];
  const next = practiceLessons.find(lesson => lesson.id === recommended) ?? resumed
    ?? due[0] ?? practiceLessons.find(lesson => !lessonMastered(lesson, progress[lesson.id])) ?? practiceLessons[0];
  const continuing = (progress[next.id]?.stage ?? 0)>0;
  const visible = shelf === 'review' ? modules.filter(([id]) => progress[id]) : modules;
  const earned = milestones.filter(([, ids]) => ids.every(id => done.some(lesson => lesson.id === id)));

  function save(id: string, value: LessonProgress) {
    const next = { ...progress, [id]: value };
    setProgress(next);
    try { localStorage.setItem(progressKey, JSON.stringify(next)); setSaveFailed(false); }
    catch { setSaveFailed(true); }
  }

  function start(id: string, revisit = false) {
    const previous = progress[id] ?? emptyProgress;
    save(id, { ...previous, stage: revisit ? 2 : previous.stage ?? 0, openedAt: Date.now() });
    setReview(revisit);
    setActiveId(id);
  }

  function exit() {
    setActiveId(undefined);
    requestAnimationFrame(() => dashboard.current?.focus());
  }

  return <section className="planner-view academy" aria-label={bn?'অ্যাটলাস একাডেমি':'Atlas Academy'}>
    {active ? <PracticeLessonExercise key={active.id} lesson={active} progress={progress[active.id] ?? { ...emptyProgress, stage: 0 }}
      guided review={review} onProgress={value => save(active.id, value)} openSection={openSection} exit={exit} /> : <>
      <header className="atlas-navy academy-banner academy-next">
        <div>
          <span className="eyebrow">{bn?'পরের ধাপের জন্য দরকারি কিছু শিখুন':'Learn something useful for your next step'}</span>
          <h2 ref={dashboard} tabIndex={-1}>{next.title}</h2>
          <p>{next.takeaway}</p>
          {projectTitle && <p><small>{bn?'আপনার প্রকল্প · ':'Your project · '}<bdi>{projectTitle}</bdi></small></p>}
          <button type="button" className="button" onClick={() => start(next.id)}>
            {bn ? continuing?'পাঠ চালিয়ে যান':'পাঠ শুরু করুন' : continuing?'Continue lesson':'Start lesson'} <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
        <AtlasArtwork kind="academy" />
      </header>
      <div className="button-row academy-controls">
        <button type="button" className="button secondary" aria-expanded={shelf==='all'} onClick={()=>setShelf(shelf==='all'?undefined:'all')}>
          <BookOpen size={17}/>{bn?'সব পাঠ দেখুন':'Explore all lessons'}
        </button>
        <button type="button" className="button secondary" aria-expanded={shelf==='review'} onClick={()=>setShelf(shelf==='review'?undefined:'review')}>
          <ClipboardCheck size={17}/>{bn?'আগের পাঠ আবার দেখুন':'Review something I learned'}
        </button>
      </div>
      {shelf && <>
      {!visible.length ? <p role="status">{bn?'পাঠ শুরু করলে এখানে আবার দেখতে পারবেন।':'Start a lesson to see it here for review.'}</p> : <>
      <p>{bn ? 'এই ডিভাইসে সঠিক উত্তর দিয়েছেন '+done.length.toLocaleString('bn-BD')+'টি পাঠে।' : 'Practice checks passed on this device · '+done.length+' of '+practiceLessons.length}</p>
      <progress className="academy-progress" aria-label={bn?'সঠিক উত্তর দিয়েছেন':'Practice checks passed'} value={done.length} max={practiceLessons.length} />
      <ul className="academy-modules" aria-label={bn?'দক্ষতার অনুশীলন':'Practice lessons'}>
        {visible.map(([id, Icon, accent]) => {
          const lesson = practiceLessons.find(item => item.id === id)!;
          const learned = lessonMastered(lesson, progress[id]);
          const ready = due.some(item => item.id === id);
          return <li key={id} data-accent={accent}><button type="button" onClick={() => start(id, ready)}>
            <span className="academy-module-icon"><Icon size={21} aria-hidden="true" /></span>
            <strong>{lesson.title}</strong>
            <span>{lesson.takeaway}</span>
            <small>{bn ? ready?'আবার দেখুন':learned?'সঠিক উত্তর দিয়েছেন':progress[id]?'চালিয়ে যান':'পাঠ শুরু করুন' : ready ? 'Ready to revisit' : learned ? 'Practice check passed' : progress[id] ? 'Continue' : 'Start lesson'}</small>
          </button></li>;
        })}
      </ul>
      {earned.length > 0 && <section className="academy-milestones" aria-label={bn?'আমার অর্জিত দক্ষতা':'My skill milestones'}>
        <h3>{bn?'অনুশীলনের মাইলফলক':'Practice milestones'}</h3><ul>{earned.map(([label]) => <li key={label}><Award size={15} aria-hidden="true" />{bn?skillNames[label]:label}</li>)}</ul>
      </section>}
      </>}
      </>}
    </>}
    {saveFailed && <p role="alert">{bn?'এই ডিভাইসে অগ্রগতি রাখা যায়নি। আপাতত এই পৃষ্ঠায় থাকবে।':'Practice progress could not be saved on this device. It remains available on this page.'}</p>}
    <details className="practice-sources"><summary>{bn?'শেখার পদ্ধতি ও উৎস':'Learning approach and sources'}</summary>
      <p>{bn?'উদাহরণ দেখুন, মনে করে চেষ্টা করুন আর নির্দিষ্ট সময় পরে আবার দেখুন। শিক্ষক বা তত্ত্বাবধায়কের সহায়তায় কাজে লাগান।':'Worked examples, practice from memory, and suggested review dates help you revisit skills. Apply the guidance with your instructor or supervisor.'}</p>
      <div className="planner-source-links">
        <External href="https://doi.org/10.1177/1529100612453266">{bn?'শেখার কার্যকর কৌশল নিয়ে পর্যালোচনা':'Review of effective learning techniques'}</External>
        <External href="https://www.nationalacademies.org/read/24783/chapter/7">How People Learn II</External>
      </div>
    </details>
  </section>;
}
