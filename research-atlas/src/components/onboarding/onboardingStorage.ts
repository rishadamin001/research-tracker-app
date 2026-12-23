import { features } from '../workspace/features';

const key = 'atlas-onboarding-v2';
export type TourStatus = 'new' | 'in-progress' | 'skipped' | 'dismissed' | 'completed' | 'replay-requested';
export type TourState = { status: TourStatus; step: number };
const states: TourStatus[] = ['new','in-progress','skipped','dismissed','completed','replay-requested'];

export function readTour(): TourState {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (saved && states.includes(saved.status) && Number.isInteger(saved.step) && saved.step >= 0 && saved.step <= features.length) {
      // Never resume a new demonstration at an unrelated old spotlight position.
      return { status: saved.status, step: saved.tour === 'features' ? saved.step : 0 };
    }
    const previous = JSON.parse(localStorage.getItem('atlas-workspace-tour-v1') ?? 'null');
    if (previous?.status === 'complete') return {status:'completed',step:features.length};
    if (previous?.status === 'skipped') return {status:'skipped',step:0};
    if (previous?.status === 'started') return {status:'in-progress',step:0};
    // Earlier versions stored tour, reading, search and display preferences independently.
    const known = Object.keys(localStorage).some(name => /^(atlas-|research-atlas)/.test(name));
    return { status: known ? 'dismissed' : 'new', step: 0 };
  } catch { return { status: 'dismissed', step: 0 }; }
}
export function writeTour(state: TourState) {
  try { localStorage.setItem(key, JSON.stringify({ ...state, tour:'features' })); } catch { /* Current-session choices still apply. */ }
}

export function readSectionTour(section: string): TourState {
  try {
    const saved = JSON.parse(localStorage.getItem(key + ':' + section) ?? 'null');
    if (saved && states.includes(saved.status) && Number.isInteger(saved.step) && saved.step >= 0 && saved.step <= 10) return saved;
  } catch { /* Manual walkthroughs are available without browser storage. */ }
  return { status: 'new', step: 0 };
}

export function writeSectionTour(section: string, state: TourState) {
  try { localStorage.setItem(key + ':' + section, JSON.stringify(state)); } catch { /* Current-session choices still apply. */ }
}

// A new activation version can offer an introduction without erasing past tours.
const activationKey = 'atlas-tutorial-activation-v1';
const encountered = new Set<string>();

export function hasTutorialOffer(section?: string): boolean {
  const name = section ? activationKey + ':' + section : activationKey;
  if (encountered.has(name)) return true;
  try { return localStorage.getItem(name) === 'seen'; } catch { return false; }
}

export function rememberTutorialOffer(section?: string) {
  const name = section ? activationKey + ':' + section : activationKey;
  encountered.add(name);
  try { localStorage.setItem(name, 'seen'); } catch { /* Respect this choice in the current tab. */ }
}

export function resetTutorialProgress(): boolean {
  encountered.clear();
  try {
    for (const name of Object.keys(localStorage)) {
      if (name === key || name.startsWith(key + ':') || name === 'atlas-workspace-tour-v1'
        || name === activationKey || name.startsWith(activationKey + ':')) localStorage.removeItem(name);
    }
    return true;
  } catch { return false; }
}
