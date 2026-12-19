import { useEffect, useRef, useState } from 'react';
import { Compass } from 'lucide-react';
import { hasTutorialOffer, readTour, rememberTutorialOffer, writeTour, type TourStatus } from './onboardingStorage';
import { tourSteps } from './tourSteps';
import { TourSpotlight } from './TourSpotlight';
import { useGuided } from '../guided/context';
import { Setup } from '../guided/Setup';
import { WelcomeDialog } from './WelcomeDialog';

type Props = { view: string; guided: boolean; automaticTours: boolean; activationRequested: boolean; openMenu: (open: boolean) => void; startJourney: () => void; shapeIdea: () => void; papers: () => void; onSettled: () => void };

export function WorkspaceOrientation({ view, guided, automaticTours, activationRequested, openMenu, startJourney, shapeIdea, papers, onSettled }: Props) {
  const personal=useGuided();
  const [state, setState] = useState(readTour);
  const [active, setActive] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const [activated, setActivated] = useState(hasTutorialOffer);
  const welcome = !activated && !active && guided && automaticTours && (view === 'overview' || activationRequested);
  const visible = active;
  function acknowledge() {
    rememberTutorialOffer();
    setActivated(true);
  }
  function remember(status: TourStatus, step: number) {
    const next = {status, step};
    writeTour(next); setState(next);
  }
  function close(status: TourStatus, restore = true) {
    remember(status, state.step); setActive(false); openMenu(false);
    onSettled();
    if (restore) requestAnimationFrame(() => (trigger.current ?? document.querySelector<HTMLElement>('#main'))?.focus({preventScroll:true}));
  }
  function start(replay: boolean) {
    remember(replay ? 'replay-requested' : 'in-progress', replay ? 0 : state.step);
    setActive(true);
  }
  useEffect(() => {
    if (!visible) return;
    const media = matchMedia('(max-width: 900px)');
    const step = tourSteps[state.step];
    const showsHomePaths = step?.target === 'home-paths' && view === 'overview' && guided;
    const adjust = () => openMenu(media.matches && Boolean(step) && !showsHomePaths);
    adjust(); media.addEventListener('change',adjust);
    return () => media.removeEventListener('change',adjust);
  }, [guided, openMenu, state.step, visible, view]);
  useEffect(() => () => { if (active) openMenu(false); },[active,openMenu]);
  useEffect(() => {
    if (!visible) return;
    const escape = (e: KeyboardEvent) => { if(e.key==='Escape'){ e.preventDefault(); close('in-progress'); } };
    const back = () => close('in-progress');
    const Watcher = (window as Window & { CloseWatcher?: new () => EventTarget & {destroy:()=>void} }).CloseWatcher;
    const watcher=Watcher ? new Watcher() : undefined;
    watcher?.addEventListener('close',back);
    document.addEventListener('keydown',escape);
    window.addEventListener('popstate',back);
    return () => { watcher?.destroy(); document.removeEventListener('keydown',escape); window.removeEventListener('popstate',back); };
  });
  if (welcome && personal.enabled && view==='overview' && !activationRequested && personal.prefs.status==='new') return <Setup
    tour={()=>{acknowledge();start(true);}} settled={()=>{acknowledge();onSettled();}}/>;
  if (welcome) return <WelcomeDialog
    start={() => { acknowledge(); start(true); }}
    skip={() => { acknowledge(); onSettled(); }}
    explore={() => { acknowledge(); onSettled(); }}
  />;
  if (visible) return <TourSpotlight index={state.step} move={step=>remember('in-progress',step)} skip={()=>close('skipped')} dismiss={()=>close('in-progress')} finish={action=>{
    close('completed',!action);
    if(action==='journey') startJourney();
    if(action==='idea') shapeIdea();
    if(action==='papers') papers();
  }}/>;
  const resume = state.status === 'in-progress' || state.status === 'replay-requested';
  if(view!=='preferences' && !(view==='overview' && guided && resume)) return null;
  return <section className="panel orientation-invite" aria-label={personal.bn?'কাজের জায়গা চিনে নিন':'Workspace tour'}><Compass aria-hidden="true"/><div><h2>{personal.bn?'কাজের জায়গা চিনে নিন':'Workspace tour'}</h2><p>{personal.bn?'কোন কাজে কোন সরঞ্জাম লাগবে দেখুন।':'Find the tools for each part of your research.'}</p></div><button ref={trigger} type="button" className="button secondary" onClick={()=>start(view==='preferences' || !resume)}>{view==='preferences' ? (personal.bn?'আবার দেখুন':'Replay workspace tour') : (personal.bn?'নির্দেশনায় ফিরুন':'Resume tour')}</button></section>;
}
