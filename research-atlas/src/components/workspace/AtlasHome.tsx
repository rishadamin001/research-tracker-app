import { useEffect, useState, type ReactNode } from 'react';
import { ArrowRight, BookOpen, ChevronDown, Compass, Lightbulb, Search } from 'lucide-react';
import type { Project } from '@/lib/model';
import { hasStructuredDraft } from '@/lib/writing-studio';
import {useGuided} from '../guided/context';
import './guided-home.css';
import {guidedAction} from '@/lib/mission';
import {actionLabel} from '../guided/NextAction';
import { AtlasArtwork } from './AtlasArtwork';

export function AtlasHome({ project, ready, hasDraft, ideaDraft, animateRecommendation, onJourney, onCreate, onSearch, onResearch, onWriting, onLearn, actions }: {
  project?: Project; ready: boolean; hasDraft: boolean; ideaDraft?: string; animateRecommendation: boolean;
  onJourney: () => void; onCreate: () => void; onSearch: () => void; onResearch: () => void; onWriting: () => void; onLearn: () => void; actions?: ReactNode;
}) {
  const [firstRecommendation] = useState(() => {
    try { return !localStorage.getItem('atlas-home-recommendation-v1'); } catch { return false; }
  });
  useEffect(() => {
    if (!animateRecommendation || !firstRecommendation) return;
    try { localStorage.setItem('atlas-home-recommendation-v1', 'seen'); } catch { /* An unavailable store does not block Home. */ }
  }, [animateRecommendation, firstRecommendation]);
  const writing = project && (project.manuscript.trim() || hasStructuredDraft(project));
  const [expanded, setExpanded] = useState(false);
  const {bn,active,prefs}=useGuided();
  const action=guidedAction(project,{journey:hasDraft,idea:!!ideaDraft,goal:prefs.goal});
  const returning=action.actionId!=='start';
  const primary=action.destination==='roadmap'?onResearch:action.destination==='idea'?onCreate:onJourney;
  const tr=(en:string,bd:string)=>bn?bd:en;
  return <div className={'refined-home clarity-home'+(active?' guided-compact-home':'')}>
    <h1>{returning?tr('Continue your research','গবেষণা চালিয়ে যান'):tr('Ready to start?','শুরু করতে প্রস্তুত?')}</h1>
    <section className="clarity-start" data-tour="home-paths" aria-label={tr('Choose a starting point','শুরুর পথ বেছে নিন')}>
      <button type="button" className="refined-feature" data-tour="home-journey" onClick={primary} disabled={!ready}>
        <span className="refined-feature-copy">
          {returning ? <>
            <strong>{actionLabel(action,bn)}</strong>
            <span className="clarity-subject">{project?.title || (action.actionId==='idea'?ideaDraft:undefined)}</span>
          </> : <span>{tr("We'll guide you one step at a time.",'আমরা আপনাকে ধাপে ধাপে সাহায্য করব।')}</span>}
          <span className="refined-feature-action" data-intro={animateRecommendation && firstRecommendation}>
            {returning?tr('Continue','এগিয়ে যান'):actionLabel(action,bn)} <ArrowRight size={17} aria-hidden="true"/>
          </span>
        </span>
        <AtlasArtwork kind="compass" />
      </button>
      {actions}
    </section>
    <button type="button" className="text-button clarity-toggle" aria-expanded={expanded} aria-controls="home-options" onClick={()=>setExpanded(!expanded)}>
      {returning?tr('Explore other tools','অন্যান্য সরঞ্জাম দেখুন'):tr('Other ways to start','অন্যভাবে শুরু করুন')} <ChevronDown aria-hidden="true" size={17}/>
    </button>
    <div id="home-options" hidden={!expanded}>
      <div className="clarity-options">
        <button type="button" className="refined-tile" aria-haspopup="dialog" onClick={onCreate} disabled={!ready}>
          <span className="refined-tile-icon"><Lightbulb size={22}/></span>
          <span><strong>{tr('I have an idea','একটি ধারণা আছে')}</strong>{ideaDraft && <small>{ideaDraft}</small>}</span><ArrowRight size={17}/>
        </button>
        <button type="button" className="refined-tile" onClick={onSearch}>
          <span className="refined-tile-icon"><Search size={22}/></span><strong>{tr('Find papers','গবেষণাপত্র খুঁজুন')}</strong><ArrowRight size={17}/>
        </button>
        <button type="button" className="refined-tile" onClick={onLearn}>
          <span className="refined-tile-icon"><BookOpen size={22}/></span><strong>{tr('Learn','শিখুন')}</strong><ArrowRight size={17}/>
        </button>
        {action.destination!=='primer' && <button type="button" className="refined-tile" onClick={onJourney}>
          <span className="refined-tile-icon"><Compass size={22}/></span><strong>{tr('Atlas Journey','অ্যাটলাস যাত্রা')}</strong><ArrowRight size={17}/>
        </button>}
      </div>
    <section className="refined-manuscript" aria-labelledby="manuscript-home-title">
      <AtlasArtwork kind="manuscript" />
      <div>
        <h2 id="manuscript-home-title">Manuscript Studio</h2>
        <button className="refined-manuscript-link" data-tour="home-manuscript" aria-haspopup={project ? undefined : 'dialog'} onClick={onWriting} disabled={!ready}
          aria-label={bn?'লেখা শুরু করুন':writing ? 'Continue writing' : 'Start writing in Manuscript Studio'}>{bn?(writing?'লেখা চালিয়ে যান':'লেখা শুরু করুন'):writing ? 'Continue writing' : 'Start writing'} <ArrowRight size={17} aria-hidden="true" /></button>
      </div>
    </section>
    </div>
  </div>;
}
