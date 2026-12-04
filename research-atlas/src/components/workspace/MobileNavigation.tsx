import { CircleHelp, Compass, Ellipsis, LibraryBig, Plus, Search } from 'lucide-react';

type Destination = 'overview' | 'paper-search' | 'library';

export function MobileNavigation({ active, navigate, openNew, openMore }: {
  active: string;
  navigate: (view: Destination) => void;
  openNew: () => void;
  openMore: () => void;
}) {
  function link(view: Destination, label: string, Icon: typeof Compass) {
    return <button type="button" aria-current={active === view ? 'page' : undefined} onClick={() => navigate(view)}>
      <Icon size={22} aria-hidden="true" />{label}
    </button>;
  }
  return <nav className="mobile-dock" aria-label="Mobile navigation">
    {link('overview', 'Home', Compass)}
    {link('paper-search', 'Discover', Search)}
    <button type="button" className="mobile-create" aria-haspopup="dialog" data-tour="new-project" onClick={openNew}><Plus size={22} aria-hidden="true" />New</button>
    {link('library', 'Library', LibraryBig)}
    <button type="button" data-tour="mobile-more" aria-haspopup="dialog" onClick={openMore}><Ellipsis size={22} aria-hidden="true" />More</button>
  </nav>;
}

export function MobileToolbarHelp({ onClick }: { onClick: () => void }) {
  return <button type="button" className="mobile-help icon-button" aria-label="Section walkthrough" aria-haspopup="dialog" onClick={onClick}>
    <CircleHelp size={21} aria-hidden="true" />
  </button>;
}

export function MobileToolbarMore({ onClick }: { onClick: () => void }) {
  return <button type="button" className="mobile-help icon-button" aria-label="More" aria-haspopup="dialog" onClick={onClick}>
    <Ellipsis size={21} aria-hidden="true" />
  </button>;
}
