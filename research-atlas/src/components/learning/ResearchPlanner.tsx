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

export function ResearchPlanner({ onStart, onConferences, openSection, workbench, initialLesson, applied, contextualActivity }: {
  onStart: () => void;
  onConferences: () => void;
  openSection?: OpenSection;
  workbench?: ReactNode;
  contextualActivity?: ReactNode;
  initialLesson?: string;
  applied: readonly string[];
}) {
  const [section, setSection] = useState<typeof sections[number]['id']>('practice');
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const activeCategory = sections.find(entry => entry.id === section)!;
  const [showIntroduction, setShowIntroduction] = useState(false);
  function chooseSection(id: typeof section) { setSection(id); setShowIntroduction(false); setCategoriesOpen(false); }
  return <div className="research-planner">
    <div className="page-heading learn-heading"><h1>Learn by doing</h1><button type="button" className="button secondary" aria-expanded={showIntroduction} onClick={() => setShowIntroduction(!showIntroduction)}>{showIntroduction ? 'Close tutorial' : 'Tutorial'}</button></div>
    {showIntroduction && <header className="planner-hero">
      <div>
        <h2>Plan and develop a research paper</h2>
        <p>Find your next step, see an example, and keep your plan beside the work. Start anywhere and come back as your project takes shape.</p>
        <div className="button-row">
          {workbench && <button type="button" className="button" onClick={() => chooseSection('plan')}>Open my plan <ArrowRight size={16} aria-hidden="true" /></button>}
          <button type="button" className="button secondary" onClick={onStart}>Start Atlas Journey <ArrowRight size={16} aria-hidden="true" /></button>
        </div>
      </div>
      <ol className="planner-hero-map" aria-label="Three phases of a research project">
        <li><Search size={18} aria-hidden="true" /><span><small>01 · DEFINE</small><strong>Ask a question</strong></span></li>
        <li><FlaskConical size={18} aria-hidden="true" /><span><small>02 · INVESTIGATE</small><strong>Gather evidence</strong></span></li>
        <li><FileText size={18} aria-hidden="true" /><span><small>03 · SHARE</small><strong>Write and revise</strong></span></li>
      </ol>
    </header>}
    {section === 'practice' && <AcademyHeader applied={applied} />}
    <div className="atlas-learning-selector">
      <button className="button secondary" aria-expanded={categoriesOpen} aria-controls="academy-categories" onClick={() => setCategoriesOpen(open => !open)}>
        <activeCategory.icon size={18} aria-hidden="true"/>{activeCategory.label}<span aria-hidden="true">⌄</span>
      </button>
      <nav id="academy-categories" className="planner-nav" aria-label="Research planner sections" hidden={!categoriesOpen}>
      {sections.filter(item => item.id !== 'plan' || workbench).map(({ id, label, icon: Icon }) =>
        <button key={id} type="button" aria-pressed={section === id} onClick={() => chooseSection(id)}><Icon size={17} aria-hidden="true" />{label}</button>
      )}
      </nav>
    </div>
    {section === 'practice' && contextualActivity}
    {section === 'practice' && <JourneyGuides applied={applied} onStart={onStart} openSection={openSection} initialLesson={initialLesson} />}
    {section === 'journey' && <ResearchPlannerJourney openSection={openSection} />}
    {section === 'data' && <ResearchPlannerDataGuide openSection={openSection} />}
    {section === 'toolkit' && <ResearchPlannerToolkit />}
    {section === 'integrity' && <ResearchPlannerPublishingChecks openSection={openSection} />}
    {section === 'basics' && <ResearchGuide onStart={onStart} onConferences={onConferences} embedded />}
    {section === 'plan' && workbench}
  </div>;
}
