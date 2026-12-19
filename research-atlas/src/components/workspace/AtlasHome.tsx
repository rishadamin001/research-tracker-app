import { useEffect, useState } from 'react';
import { ArrowRight, Compass, FilePenLine, Lightbulb, Search } from 'lucide-react';
import type { Project } from '@/lib/model';
import { hasStructuredDraft } from '@/lib/writing-studio';
import {useGuided} from '../guided/context';
import {Personalize} from '../guided/Setup';
import {resumeStage} from '@/lib/mission';
import {lessons} from '../guided/MissionContent';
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
  const returning=active&&project;
  const task=returning&&lessons[resumeStage(project)];
  const area=prefs.department||prefs.university;
  return <div className={'refined-home'+(active?' guided-compact-home':'')}>
    <header className="refined-home-heading"><h1>{returning?(bn?'যেখানে থেমেছিলেন':'Continue where you stopped'):active?(bn?'গবেষণার যাত্রা শুরু করবেন?':'Ready to start your research journey?'):'Start your research'}</h1><Personalize/></header>
    <section className="refined-starts" data-tour="home-paths" aria-label={bn?'শুরুর পথ বেছে নিন':'Choose a starting point'}>
      <button className="refined-feature" data-tour="home-journey" onClick={returning?onResearch:onJourney}>
        <span className="refined-feature-copy">
          <strong>{returning?project.title:bn?'প্রথম গবেষণা শুরু করি':'I’m new to research'}</strong>
          <span className="refined-feature-badge">{returning?(bn?'আমার গবেষণা':'My Research'):active&&area?area:bn?'নতুনদের জন্য':'Recommended for beginners'}</span>
          <span className="refined-feature-action" data-intro={animateRecommendation && firstRecommendation}>{task?task.title[bn?1:0]:bn?'ধাপে ধাপে শুরু করুন':'Start guided research'} <ArrowRight size={17} aria-hidden="true" /></span>
        </span>
        <AtlasArtwork kind="compass" />
      </button>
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
    {ideaDraft && <button className="refined-resume" aria-haspopup="dialog" onClick={onCreate} disabled={!ready}>
      <Lightbulb size={21} aria-hidden="true" />
      <span><strong>{bn?'ধারণা নিয়ে কাজ চালিয়ে যান':'Continue shaping your idea'}</strong><small>{ideaDraft}</small></span>
      <ArrowRight size={17} aria-hidden="true" />
    </button>}
    {returning&&<button type="button" className="refined-resume" onClick={onJourney}><Compass size={18}/>{bn?'অ্যাটলাস যাত্রা':'Atlas Journey'}<ArrowRight size={17}/></button>}
    {!returning && !ideaDraft && !writing && (project || hasDraft) && <button className="refined-resume" onClick={project ? onResearch : onJourney}>
      {project ? <FilePenLine size={21} aria-hidden="true" /> : <Compass size={21} aria-hidden="true" />}
      <span><strong>{project ? 'Continue Research' : 'Resume Atlas Journey'}</strong>{project && <small>{project.title}</small>}</span>
      <ArrowRight size={17} aria-hidden="true" />
    </button>}
  </div>;
}
