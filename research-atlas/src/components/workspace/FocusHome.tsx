import { useState } from 'react';
import { ArrowRight, ArrowUpRight, CalendarDays, FilePenLine, FolderOpen, Plus, Search, SlidersHorizontal, NotebookPen, LibraryBig, ListChecks, Quote } from 'lucide-react';
import { conferences, localDateKey, showDate } from '@/lib/conferences';
import { focusDefaults, goals, relevantEvents, type FocusProfile } from '@/lib/focus-studio';
import { hasStructuredDraft } from '@/lib/writing-studio';
import type { ProjectContext } from '@/lib/project-context';
import type { ProjectDestination } from '@/lib/workspace-navigation';
import { useConferenceFeed } from '@/components/conferences/useConferenceFeed';

type Props = {
  profile: FocusProfile; context?: ProjectContext; ready: boolean;
  go: (page: ProjectDestination | 'conferences', topic?: string) => void;
  edit: () => void; create: () => void; write: () => void; discover: () => void;
};

function Agenda({context, profile, go}: Pick<Props,'context'|'profile'|'go'>) {
  const { feed, warning } = useConferenceFeed();
  const [confirmed,setConfirmed] = useState(false);
  const [expanded,setExpanded] = useState(false);
  const matches = relevantEvents(feed?.events ?? conferences, localDateKey(), profile, context?.project)
    .filter(item => !confirmed || item.organizer);
  return <section className="fs-agenda" aria-label="Conference suggestions">
    <div className="fs-row"><h2>Conferences for you</h2>
      <button className="text-button" onClick={()=>go('conferences')}>All conferences <ArrowUpRight size={15}/></button>
    </div>
    <label className="preference-check"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>Organizer-confirmed only</label>
    {warning && <small role="status">{warning}</small>}
    {!matches.length && <p>{confirmed ? 'No organizer matches for this selection.' : 'No upcoming matches yet. Try another interest or browse all conferences.'}</p>}
    {matches.slice(0,expanded ? 9 : 3).map(({event,deadline,reason,organizer})=>
      <button className="fs-event" key={event.id} onClick={()=>go('conferences',event.id)}>
        <span className="fs-date" aria-hidden="true">{new Date(event.start+'T12:00:00Z').toLocaleString('en',{month:'short',timeZone:'UTC'})}<strong>{Number(event.start.slice(-2))}</strong></span>
        <span><strong>{event.title}</strong>
          <small>{showDate(event.start)} · {event.location}</small>
          <small>{organizer ? 'Organizer source' : event.provenance==='society calendar' ? 'Society listing' : 'Community lead · verify dates'} · Matches {reason}</small>
          {deadline && <small>Submission · {showDate(deadline.date)}</small>}
        </span><ArrowUpRight size={16} aria-hidden="true"/>
      </button>)}
    {matches.length>3 && <button className="text-button" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{expanded ? 'Show fewer' : 'See relevant conferences'}</button>}
  </section>;
}

export function FocusMetrics({context,go}:Pick<Props,'go'> & {context:ProjectContext}) {
  const {project,pending,unreviewedClaims} = context;
  const claims = project.papers.reduce((n,paper)=>n+(paper.evidenceClaims?.length || (paper.finding.trim() ? 1 : 0)),0);
  return <nav className="fs-metrics" aria-label="Project activity">
    <button onClick={()=>go('screen')}><LibraryBig size={17}/><strong>{project.papers.length}</strong> Papers</button>
    <button onClick={()=>go('screen')}><ListChecks size={17}/><strong>{pending.length}</strong> To screen</button>
    <button onClick={()=>go('extract')}><Quote size={17}/><strong>{claims}</strong> Evidence</button>
    <button onClick={()=>go('extract')}><strong>{unreviewedClaims.length}</strong> To review</button>
    {project.researchPlan.deadline && <span><CalendarDays size={16}/> Deadline · {showDate(project.researchPlan.deadline)}</span>}
  </nav>;
}

export function FocusHome({context,profile,ready,go,edit,create,write,discover}: Props) {
  const project = context?.project;
  const draft = project && (hasStructuredDraft(project) || project.manuscript.trim());
  const {tools} = focusDefaults(profile,project);
  const subjects = project?.discipline ? [project.discipline, project.domain] : profile.disciplines;
  const personalized = subjects.some(Boolean) || profile.interests.length>0;
  const cards = [
    {title:'New Research Project', description:'Start a study or review', icon:Plus, run:create},
    {title:'Discover Literature', description:'Search papers and sources', icon:Search, run:discover},
    {title:'Conference Finder', description:'Explore events and calls for papers', icon:CalendarDays, run:()=>go('conferences')},
  ];
  const shortcuts = tools.filter(key=>!['paper-search','writing','conferences'].includes(key));
  return <div className="fs-home">
    <header className="fs-header">
      <div className="fs-row"><span className="eyebrow">{project ? 'Active project' : 'Focus Studio'}</span>
        <button className="text-button" onClick={edit} aria-haspopup="dialog"><SlidersHorizontal size={16}/>Research preferences</button>
      </div>
      <h1>{project?.title || 'Research workspace'}</h1>
      <div className="fs-row">
        <p>{subjects.filter(Boolean).join(' · ') || profile.institution || 'Your projects, papers and manuscripts'}</p>
        <div className="button-row">{project && <button className="button small" onClick={()=>go('roadmap')}>Open research <ArrowRight size={16}/></button>}
          <button className="text-button" onClick={()=>go('projects')}><FolderOpen size={17}/>{project ? 'Switch project' : 'Open projects'}</button></div>
      </div>
      {context && <FocusMetrics context={context} go={go}/>}
    </header>
    <nav className="fs-primary" aria-label="Research actions">
      {cards.map(({title,description,icon:Icon,run})=><button key={title} onClick={run} disabled={!ready}>
        <span className="fs-icon"><Icon size={22}/></span><span><strong>{title}</strong><small>{description}</small></span><ArrowUpRight size={17} aria-hidden="true"/>
      </button>)}
    </nav>
    <div className="fs-columns">
      <div className="fs-stack">
        <section className="fs-writing">
          <FilePenLine size={25} aria-hidden="true"/>
          <h2>Manuscript Studio</h2>
          <p>{project?.writingStudio?.setup?.title || (draft ? project?.title : 'Draft, cite and export your manuscript.')}</p>
          <button className="button" onClick={write} disabled={!ready}>{draft ? 'Resume manuscript' : 'Open Manuscript Studio'} <ArrowRight size={17}/></button>
        </section>
        {project && <section className="fs-tools"><h2>Project tools</h2>
          <div className="fs-chips">{shortcuts.map(key=><button key={key} onClick={()=>go(key)}>{goals[key]}</button>)}
          <button onClick={()=>go('notebook')}><NotebookPen size={16}/>Notebook</button></div>
        </section>}
        {!project && personalized && <section className="fs-tools"><h2>Research interests</h2>
          <p>{profile.interests.join(' · ') || 'Choose topics to tailor your workspace.'}</p>
          <button className="text-button" onClick={edit} aria-haspopup="dialog">Edit interests <ArrowRight size={16}/></button>
        </section>}
      </div>
      {profile.recommendations && personalized
        ? <Agenda key={project?.id} context={context} profile={profile} go={go}/>
        : <section className="fs-agenda"><h2>Conference planning</h2>
          <p>{profile.recommendations ? 'Select a discipline or add an interest to find matching events.' : 'Personalized suggestions are off.'}</p>
          <button className="text-button" onClick={()=>go('conferences')}>All conferences <ArrowRight size={16}/></button>
          <button className="text-button" aria-haspopup="dialog" onClick={edit}>Personalize Focus Studio</button>
        </section>}
    </div>
  </div>;
}
