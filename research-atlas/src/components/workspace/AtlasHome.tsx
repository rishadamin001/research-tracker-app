import { ArrowRight, Compass, FilePenLine, Plus, Search } from 'lucide-react';
import type { Project } from '@/lib/model';
import { hasStructuredDraft } from '@/lib/writing-studio';

export function AtlasHome({ project, ready, hasDraft, onJourney, onCreate, onSearch, onResearch, onWriting }: {
  project?: Project; ready: boolean; hasDraft: boolean;
  onJourney: () => void; onCreate: () => void; onSearch: () => void; onResearch: () => void; onWriting: () => void;
}) {
  const writing = project && (project.manuscript.trim() || hasStructuredDraft(project));
  return <div className="guided-home">
    <header><h1>Make a start on your research</h1></header>
    <section className="entry-grid intent-grid" data-tour="home-paths" aria-label="Choose a starting point">
      <button className="entry-card" data-tour="home-journey" onClick={onJourney}><Compass aria-hidden="true" /><strong>I’m new to research</strong><ArrowRight size={17} aria-hidden="true" /></button>
      <button className="entry-card" aria-haspopup="dialog" onClick={onCreate} disabled={!ready}><Plus aria-hidden="true" /><strong>I have an idea</strong><ArrowRight size={17} aria-hidden="true" /></button>
      <button className="entry-card" onClick={onSearch}><Search aria-hidden="true" /><strong>Find papers</strong><ArrowRight size={17} aria-hidden="true" /></button>
    </section>
    <section className="manuscript-home-entry" aria-labelledby="manuscript-home-title">
      <span className="manuscript-home-mark"><FilePenLine size={25} aria-hidden="true" /></span>
      <h2 id="manuscript-home-title">Atlas Manuscript Studio</h2>
      <button type="button" className="button" data-tour="home-manuscript" aria-haspopup={project ? undefined : 'dialog'} onClick={onWriting} disabled={!ready}>{writing ? 'Continue writing' : 'Open Manuscript Studio'}<ArrowRight size={17} aria-hidden="true" /></button>
    </section>
    {!writing && (project || hasDraft) && <button className="button secondary" onClick={project ? onResearch : onJourney}>
      <span>{project ? 'Continue Research' : 'Resume Atlas Journey'}{project && <small>{project.title}</small>}</span><ArrowRight size={17} aria-hidden="true" />
    </button>}
  </div>;
}
