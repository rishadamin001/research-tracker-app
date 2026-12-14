import { useEffect, useState } from 'react';
import { ArrowRight, Compass, FilePenLine, Lightbulb, Search } from 'lucide-react';
import type { Project } from '@/lib/model';
import { hasStructuredDraft } from '@/lib/writing-studio';
import { AtlasArtwork } from './AtlasArtwork';

export function AtlasHome({ project, ready, hasDraft, ideaDraft, animateRecommendation, onJourney, onCreate, onSearch, onResearch, onWriting }: {
  project?: Project; ready: boolean; hasDraft: boolean; ideaDraft?: string; animateRecommendation: boolean;
  onJourney: () => void; onCreate: () => void; onSearch: () => void; onResearch: () => void; onWriting: () => void;
}) {
  const [firstRecommendation] = useState(() => {
    try { return !localStorage.getItem('atlas-home-recommendation-v1'); } catch { return false; }
  });
  useEffect(() => {
    if (!animateRecommendation || !firstRecommendation) return;
    try { localStorage.setItem('atlas-home-recommendation-v1', 'seen'); } catch { /* An unavailable store does not block Home. */ }
  }, [animateRecommendation, firstRecommendation]);
  const writing = project && (project.manuscript.trim() || hasStructuredDraft(project));
  return <div className="refined-home">
    <header className="refined-home-heading"><h1>Start your research</h1></header>
    <section className="refined-starts" data-tour="home-paths" aria-label="Choose a starting point">
      <button className="refined-feature" data-tour="home-journey" aria-labelledby="guided-home-title guided-home-action" aria-describedby="guided-home-badge" onClick={onJourney}>
        <span className="refined-feature-copy">
          <span id="guided-home-badge" className="refined-feature-badge">Recommended for beginners</span>
          <strong id="guided-home-title">I’m new to research</strong>
          <span id="guided-home-action" className="refined-feature-action" data-intro={animateRecommendation && firstRecommendation}>Start guided research <ArrowRight size={17} aria-hidden="true" /></span>
        </span>
        <AtlasArtwork kind="compass" />
      </button>
      <button className="refined-tile" aria-haspopup="dialog" onClick={onCreate} disabled={!ready}>
        <span className="refined-tile-icon"><Lightbulb size={23} aria-hidden="true" /></span><span><strong>I have an idea</strong><small>Shape your idea</small></span><ArrowRight size={17} aria-hidden="true" />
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
          aria-label={writing ? 'Continue writing' : 'Start writing in Manuscript Studio'}>{writing ? 'Continue writing' : 'Start writing'} <ArrowRight size={17} aria-hidden="true" /></button>
      </div>
    </section>
    {ideaDraft && <button className="refined-resume" aria-haspopup="dialog" onClick={onCreate} disabled={!ready}>
      <Lightbulb size={21} aria-hidden="true" />
      <span><strong>Continue shaping your idea</strong><small>{ideaDraft}</small></span>
      <ArrowRight size={17} aria-hidden="true" />
    </button>}
    {!ideaDraft && !writing && (project || hasDraft) && <button className="refined-resume" onClick={project ? onResearch : onJourney}>
      {project ? <FilePenLine size={21} aria-hidden="true" /> : <Compass size={21} aria-hidden="true" />}
      <span><strong>{project ? 'Continue Research' : 'Resume Atlas Journey'}</strong>{project && <small>{project.title}</small>}</span>
      <ArrowRight size={17} aria-hidden="true" />
    </button>}
  </div>;
}
