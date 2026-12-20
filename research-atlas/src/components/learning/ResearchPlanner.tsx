import {useGuided} from '../guided/context';
import type { Project } from '@/lib/model';
import { resumeStage } from '@/lib/mission';
import { lessonForStage } from './lessonForStage';
import {PracticeLessons} from './PracticeLessons';
import { type ReactNode, useState } from 'react';
import { BookOpen, Compass, FlaskConical, Wrench, ShieldCheck, ListChecks, ArrowRight, Search, FileText } from 'lucide-react';
import { AcademyHeader, JourneyGuides } from './JourneyGuides';
import { ResearchGuide } from './ResearchGuide';
import type { OpenSection } from './ResearchPlannerTypes';
import { ResearchPlannerJourney } from './ResearchPlannerJourney';
import { ResearchPlannerDataGuide } from './ResearchPlannerDataGuide';
import { ResearchPlannerToolkit } from './ResearchPlannerToolkit';
import { ResearchPlannerPublishingChecks } from './ResearchPlannerPublishingChecks';
import './research-planner.css';

const sections = [
  { id: 'practice', label: 'Research guides', icon: BookOpen },
  { id: 'journey', label: 'Your research journey', icon: Compass },
  { id: 'data', label: 'Data, surveys & analysis', icon: FlaskConical },
  { id: 'toolkit', label: 'Toolkit', icon: Wrench },
  { id: 'integrity', label: 'Publishing checks', icon: ShieldCheck },
  { id: 'basics', label: 'Research basics', icon: BookOpen },
  { id: 'plan', label: 'My plan', icon: ListChecks },
] as const;

export function ResearchPlanner({ onStart, onConferences, openSection, workbench, initialLesson, applied, contextualActivity, project }: {
  project?: Project;
  onStart: () => void;
  onConferences: () => void;
  openSection?: OpenSection;
  workbench?: ReactNode;
  contextualActivity?: ReactNode;
  initialLesson?: string;
  applied: readonly string[];
}) {
  const {bn,active,prefs}=useGuided();
  const [practicing,practice]=useState(!initialLesson && !contextualActivity);
  const guidedPractice = active && practicing;
  const recommended = active && project ? lessonForStage[resumeStage(project)]
    : prefs.goal==='papers'?'search':prefs.goal==='question'?'question':prefs.goal==='publish'?'publish':undefined;
  const labels:Record<typeof sections[number]['id'],string>={
    practice:'গবেষণার নির্দেশিকা',journey:'আপনার গবেষণার যাত্রা',data:'তথ্য, জরিপ ও বিশ্লেষণ',
    toolkit:'প্রয়োজনীয় সরঞ্জাম',integrity:'প্রকাশের আগে যাচাই',basics:'গবেষণার মূল কথা',plan:'আমার পরিকল্পনা',
  };
  const [section, setSection] = useState<typeof sections[number]['id']>('practice');
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const activeCategory = sections.find(entry => entry.id === section)!;
  const [showIntroduction, setShowIntroduction] = useState(false);
  function chooseSection(id: typeof section) { setSection(id); practice(false); setShowIntroduction(false); setCategoriesOpen(false); }
  return <div className="research-planner">
    <div className="page-heading learn-heading"><h1>{bn?'কাজ করে শিখুন':'Learn by doing'}</h1><button type="button" className="button secondary" aria-expanded={showIntroduction} onClick={() => setShowIntroduction(!showIntroduction)}>{bn ? showIntroduction?'নির্দেশনা বন্ধ করুন':'নির্দেশনা' : showIntroduction ? 'Close tutorial' : 'Tutorial'}</button></div>
    {showIntroduction && <header className="planner-hero">
      <div>
        <h2>{bn?'গবেষণাপত্রের পরিকল্পনা থেকে লেখা':'Plan and develop a research paper'}</h2>
        <p>{bn?'পরের ধাপ দেখুন, উদাহরণ পড়ুন আর পরিকল্পনা সঙ্গে রাখুন। যেখানে সুবিধা শুরু করুন। পরে আবার ফিরতে পারবেন।':'Find your next step, see an example, and keep your plan beside the work. Start anywhere and come back as your project takes shape.'}</p>
        <div className="button-row">
          {workbench && <button type="button" className="button" onClick={() => chooseSection('plan')}>{bn?'আমার পরিকল্পনা খুলুন':'Open my plan'} <ArrowRight size={16} aria-hidden="true" /></button>}
          <button type="button" className="button secondary" onClick={onStart}>{bn?'অ্যাটলাস যাত্রা শুরু করুন':'Start Atlas Journey'} <ArrowRight size={16} aria-hidden="true" /></button>
        </div>
      </div>
      <ol className="planner-hero-map" aria-label={bn?'গবেষণার তিন অংশ':'Three phases of a research project'}>
        <li><Search size={18} aria-hidden="true" /><span><small>{bn?'০১ · ঠিক করুন':'01 · DEFINE'}</small><strong>{bn?'প্রশ্ন করুন':'Ask a question'}</strong></span></li>
        <li><FlaskConical size={18} aria-hidden="true" /><span><small>{bn?'০২ · খুঁজুন':'02 · INVESTIGATE'}</small><strong>{bn?'প্রমাণ সংগ্রহ করুন':'Gather evidence'}</strong></span></li>
        <li><FileText size={18} aria-hidden="true" /><span><small>{bn?'০৩ · জানান':'03 · SHARE'}</small><strong>{bn?'লিখুন ও সংশোধন করুন':'Write and revise'}</strong></span></li>
      </ol>
    </header>}
    {section === 'practice' && !guidedPractice && <AcademyHeader applied={applied} />}
    {section === 'practice' && guidedPractice && <PracticeLessons openSection={openSection} initialLesson={initialLesson}
      recommended={recommended} projectTitle={project?.title} />}
    <div className="atlas-learning-selector">
      <button className="button secondary" aria-expanded={categoriesOpen} aria-controls="academy-categories" onClick={() => setCategoriesOpen(open => !open)}>
        <activeCategory.icon size={18} aria-hidden="true"/>{guidedPractice?(bn?'নির্দেশিকা ও সরঞ্জাম':'Guides and tools'):bn?labels[section]:activeCategory.label}<span aria-hidden="true">⌄</span>
      </button>
      <nav id="academy-categories" className="planner-nav" aria-label={bn?'গবেষণা পরিকল্পনার বিভাগ':'Research planner sections'} hidden={!categoriesOpen}>
      {active && <button type="button" aria-pressed={guidedPractice} onClick={()=>{chooseSection('practice');practice(true);}}>
        <BookOpen size={17}/>{bn?'আমার পাঠ':'My lessons'}
      </button>}
      {sections.filter(item => item.id !== 'plan' || workbench).map(({ id, label, icon: Icon }) =>
        <button key={id} type="button" aria-pressed={!guidedPractice && section === id} onClick={() => chooseSection(id)}><Icon size={17} aria-hidden="true" />{bn?labels[id]:label}</button>
      )}
      </nav>
    </div>
    {section === 'practice' && !guidedPractice && contextualActivity}
    {section === 'practice' && !guidedPractice && <JourneyGuides applied={applied} onStart={onStart} openSection={openSection} initialLesson={initialLesson} />}
    {section === 'journey' && <ResearchPlannerJourney openSection={openSection} />}
    {section === 'data' && <ResearchPlannerDataGuide openSection={openSection} />}
    {section === 'toolkit' && <ResearchPlannerToolkit />}
    {section === 'integrity' && <ResearchPlannerPublishingChecks openSection={openSection} />}
    {section === 'basics' && <ResearchGuide onStart={onStart} onConferences={onConferences} embedded />}
    {section === 'plan' && workbench}
  </div>;
}
