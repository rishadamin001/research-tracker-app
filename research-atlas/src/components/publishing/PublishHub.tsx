import { useGuided } from '../guided/context';
import { publishingCopy } from './publish-copy';
import { SubmissionTimeline } from './SubmissionTimeline';
import { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, ClipboardCheck, Compass, FileCheck2, GitCompareArrows, Search } from 'lucide-react';
import { ConferencePlanner } from '@/components/conferences/ConferencePlanner';
import { PlannerWorkbench } from '@/components/planning/PlannerWorkbench';
import type { Project } from '@/lib/model';
import { JournalMatch } from './JournalMatch';
import { JournalCatalogue } from './JournalCatalogue';
import type { MatchStart } from './JournalMatchSetup';
import { PublicationWorkspace } from './PublicationWorkspace';
import './publish-hub.css';

import {tools,type PublishTool} from './publish-tools';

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

const tasks = [
  ['match', BookOpen, 'green', 'Find a journal', 'See who publishes work like yours.'],
  ['catalogue', Search, 'blue', 'Check a journal I know', 'Look it up by title or ISSN.'],
  ['venues', GitCompareArrows, 'violet', 'Compare saved journals', 'Review the journals in your project.'],
  ['conferences', CalendarDays, 'amber', 'Find a conference', 'Check dates, locations and deadlines.'],
  ['basics', Compass, 'green', 'Learn how publishing works', 'Follow a paper from draft to decision.'],
] as const;

const topics = {
  scope: ['Scope', 'Read the journal’s list of topics. Do recent papers study similar questions or use similar methods?'],
  fees: ['Fees', 'Look for submission and publication charges. Check the currency, any discounts and which fees the publisher can waive.'],
  access: ['Open access', 'Anyone can read the paper for free. The journal may still charge the author.'],
  indexing: ['Indexing', 'A database may list a journal for specific years. Check the journal’s ISSN, publisher and dates in that database.'],
  quartiles: ['Quartiles', 'Q1 to Q4 group journals by rank in a subject and year. Q1 is the top quarter. A rank cannot tell you if a paper is sound or guarantee acceptance.'],
  review: ['Peer review', 'Other researchers check your work and may suggest changes. Look for a clear review process and named editors before sending your paper.'],
  dates: ['Deadlines', 'Check the organizer’s official call for papers. Confirm the time zone, registration fee, travel costs and presentation format.'],
} as const;
const topicsFor = {
  match:['scope','fees','access'], catalogue:['indexing','review','fees'], venues:['quartiles','scope','fees','access'],
  conferences:['dates','review'], submission:['review','fees'], basics:['scope','fees','access','indexing','quartiles','review','dates'],
} as const;

function PublishingTips({tool}:{tool:keyof typeof topicsFor}) {
  const {bn,help} = useGuided();
  const t = publishingCopy(bn);
  const [topic,setTopic] = useState<keyof typeof topics>(topicsFor[tool][0]);
  const advice = topics[topic][1];
  const contents = <>
    <div className="button-row">{topicsFor[tool].map(id => <button type="button" key={id} className="button secondary"
      aria-pressed={topic===id} onClick={()=>setTopic(id)}>{t(topics[id][0])}</button>)}</div>
    <p role="status">{t(advice)}{help && <span lang="bn-BD"> · {publishingCopy(true)(advice)}</span>}</p>
  </>;
  return tool==='basics' ? <section className="publish-checks">
    <h2>{t('From draft to decision')}</h2>
    <ol>
      <li>{t('Choose a journal or conference that covers your topic. Check the costs and rules.')}</li>
      <li>{t('Prepare your paper using the instructions for authors. Submit it through the official website.')}</li>
      <li>{t('An editor may decline it or send it for peer review. If asked to revise, answer each comment and explain your changes.')}</li>
    </ol>
    <h3>{t('What should I check first?')}</h3>{contents}
  </section> : <details className="guided-publishing-tips">
    <summary>{t('What should I check first?')}</summary>{contents}
  </details>;
}

export function PublishHub({ tool: selected, onTool, project, update, onStart, onProjects, ready, focus = false }: {
  tool: PublishTool; onTool: (tool: PublishTool) => void; project?: Project; update: (patch: Partial<Project>) => void;
  onStart: () => void; onProjects: () => void; ready: boolean; focus?: boolean;
}) {
  const {bn, active} = useGuided();
  const tool = !active && selected==='catalogue' ? 'match' : !active && selected==='basics' ? 'guide' : selected;
  const t = publishingCopy(bn);
  const [intent, setIntent] = useState<typeof intentions[number]['id']>('match');
  const [check, setCheck] = useState(0);
  const [matchStart, setMatchStart] = useState<MatchStart>();
  function openMatch(start: MatchStart) { setMatchStart(start); onTool('match'); }
  const suggested = intentions.find(item => item.id === intent)!;
  return <div className="atlas-publish">
    {active ? tool==='guide' ? <section className="guided-publish" data-tour="publish-tools">
      <span className="eyebrow">{t('Research to publication')}</span>
      <h1 id="publish-prompt">{t('What would you like to do?')}</h1>
      <nav className="publish-decisions" data-tour="publish-decisions" aria-labelledby="publish-prompt">
        {tasks.map(([id, Icon, tone, label, detail])=><button key={id} type="button" className="atlas-choice publish-choice" data-tone={tone}
          onClick={()=>{setMatchStart(undefined);onTool(id);}}>
          <span className="atlas-choice-icon"><Icon size={21} aria-hidden="true"/></span>
          <span><strong>{t(label)}</strong><small>{t(detail)}</small></span>
          <ArrowRight size={17} aria-hidden="true"/>
        </button>)}
      </nav>
      <button type="button" className="button secondary publish-prepare" onClick={()=>onTool('submission')}>
        <FileCheck2 size={17} aria-hidden="true"/>{t('Submission & reviewer replies')}
      </button>
    </section> : <>
      <header className="guided-publish-task" data-tour="publish-tools">
        <button type="button" className="button secondary" onClick={()=>onTool('guide')}>
          <ArrowLeft size={17} aria-hidden="true"/>{t('Publishing choices')}
        </button>
        <h1>{t(tasks.find(([id])=>id===tool)?.[3] ?? 'Submission & reviewer replies')}</h1>
      </header>
      <div data-tour="publish-decisions"><PublishingTips tool={tool} key={tool}/></div>
      {tool==='catalogue' && <JournalCatalogue expanded/>}
    </> : <>
    <header className="atlas-navy publish-banner">
      <div><span className="eyebrow">{t("Research to publication")}</span><h1>{bn?'গবেষণা প্রকাশ':'Publish your research'}</h1>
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
    <nav className="publish-tools" aria-label={t("Publishing tools")} data-tour="publish-tools">
      {tools.map(({ id, label, icon: Icon }) => <button type="button" className="button secondary" key={id} aria-pressed={tool === id} onClick={() => { setMatchStart(undefined); onTool(id); }}>
        <Icon size={16} aria-hidden="true" />{t(label)}</button>)}
    </nav>
    {tool === 'guide' && <>
      <fieldset className="publish-decisions" data-tour="publish-decisions"><legend>{t("What would you like to do next?")}</legend>
        {intentions.map(({id, label, detail, icon: Icon, tone}) => <button className="atlas-choice publish-choice" type="button" key={id} data-tone={tone} aria-pressed={intent === id} onClick={() => setIntent(id)}>
          <span className="atlas-choice-icon"><Icon size={20} aria-hidden="true" /></span><span><strong>{label}</strong><small>{detail}</small></span>
        </button>)}
      </fieldset>
      <div className="publish-next"><div><h2>{suggested.label}</h2><p>{suggested.next}</p></div><button type="button" className="button" onClick={() => onTool(intent)}>{'Open '+tools.find(item => item.id === intent)?.label} <ArrowRight size={17} aria-hidden="true" /></button></div>
      <section className="publish-checks" aria-labelledby="publish-check-heading"><h2 id="publish-check-heading">{t("What should I check first?")}</h2>
        <div className="button-row">{checks.map(({ label }, index) => <button type="button" key={label} className="button secondary small" aria-pressed={check === index} onClick={() => setCheck(index)}>{t(label)}</button>)}</div>
        <p role="status">{checks[check]?.advice}</p>
      </section>
    </>}
    </>}
    {tool === 'submission' && project && <SubmissionTimeline key={project.id} project={project} update={update} />}
    {tool === 'match' && (ready
      ? <JournalMatch key={project?.id ?? 'standalone'} project={project} update={update} onProjects={onProjects} catalogue={selected==='catalogue'} start={matchStart ?? (focus ? 'manual' : undefined)} />
      : <p role="status">{t("Opening Journal Match…")}</p>)}
    {tool === 'conferences' && <ConferencePlanner project={project} focus={focus} key={project?.id} />}
    {(tool === 'venues' || tool === 'submission') && (project ?
      tool === 'venues' ? <PublicationWorkspace compare={active} key={project.id} project={project} update={update} onMatch={openMatch} /> :
        <PlannerWorkbench project={project} update={update} onStart={onStart} onProjects={onProjects} ready={ready} /> :
      <section className="panel">{tool === 'venues' && <div className="button-row">
        <button type="button" className="button" onClick={() => openMatch('topic')}>{t("Explore journals by subject")}</button>
      </div>}<h2>{t("Start with a project")}</h2><p>{t("Choose a project to keep venue checks and submission notes together.")}</p><div className="button-row">
        <button className="button" aria-haspopup="dialog" onClick={onStart} disabled={!ready}>{t("Start a project")}</button>
        <button className="button secondary" onClick={onProjects}>{t("My Research")}</button>
      </div></section>)}
  </div>;
}
