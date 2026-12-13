import { ArrowRight, Compass, FilePenLine, Plus, Search } from 'lucide-react';
import type { Project } from '@/lib/model';
import { hasStructuredDraft } from '@/lib/writing-studio';
import { AtlasArtwork } from './AtlasArtwork';

export function AtlasHome({ project, ready, hasDraft, onJourney, onCreate, onSearch, onResearch, onWriting }: {
  project?: Project; ready: boolean; hasDraft: boolean;
  onJourney: () => void; onCreate: () => void; onSearch: () => void; onResearch: () => void; onWriting: () => void;
}) {
  const writing = project && (project.manuscript.trim() || hasStructuredDraft(project));
  return <div className="refined-home">
    <header className="refined-home-heading"><h1>Start your research</h1></header>
    <section className="refined-starts" data-tour="home-paths" aria-label="Choose a starting point">
      <button className="refined-feature" data-tour="home-journey" onClick={onJourney} aria-label="I’m new to research">
        <span className="refined-feature-copy">
          <Compass size={24} aria-hidden="true" />
          <strong>I’m new to research</strong>
          <span className="refined-feature-action">Start guided journey <ArrowRight size={17} aria-hidden="true" /></span>
        </span>
        <AtlasArtwork kind="compass" />
      </button>
      <button className="refined-tile" aria-haspopup="dialog" onClick={onCreate} disabled={!ready}>
        <span className="refined-tile-icon"><Plus size={24} aria-hidden="true" /></span><strong>I have an idea</strong><ArrowRight size={17} aria-hidden="true" />
      </button>
      <button className="refined-tile" onClick={onSearch}>
        <span className="refined-tile-icon"><Search size={22} aria-hidden="true" /></span><strong>Find papers</strong><ArrowRight size={17} aria-hidden="true" />
      </button>
    </section>
    <section className="refined-manuscript" aria-labelledby="manuscript-home-title">
      <AtlasArtwork kind="manuscript" />
      <div>
        <h2 id="manuscript-home-title">Manuscript Studio</h2>
        <button className="refined-manuscript-link" data-tour="home-manuscript" aria-haspopup={project ? undefined : 'dialog'} onClick={onWriting} disabled={!ready}
          aria-label={writing ? 'Continue writing' : 'Open Manuscript Studio'}>{writing ? 'Continue writing' : 'Start writing'} <ArrowRight size={17} aria-hidden="true" /></button>
      </div>
    </section>
    {!writing && (project || hasDraft) && <button className="refined-resume" onClick={project ? onResearch : onJourney}>
      {project ? <FilePenLine size={21} aria-hidden="true" /> : <Compass size={21} aria-hidden="true" />}
      <span><strong>{project ? 'Continue Research' : 'Resume Atlas Journey'}</strong>{project && <small>{project.title}</small>}</span>
      <ArrowRight size={17} aria-hidden="true" />
    </button>}
  </div>;
}
