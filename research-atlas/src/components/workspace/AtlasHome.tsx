import { useEffect, useState } from 'react';
import { ArrowRight, Compass, FilePenLine, Lightbulb, Search } from 'lucide-react';
import type { Project } from '@/lib/model';
import { hasStructuredDraft } from '@/lib/writing-studio';
import {useGuided} from '../guided/context';
import {Personalize} from '../guided/Setup';
import {guidedAction} from '@/lib/mission';
import {actionLabel} from '../guided/NextAction';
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
  const {bn,active,prefs}=useGuided();
  const action=guidedAction(project,{journey:hasDraft,idea:!!ideaDraft,goal:prefs.goal});
  const returning=active && action.actionId!=='start';
  const primary=active && action.destination==='roadmap'?onResearch:active && action.destination==='idea'?onCreate:onJourney;
  return <div className={'refined-home'+(active?' guided-compact-home':'')}>
    <header className="refined-home-heading"><h1>{returning?(bn?'যেখান থেকে থেমেছিলেন, সেখান থেকে শুরু করুন':'Continue where you stopped'):active?(bn?'প্রথম গবেষণা শুরু করুন':'Start your first research'):'Start your research'}</h1><Personalize/></header>
    <section className="refined-starts" data-tour="home-paths" aria-label={bn?'শুরুর পথ বেছে নিন':'Choose a starting point'}>
      <button className="refined-feature" data-tour="home-journey" onClick={primary}>
        <span className="refined-feature-copy">
          {active ? <>
            <span className="refined-feature-badge">{project?(bn?'আমার গবেষণা':'My Research'):action.actionId==='idea'?'Atlas Idea Lab':'Atlas Journey'}</span>
            {returning ? <strong>{project?.title || (action.actionId==='idea'?ideaDraft:bn?'আপনার গবেষণা পরিকল্পনা':'Your research plan')}</strong>
              : <span className="first-research">{bn?'বিষয় বাছাই থেকে শুরু করে ধাপে ধাপে গবেষণা করতে শিখুন।':"We’ll help you find a topic and learn research one step at a time."}</span>}
          </> : <><strong>I’m new to research</strong><span className="refined-feature-badge">Recommended for beginners</span></>}
          <span className="refined-feature-action" data-intro={animateRecommendation && firstRecommendation}>{active?actionLabel(action,bn):'Start guided research'} <ArrowRight size={17} aria-hidden="true" /></span>
        </span>
        <AtlasArtwork kind="compass" />
      </button>
      {active && <h2 className="explore-atlas">{bn?'আরও ঘুরে দেখুন':'Explore Research Atlas'}</h2>}
      <button className="refined-tile" aria-haspopup="dialog" onClick={onCreate} disabled={!ready}>
        <span className="refined-tile-icon"><Lightbulb size={23} aria-hidden="true" /></span><span><strong>{bn?'একটি ধারণা আছে':'I have an idea'}</strong><small>{bn?'প্রশ্ন তৈরি করুন':'Shape your idea'}</small></span><ArrowRight size={17} aria-hidden="true" />
      </button>
      <button className="refined-tile" onClick={onSearch}>
        <span className="refined-tile-icon"><Search size={22} aria-hidden="true" /></span><strong>{bn?'গবেষণাপত্র খুঁজুন':'Find papers'}</strong><ArrowRight size={17} aria-hidden="true" />
      </button>
    </section>
    <section className="refined-manuscript" aria-labelledby="manuscript-home-title">
      <AtlasArtwork kind="manuscript" />
      <div>
        <h2 id="manuscript-home-title">Manuscript Studio</h2>
        <button className="refined-manuscript-link" data-tour="home-manuscript" aria-haspopup={project ? undefined : 'dialog'} onClick={onWriting} disabled={!ready}
          aria-label={bn?'লেখা শুরু করুন':writing ? 'Continue writing' : 'Start writing in Manuscript Studio'}>{bn?(writing?'লেখা চালিয়ে যান':'লেখা শুরু করুন'):writing ? 'Continue writing' : 'Start writing'} <ArrowRight size={17} aria-hidden="true" /></button>
      </div>
    </section>
    {ideaDraft && !(active && action.actionId==='idea') && <button className="refined-resume" aria-haspopup="dialog" onClick={onCreate} disabled={!ready}>
      <Lightbulb size={21} aria-hidden="true" />
      <span><strong>{bn?'ধারণা নিয়ে কাজ চালিয়ে যান':'Continue shaping your idea'}</strong><small>{ideaDraft}</small></span>
      <ArrowRight size={17} aria-hidden="true" />
    </button>}
    {returning&&action.destination!=='primer'&&<button type="button" className="refined-resume" onClick={onJourney}><Compass size={18}/>{bn?'অ্যাটলাস যাত্রা':'Atlas Journey'}<ArrowRight size={17}/></button>}
    {!returning && !ideaDraft && !writing && (project || hasDraft) && <button className="refined-resume" onClick={project ? onResearch : onJourney}>
      {project ? <FilePenLine size={21} aria-hidden="true" /> : <Compass size={21} aria-hidden="true" />}
      <span><strong>{project ? 'Continue Research' : 'Resume Atlas Journey'}</strong>{project && <small>{project.title}</small>}</span>
      <ArrowRight size={17} aria-hidden="true" />
    </button>}
  </div>;
}
