import {useStudyLabels} from '@/components/guided/studyLabels';
import {useGuided} from '../guided/context';
import { CircleHelp, Compass, Ellipsis, LibraryBig, Plus, Search } from 'lucide-react';
import { useEffect, useState } from 'react';

type Destination = 'overview' | 'paper-search' | 'library';

export function MobileNavigation({ active, navigate, openNew, openMore }: {
  active: string;
  navigate: (view: Destination) => void;
  openNew: () => void;
  openMore: () => void;
}) {
  const {t,bn}=useGuided();
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    function measure() {
      const focused = document.activeElement;
      const editing = focused instanceof HTMLElement &&
        (focused.isContentEditable || focused.matches('textarea, input:not([type]), input:is([type="search"],[type="text"],[type="url"],[type="email"],[type="number"],[type="password"],[type="tel"])'));
      setKeyboardOpen(Boolean(editing && viewport && viewport.scale === 1 && innerHeight - viewport.height > 100));
    }
    viewport.addEventListener('resize', measure);
    document.addEventListener('focusin', measure);
    document.addEventListener('focusout', measure);
    return () => {
      viewport.removeEventListener('resize', measure);
      document.removeEventListener('focusin', measure);
      document.removeEventListener('focusout', measure);
    };
  }, []);
  function link(view: Destination, label: string, Icon: typeof Compass) {
    return <button type="button" aria-current={active === view ? 'page' : undefined} onClick={() => navigate(view)}>
      <Icon size={22} aria-hidden="true" />{t(label)}
    </button>;
  }
  return <nav className="mobile-dock" data-keyboard-open={keyboardOpen} aria-label={bn?'মোবাইল নেভিগেশন':'Mobile navigation'}>
    {link('overview', 'Home', Compass)}
    {link('paper-search', 'Discover', Search)}
    <button type="button" className="mobile-create" aria-haspopup="dialog" data-tour="new-project" onClick={openNew}><Plus size={22} aria-hidden="true" />{t('New')}</button>
    {link('library', 'Library', LibraryBig)}
    <button type="button" data-tour="mobile-more" aria-haspopup="dialog" onClick={openMore}><Ellipsis size={22} aria-hidden="true" />{t('More')}</button>
  </nav>;
}

export function MobileToolbarHelp({ onClick }: { onClick: () => void }) {
  const {bn} = useGuided();
  return <button type="button" className="mobile-help icon-button" aria-label={bn ? 'এই পাতার নির্দেশনা' : 'Section walkthrough'} aria-haspopup="dialog" onClick={onClick}>
    <CircleHelp size={21} aria-hidden="true" />
  </button>;
}

export function MobileToolbarMore({ onClick }: { onClick: () => void }) {
  const studyLabel=useStudyLabels();
  return <button type="button" className="mobile-help icon-button" aria-label={studyLabel("More")} aria-haspopup="dialog" onClick={onClick}>
    <Ellipsis size={21} aria-hidden="true" />
  </button>;
}
