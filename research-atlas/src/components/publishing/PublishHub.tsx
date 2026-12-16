import { SubmissionTimeline } from './SubmissionTimeline';
import { useState } from 'react';
import { ArrowRight, BookOpen, CalendarDays, ClipboardCheck, Compass, FileCheck2, LibraryBig, Search } from 'lucide-react';
import { ConferencePlanner } from '@/components/conferences/ConferencePlanner';
import { PlannerWorkbench } from '@/components/planning/PlannerWorkbench';
import type { Project } from '@/lib/model';
import { JournalMatch } from './JournalMatch';
import type { MatchStart } from './JournalMatchSetup';
import { PublicationWorkspace } from './PublicationWorkspace';
import './publish-hub.css';

const tools = [
  { id: 'guide', label: 'Publishing guide', icon: Compass },
  { id: 'match', label: 'Journal Match', icon: Search },
  { id: 'venues', label: 'Venue finder', icon: LibraryBig },
  { id: 'conferences', label: 'Conference finder', icon: CalendarDays },
  { id: 'submission', label: 'Submission & reviewer replies', icon: FileCheck2 },
] as const;
export type PublishTool = typeof tools[number]['id'];
export function publishToolFromHash(hash: string): PublishTool {
  const tool = new URLSearchParams(hash.split('?')[1]).get('tool');
  return tools.find(item => item.id === tool)?.id ?? 'guide';
}

const intentions = [
  { id: 'match', label: 'Find a journal', detail: 'Use a few keywords to discover journals that publish related work.', next: 'Start with your topic and the audience you want to reach. Compare the supporting articles before shortlisting a journal.', icon: BookOpen, tone: 'green' },
  { id: 'conferences', label: 'Find a conference', detail: 'Compare locations and deadlines using organizer-linked listings.', next: 'Check the call for papers on the organizer’s site, including the submission deadline and presentation format.', icon: CalendarDays, tone: 'blue' },
  { id: 'venues', label: 'Check a venue', detail: 'Verify the scope, fees and review process before applying.', next: 'Open the venue’s official author guidelines and record what you can verify for your project.', icon: ClipboardCheck, tone: 'violet' },
  { id: 'submission', label: 'Prepare a submission', detail: 'Organize your submission or work through reviewer comments.', next: 'Work through the submission requirements or pair each reviewer comment with the change you plan to make.', icon: FileCheck2, tone: 'amber' },
] as const;
const checks = [
  { label: 'Scope', advice: 'Read the official scope and compare a few recent articles or conference papers with your topic and methods.' },
  { label: 'Costs', advice: 'Check fee and waiver pages, registration, and travel costs. Record the currency and when you checked each price.' },
  { label: 'Dates', advice: 'Use the organizer’s deadline and time zone. Allow time to meet formatting and co-author review requirements.' },
  { label: 'Peer review', advice: 'Look for the review procedure, named editors or committee, and the venue’s policies on revisions and anonymity.' },
];

export function PublishHub({ tool, onTool, project, update, onStart, onProjects, ready, focus = false }: {
  tool: PublishTool; onTool: (tool: PublishTool) => void; project?: Project; update: (patch: Partial<Project>) => void;
  onStart: () => void; onProjects: () => void; ready: boolean; focus?: boolean;
}) {
  const [intent, setIntent] = useState<typeof intentions[number]['id']>('match');
  const [check, setCheck] = useState(0);
  const [matchStart, setMatchStart] = useState<MatchStart>();
  function openMatch(start: MatchStart) { setMatchStart(start); onTool('match'); }
  const suggested = intentions.find(item => item.id === intent)!;
  return <div className="atlas-publish">
    <header className="atlas-navy publish-banner">
      <div><span className="eyebrow">Research to publication</span><h1>Publish your research</h1>
        <p>{project ? 'Plan where to share your work and what to prepare for submission.' : 'Explore journals, conferences and the steps to submission.'}</p></div>
      <svg viewBox="0 0 160 86" fill="none" aria-hidden="true">
        <path d="M18 57h39l22-31h58" stroke="#9ddac9" strokeWidth="2" strokeDasharray="4 5"/>
        <rect x="10" y="36" width="34" height="39" rx="7" fill="#d9efe7"/>
        <path d="M19 48h16m-16 7h16m-16 7h9" stroke="#255d55" strokeWidth="2" strokeLinecap="round"/>
        <rect x="65" y="15" width="36" height="37" rx="7" fill="#c8baf1"/>
        <path d="m74 35 5 5 12-13" stroke="#3d306c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <circle cx="137" cy="26" r="16" fill="#b8dcec"/>
        <path d="m130 26 5 5 9-10" stroke="#1c4963" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </header>
    <nav className="publish-tools" aria-label="Publishing tools" data-tour="publish-tools">
      {tools.map(({ id, label, icon: Icon }) => <button type="button" className="button secondary" key={id} aria-pressed={tool === id} onClick={() => { setMatchStart(undefined); onTool(id); }}>
        <Icon size={16} aria-hidden="true" />{label}</button>)}
    </nav>
    {tool === 'guide' && <>
      <fieldset className="publish-decisions" data-tour="publish-decisions"><legend>What would you like to do next?</legend>
        {intentions.map(({id, label, detail, icon: Icon, tone}) => <button className="atlas-choice publish-choice" type="button" key={id} data-tone={tone} aria-pressed={intent === id} onClick={() => setIntent(id)}>
          <span className="atlas-choice-icon"><Icon size={20} aria-hidden="true" /></span><span><strong>{label}</strong><small>{detail}</small></span>
        </button>)}
      </fieldset>
      <div className="publish-next"><div><h2>{suggested.label}</h2><p>{suggested.next}</p></div><button type="button" className="button" onClick={() => onTool(intent)}>Open {tools.find(item => item.id === intent)?.label} <ArrowRight size={17} aria-hidden="true" /></button></div>
      <section className="publish-checks" aria-labelledby="publish-check-heading"><h2 id="publish-check-heading">What should I check first?</h2>
        <div className="button-row">{checks.map(({ label }, index) => <button type="button" key={label} className="button secondary small" aria-pressed={check === index} onClick={() => setCheck(index)}>{label}</button>)}</div>
        <p role="status">{checks[check].advice}</p>
      </section>
    </>}
    {tool === 'submission' && project && <SubmissionTimeline key={project.id} project={project} update={update} />}
    {tool === 'match' && (ready
      ? <JournalMatch key={project?.id ?? 'standalone'} project={project} update={update} onProjects={onProjects} start={matchStart ?? (focus ? 'manual' : undefined)} />
      : <p role="status">Opening Journal Match…</p>)}
    {tool === 'conferences' && <ConferencePlanner project={project} focus={focus} key={project?.id} />}
    {(tool === 'venues' || tool === 'submission') && (project ?
      tool === 'venues' ? <PublicationWorkspace key={project.id} project={project} update={update} onMatch={openMatch} /> :
        <PlannerWorkbench project={project} update={update} onStart={onStart} onProjects={onProjects} ready={ready} /> :
      <section className="panel">{tool === 'venues' && <div className="button-row">
        <button type="button" className="button" onClick={() => openMatch('topic')}>Explore journals by subject</button>
      </div>}<h2>Start with a project</h2><p>Choose a project to keep venue checks and submission notes together.</p><div className="button-row">
        <button className="button" aria-haspopup="dialog" onClick={onStart} disabled={!ready}>Start a project</button>
        <button className="button secondary" onClick={onProjects}>My projects</button>
      </div></section>)}
  </div>;
}
