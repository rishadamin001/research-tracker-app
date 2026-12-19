import {useGuided} from '../guided/context';
import { useEffect, useRef, useState } from 'react';
import { BookOpen, CircleHelp, Compass, FileText, Filter, LibraryBig, Map, Search, Send } from 'lucide-react';
import { hasTutorialOffer, readSectionTour, rememberTutorialOffer, writeSectionTour } from './onboardingStorage';
import { TourSpotlight } from './TourSpotlight';
import { useMobileViewport } from '@/components/workspace/mobileViewport';

const lessons = {
  overview: { title: 'Home', steps: [
    { target: 'home-journey', title: 'Choose a starting point', icon: Compass, text: 'Start Atlas Journey, create a project from your idea, or search papers. All three paths remain available when you have an active project.' },
    { target: 'workspace-mode', title: 'Choose your workspace', icon: Map, text: 'Guided Explorer offers walkthroughs and examples. Focus Studio makes research tools easier to reach. Both use the same project.' },
  ] },
  primer: { title: 'Atlas Journey', steps: [
    { target: 'journey-decisions', title: 'Make one decision at a time', icon: Compass, text: 'Select a choice or use your own words. Choose Skip when you are still deciding.' },
    { target: 'journey-canvas', title: 'Review your research canvas', icon: Map, text: 'Your choices and draft papers stay in this browser. You can edit the canvas, leave and resume, or transfer the plan to a project.' },
  ] },
  'paper-search': { title: 'Discover', steps: [
    { target: 'discover-query', title: 'Search for papers', icon: Search, text: 'Try two specific concepts, such as commuter students and study spaces. Choose a database and check which parts of your topic it covers.' },
    { target: 'discover-filters', title: 'Narrow the search', icon: Filter, text: 'Use a year or access filter when helpful. On the results, relevance measures how closely the record matches your words. Quartiles describe the venue.' },
    { target: 'discover-paper', title: 'Inspect a paper before saving', icon: BookOpen, text: 'Open a preview, check the publisher and publication date, and follow available related-paper links. Save promising papers to your project for screening.' },
  ] },
  library: { title: 'Library', steps: [
    { target: 'library-search', title: 'Find your saved reference', icon: Search, text: 'Search a title, author or DOI. Filter by project, reading status or collection when sources are available.' },
    { target: 'library-entry', title: 'Open a reference in context', icon: LibraryBig, text: 'Expand the record to review its details. Screening decisions and evidence notes stay with the project that recorded them.' },
  ] },
  roadmap: { title: 'My Research', steps: [
    { target: 'project-next', title: 'Find the next useful action', icon: Map, text: 'Use the project roadmap and Research Navigator to decide what to work on next. You can skip ahead or revisit work.' },
    { target: 'project-tasks', title: 'Move between parts of your study', icon: Compass, text: 'Open Question, Study, Evidence, Notebook, Writing or Publishing from the project tabs. A recorded task is a progress signal for this project.' },
  ] },
  evidence: { title: 'Evidence', steps: [
    { target: 'evidence-sources', title: 'Choose a source', icon: LibraryBig, text: 'Read the evidence before recording an inclusion or exclusion reason. Keep the reason tied to your study criteria.' },
    { target: 'evidence-finding', title: 'Record a finding you can locate', icon: FileText, text: 'Record findings with a page, table or section. Keep your interpretation separate, and add any limitations that affect your claim.' },
  ] },
  methods: { title: 'Study planning', steps: [
    { target: 'project-task-heading', title: 'Plan a feasible study', icon: Map, text: 'Start with your purpose and what evidence could answer the question. Consider data access, who or what you can study, and any ethics approvals.' },
    { target: 'study-plan', title: 'Record how you would do it', icon: FileText, text: 'Describe sampling, measurement and analysis in enough detail for someone else to understand the plan.' },
  ] },
  writing: { title: 'Manuscript Studio', steps: [
    { target: 'writing-outline', title: 'Organize the manuscript', icon: FileText, text: 'Open the outline to jump between sections, rename a heading or change the order.' },
    { target: 'writing-format', title: 'Format and cite as you write', icon: FileText, text: 'Select text to format it. Use Cite to open the saved-source panel at your current insertion point.' },
    { target: 'writing-draft', title: 'Draft one section', icon: FileText, text: 'Write a working draft here. The writing guide offers optional prompts for this section.' },
    { target: 'writing-desk', title: 'Work with your research', icon: BookOpen, text: 'Find a paper, insert located evidence, or open your notebook without leaving the draft.' },
    { target: 'writing-commands', title: 'Open tools while drafting', icon: FileText, text: 'Open Writing commands or type / on a blank line to find tables, citations and research tools.' },
    { target: 'writing-preview', title: 'Review before sharing', icon: FileText, text: 'Preview the section order, citations and bibliography, then choose an export.' },
  ] },
  'publish-hub': { title: 'Publish', steps: [
    { target: 'publish-tools', title: 'Choose a publishing tool', icon: Send, text: 'Use Conference Finder for deadlines or Journal Match for journals that published related work.' },
    { target: 'publish-decisions', title: 'Check the opportunity', icon: Filter, text: 'Verify fees, scope and submission requirements on the venue’s official site. Keep candidates and preparation notes with your project.' },
  ] },
} as const;

const workedExamples: Record<string, string> = {
  'home-journey': 'Interested in quiet campus spaces? In Atlas Journey, choose an interest and narrow it to a group or setting. You can change your choices before saving a project.',
  'journey-decisions': 'For a hypothetical campus study, “Which quiet spaces do commuting students use?” gives you a group and a setting. You can leave the study design open until you read relevant work.',
  'discover-query': 'For a campus study, try “commuter students study spaces”. If that returns little, keep one idea and try a synonym such as “campus learning spaces”. Record each query you actually ran.',
  'discover-filters': 'If the project covers 2020 onward, set the year limit to 2020 and record why. An open-access filter can make reading easier but may exclude relevant subscription papers.',
  'project-tasks': 'You can record a reading decision before finishing your methods plan. Revisit that decision when the study criteria change, and keep your original reason in the project history.',
  'evidence-finding': 'In a hypothetical paper, page 12 might report that six interviewees used the library between classes. Record that observation with its locator. Put your explanation for why they did so in a separate interpretation.',
  'project-task-heading': 'To describe where students study, a short survey may fit. To understand why they choose a place, interviews might fit better. Neither design alone shows that the space improved grades.',
  'writing-draft': 'Write “Six interviewees reported using the library between classes” if that is what the source states. Cite the page and label any explanation of the pattern as your interpretation.',
};
function sectionFor(view: string) {
  return ['screen', 'extract'].includes(view) ? 'evidence' : view === 'discover' ? 'paper-search' : view === 'publication' ? 'publish-hub' : view;
}

export function hasSectionWalkthrough(view: string) {
  return Object.hasOwn(lessons, sectionFor(view));
}

export function SectionWalkthrough({ view, automatic, compact = false, externalTrigger = false, onExampleSearch }: {
  view: string; automatic: boolean; compact?: boolean; externalTrigger?: boolean; onExampleSearch?: (query: string) => void;
}) {
  const {bn,t}=useGuided();
  const section = sectionFor(view);
  const lesson = lessons[section as keyof typeof lessons];
  const progressKey = section === 'writing' ? 'writing-021' : section;
  const mobile = useMobileViewport();
  const [state, setState] = useState(() => readSectionTour(progressKey));
  const [eligible, setEligible] = useState(() => !hasTutorialOffer(progressKey));
  const invite = Boolean(lesson) && automatic && eligible && state.status === 'new';
  useEffect(() => {
    if (invite) rememberTutorialOffer(progressKey);
  }, [invite, progressKey]);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement>(null);
  function record(status: typeof state.status, step = state.step) {
    const updated = { status, step };
    setState(updated); writeSectionTour(progressKey, updated);
  }
  function close(status: typeof state.status) {
    record(status); setOpen(false);
    requestAnimationFrame(() => (opener.current?.isConnected ? opener.current : trigger.current)?.focus({ preventScroll: true }));
  }
  useEffect(() => {
    if (!open) return;
    function dismiss(event: KeyboardEvent) { if (event.key === 'Escape') { event.preventDefault(); close('in-progress'); } }
    document.addEventListener('keydown', dismiss);
    return () => document.removeEventListener('keydown', dismiss);
  });
  if (!lesson) return null;
  const label=bn?({Evidence:'প্রমাণ', 'Study planning':'গবেষণার পরিকল্পনা', Publishing:'প্রকাশনা'} as Record<string,string>)[lesson.title]??t(lesson.title):lesson.title;
  function start() {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setEligible(false);
    record('in-progress', state.status === 'in-progress' && state.step < (lesson?.steps.length ?? 0) ? state.step : 0);
    setOpen(true);
  }
  return <>
    <aside hidden={externalTrigger} className={'atlas-section-help' + (invite && !compact ? ' section-tour-invite' : '')} data-section={section} aria-label={bn?label+' নির্দেশনা':label+' walkthrough'}>
      {invite && !compact && <div className="section-tour-intro"><Compass size={22} aria-hidden="true"/><div>
        <strong>{bn?label+' চিনে নিন':'Get to know '+label}</strong><p>{bn?lesson.steps.length.toLocaleString('bn-BD')+'টি ছোট ধাপে শিখুন।':<>Follow {lesson.steps.length} quick steps on this page.</>}</p>
      </div></div>}
      <div className="button-row">
        <button type="button" data-section-walkthrough className={invite ? 'button small' : 'button secondary small'} aria-haspopup="dialog" ref={trigger} onClick={start}>
          <CircleHelp size={17} aria-hidden="true"/>{bn?(state.status==='completed'?'আবার দেখুন':section==='overview'?'শুরুর নির্দেশনা':'কীভাবে কাজ করে দেখুন'):state.status === 'completed' ? 'Replay section walkthrough' : section === 'overview' && compact ? 'Home tutorial' : 'Show me how on this page'}
        </button>
        {invite && <button className="button secondary small" type="button" onClick={() => { setEligible(false); close('skipped'); }}>{bn?'এখন নয়':'Skip this walkthrough'}</button>}
      </div>
    </aside>
    {open && <TourSpotlight steps={lesson.steps.map(step => ({
      ...step,
      example: workedExamples[step.target],
      target: mobile && step.target === 'discover-filters' ? 'discover-mobile-filters'
        : mobile && step.target === 'workspace-mode' ? 'mobile-more' : step.target,
    }))} sectionTitle={label} index={state.step}
      onExampleSearch={onExampleSearch && (query => { record('completed'); setOpen(false); onExampleSearch(query); })} move={step => record('in-progress', step)}
      skip={() => close('skipped')} dismiss={() => close('in-progress')} finish={() => close('completed')} />}
  </>;
}
