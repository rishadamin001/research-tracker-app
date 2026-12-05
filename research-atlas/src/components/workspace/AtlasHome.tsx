import { ArrowRight, BookOpen, Compass, FilePenLine, FolderOpen, LibraryBig, Plus, Search } from 'lucide-react';
import type { Project } from '@/lib/model';

export function AtlasHome({ project, recent, openRecent, ready, hasDraft, onJourney, onCreate, onSearch, onResearch, onProjects, onLibrary, onExplore, onConferences, onLearn, onWriting }: {
  project?: Project; recent: Project[]; openRecent: (id: string) => void; ready: boolean; hasDraft: boolean;
  onJourney: () => void; onCreate: () => void; onSearch: () => void; onResearch: () => void; onProjects: () => void;
  onLibrary: () => void; onExplore: () => void; onConferences: () => void; onLearn: () => void;
  onWriting: () => void;
}) {
  return <>
    <section className="atlas-home atlas-navy">
      <div><span className="eyebrow">Your research workspace</span><h1>Make a start on your research</h1><p>Turn curiosity into a question, then build your plan around evidence.</p>
        <button className="button atlas-banner-action" onClick={onJourney}>{hasDraft ? 'Open Guided Journey' : 'Start Guided Journey'}<ArrowRight size={17} aria-hidden="true" /></button>
      </div>
      <svg className="atlas-home-network" viewBox="0 0 260 150" fill="none" aria-hidden="true">
        <path d="M30 97 83 38l60 39 69-45M83 38l16 91 44-52 87 45-18-90M30 97l69 32" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="30" cy="97" r="12" fill="#9bd7cc"/><circle cx="83" cy="38" r="17" fill="#c9b8f0"/><circle cx="99" cy="129" r="9" fill="#b6cdf0"/>
        <circle cx="143" cy="77" r="26" fill="#e7f5ec"/><path d="M134 70h7l2 2 2-2h7v14h-7l-2 2-2-2h-7z" stroke="#235c53" strokeWidth="1.5" strokeLinejoin="round"/>
        <circle cx="212" cy="32" r="12" fill="#f1d2a1"/><circle cx="230" cy="122" r="15" fill="#9bd7cc"/>
      </svg>
    </section>
    <section className="manuscript-home-entry" aria-labelledby="manuscript-home-title">
      <span className="manuscript-home-mark"><FilePenLine size={25} aria-hidden="true" /></span>
      <div><h2 id="manuscript-home-title">Atlas Manuscript Studio</h2><p>Write and cite with your sources, notes and evidence beside the draft.</p></div>
      <button type="button" className="button" data-tour="home-manuscript" aria-haspopup={project ? undefined : 'dialog'} onClick={onWriting} disabled={!ready}>Open Manuscript Studio<ArrowRight size={17} aria-hidden="true" /></button>
    </section>
    <section className="entry-grid intent-grid" data-tour="home-paths" aria-label="Choose a starting point">
      <button className="entry-card" onClick={onJourney}><Compass aria-hidden="true" /><strong>I’m new to research</strong><span>Follow a guided path from interest to plan.</span><span className="intent-action">Start guided path <ArrowRight size={17} aria-hidden="true" /></span></button>
      <button className="entry-card" aria-haspopup="dialog" onClick={onCreate} disabled={!ready}><Plus aria-hidden="true" /><strong>I already have an idea</strong><span>Use your own question or start with a working title.</span><span className="intent-action">Start a project <ArrowRight size={17} aria-hidden="true" /></span></button>
      <button className="entry-card" onClick={onSearch}><Search aria-hidden="true" /><strong>Find academic papers</strong><span>Explore scholarly databases by topic or title.</span><span className="intent-action">Search for papers <ArrowRight size={17} aria-hidden="true" /></span></button>
    </section>
    <nav className="atlas-home-shortcuts" aria-label="Workspace shortcuts">
      {project && <button className="button secondary" onClick={onResearch}><BookOpen size={17} aria-hidden="true" /><span>Continue Research <small>{project.title}</small></span></button>}
      {hasDraft && <button className="button secondary" onClick={onJourney}><Compass size={17} aria-hidden="true" />Resume Atlas Journey</button>}
      <button className="text-button" onClick={onProjects}><FolderOpen size={17} aria-hidden="true" />Open saved projects</button>
      <button className="text-button" onClick={onLibrary}><LibraryBig size={17} aria-hidden="true" />Saved literature</button>
    </nav>
    {recent.length > 0 && <section className="mobile-recent" aria-label="Recent projects">
      <h2>Recent projects</h2>
      {recent.map(item => <button key={item.id} className="button secondary" onClick={() => openRecent(item.id)}><FolderOpen size={18} aria-hidden="true" />{item.title}</button>)}
    </section>}
    <nav className="secondary-paths" aria-label="More ways to explore"><button className="text-button" onClick={onExplore}>Explore disciplines</button><button className="text-button" onClick={onConferences}>Find a conference</button><button className="text-button" onClick={onLearn}>Research planner</button></nav>
  </>;
}
