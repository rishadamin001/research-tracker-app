import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Compass } from 'lucide-react';
import { hasTutorialOffer, readTour, rememberTutorialOffer, writeTour, type TourStatus } from './onboardingStorage';
import { useGuided } from '../guided/context';
import { Setup } from '../guided/Setup';

const FeatureTour = lazy(() => import('./FeatureTour'));

type Props = {
  view: string;
  guided: boolean;
  automaticTours: boolean;
  existingWork: boolean;
  replay?: boolean;
  openFeature: (index: number) => void;
  onSettled: () => void;
};

export function WorkspaceOrientation({ view, guided, automaticTours, existingWork, replay, openFeature, onSettled }: Props) {
  const personal = useGuided();
  const { bn } = personal;
  const [state, setState] = useState(() => replay ? {status:'in-progress' as const, step:0} : readTour());
  const [active, setActive] = useState(Boolean(replay));
  const [setup, setSetup] = useState(() => !replay && !existingWork && automaticTours && guided &&
    view === 'overview' && !hasTutorialOffer() && personal.prefs.status === 'new' &&
    (state.status === 'new' || state.status === 'dismissed'));
  const trigger = useRef<HTMLButtonElement>(null);

  function remember(status: TourStatus, step: number) {
    rememberTutorialOffer();
    writeTour({status, step});
    setState({status, step});
  }
  function start(step: number) {
    remember('in-progress', step);
    setActive(true);
    setSetup(false);
  }
  function close(status: TourStatus, destination?: number) {
    remember(status, state.step);
    setSetup(false);
    setActive(false);
    onSettled();
    if (destination !== undefined) openFeature(destination);
    else requestAnimationFrame(() => {
      if (!document.activeElement || document.activeElement === document.body) {
        (trigger.current ?? document.querySelector<HTMLElement>('#main'))?.focus({ preventScroll: true });
      }
    });
  }
  useEffect(() => {
    if (replay) {
      rememberTutorialOffer();
      writeTour({status:'in-progress',step:0});
    }
  }, [replay]);
  useEffect(() => {
    if (!active && !setup) return;
    const pause = () => close(active ? 'in-progress' : 'skipped');
    window.addEventListener('popstate', pause);
    return () => window.removeEventListener('popstate', pause);
  });

  if (setup) return <Setup tour={() => start(0)} settled={() => close('skipped')}/>;
  if (active) return <Suspense fallback={<p role="status">{bn?'খুলছে…':'Opening tour…'}</p>}>
    <FeatureTour step={state.step} move={step => remember('in-progress',step)}
      back={() => {
        if (state.step) remember('in-progress', state.step - 1);
        else if (guided && personal.enabled && !replay) {
          personal.change({step:1});
          setActive(false);
          setSetup(true);
        } else close('in-progress');
      }}
      pause={() => close('in-progress')} skip={() => close('skipped')}
      finish={index => close('completed',index)} guided={guided}/>
  </Suspense>;

  const resume = state.status === 'in-progress' || state.status === 'replay-requested';
  if (view === 'overview' && resume) {
    return <button ref={trigger} type="button" className="text-button feature-replay" aria-haspopup="dialog"
      onClick={() => start(state.step)}>
      <Compass size={18}/>{bn?'টিউটোরিয়ালে ফিরুন':'Resume tour'}
    </button>;
  }
  return null;
}
