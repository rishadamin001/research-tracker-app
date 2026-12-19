import { useGuided } from '../guided/context';
import { banglaLesson } from '../guided/AcademyBn';
import { AtlasArtwork } from '@/components/workspace/AtlasArtwork';
import { ArrowRight, BookOpen, Check, Compass, FlaskConical, GitCompareArrows, LibraryBig, PenLine, Search, ShieldCheck, Target } from 'lucide-react';
import { practiceLessons } from '@/lib/practice-lessons';
import type { OpenSection } from './ResearchPlannerTypes';

const icons = [Compass, Target, Search, ShieldCheck, LibraryBig, GitCompareArrows, FlaskConical, PenLine, BookOpen];
const tones = ['violet', 'blue', 'green', 'rose', 'amber'] as const;
const activityOrder = ['research', 'question', 'search', 'evaluate', 'interpret', 'gap', 'methods', 'writing', 'publish'];
const activities = activityOrder.map(id => practiceLessons.find(lesson => lesson.id === id)!);

export function AcademyHeader({ applied }: { applied: readonly string[] }) {
  const {bn}=useGuided();
  return <header className="atlas-navy academy-banner">
      <div><h2>{bn?'অ্যাটলাস একাডেমি':'Atlas Academy'}</h2><p>{bn?'উদাহরণ দেখে অনুশীলন করুন। তারপর নিজের প্রকল্পে কাজে লাগান।':'Practice with examples, then apply the skill in your project.'}</p>
        <label htmlFor="academy-progress">{bn ? activities.length.toLocaleString('bn-BD')+'টির মধ্যে '+applied.length.toLocaleString('bn-BD')+'টি কাজে লাগিয়েছেন' : applied.length+' of '+activities.length+' activities applied'}</label>
        <progress id="academy-progress" max={activities.length} value={applied.length} /></div>
      <AtlasArtwork kind="academy" />
    </header>;
}

export function JourneyGuides({ onStart, openSection, initialLesson, applied }: {
  onStart: () => void; openSection?: OpenSection; initialLesson?: string; applied: readonly string[];
}) {
  const {bn,help}=useGuided();
  return <>
    <section className="atlas-guide-grid academy-activities" aria-label={bn?'গবেষণার নির্দেশিকা':'Research guides'}>
      {activities.map((original, index) => {
        const lesson=bn?banglaLesson(original):original;
        const Icon = icons[index];
        const complete = applied.includes(lesson.id);
        return <article className="panel academy-activity" key={lesson.id} data-tone={tones[index % tones.length]}>
          <div className="academy-card-heading"><span className="atlas-journey-symbol section-symbol"><Icon size={20} aria-hidden="true" /></span>
            {complete && <span className="academy-applied"><Check size={15} aria-hidden="true" />{bn?'কাজে লাগিয়েছেন':'Applied'}</span>}
          </div>
          <h2>{lesson.id === 'research' ? bn?'আপনার আগ্রহ খুঁজে নিন':'Discover your research interests' : lesson.title}</h2>
          {lesson.id === 'research' ? <button className="button secondary" onClick={onStart}>{bn?'অ্যাটলাস যাত্রা খুলুন':'Open Atlas Journey'} <ArrowRight size={16} aria-hidden="true" /></button> :
            openSection && <button className="button secondary" onClick={() => openSection(lesson.application.target)}>{lesson.application.label}<ArrowRight size={15} aria-hidden="true" /></button>}
          {help&&<details lang="bn-BD"><summary>বাংলা সাহায্য</summary><p>{banglaLesson(original).takeaway}</p></details>}
          <details open={initialLesson === lesson.id}>
            <summary>{bn?'উদাহরণ দেখুন':'Worked examples'}</summary>
            <p>{lesson.takeaway}</p>
            {lesson.examples.map(item => <section key={item.discipline}><h3>{item.discipline}</h3><p>{item.scenario}</p><p>{item.reasoning}</p></section>)}
            <p>{lesson.application.task}</p>
          </details>
        </article>;
      })}
    </section>
  </>;
}
