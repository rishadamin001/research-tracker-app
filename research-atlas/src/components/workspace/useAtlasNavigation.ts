import type { LibraryCategory } from '@/lib/scholar-bookmarks';
import { useEffect, useRef, useState } from 'react';
import { useMobileViewport } from './mobileViewport';
import { FilePenLine, Quote, Wrench } from 'lucide-react';

import { BookOpen, CalendarDays, Compass, LibraryBig, Map as MapIcon, Search } from 'lucide-react';
import { type Project, type Stage } from '@/lib/model';
import { roadmap } from '@/lib/workflow';

import { publishToolFromHash, type PublishTool } from '@/components/publishing/publish-tools';

export type View = 'toolbar' | 'budget' | 'references' | 'overview' | 'primer' | 'explore' | 'guide' | 'conferences' | 'paper-search' | 'roadmap' | 'projects' | 'preferences' | 'privacy' | 'terms' | 'support' | 'library' | 'publish-hub' | 'history' | 'notebook' | 'account-profile' | Stage;
export type ScholarRoute = { institution?: string; author?: string; task?: 'publications' | 'topic' };

function libraryCategoryFromHash(): LibraryCategory {
  const category = new URLSearchParams(window.location.hash.split('?')[1]).get('category');
  return category === 'researchers' || category === 'institutions' ? category : 'papers';
}

function currentScholarRoute(): ScholarRoute | undefined {
  const [page, search] = window.location.hash.slice(1).split('?');
  const params = new URLSearchParams(search);
  if (page !== 'paper-search' || params.get('section') !== 'scholars') return undefined;
  const institution = params.get('institution'), author = params.get('author'), task = params.get('task');
  return { task: task === 'publications' || task === 'topic' ? task : undefined,
    institution: institution && /^(I[1-9]\d{0,14}|https:\/\/ror\.org\/0[0-9a-hj-km-np-tv-z]{6}\d{2})$/.test(institution) ? institution : undefined,
    author: author && /^A[1-9]\d{0,14}$/.test(author) ? author : undefined };
}

export const mainNav = [
  { id: 'overview', title: 'Home', icon: Compass },
  { id: 'primer', title: 'Atlas Journey', icon: BookOpen },
  { id: 'roadmap', title: 'My Research', icon: MapIcon },
  { id: 'paper-search', title: 'Discover', icon: Search },
  { id: 'library', title: 'Library', icon: LibraryBig },
  { id: 'guide', title: 'Learn', icon: BookOpen },
  { id: 'publish-hub', title: 'Publish', icon: CalendarDays },
] as const;

export const professionalNav = [
  mainNav[0], mainNav[2], mainNav[3], mainNav[4],
  { id: 'writing', title: 'Manuscript Studio', icon: FilePenLine },
  { id: 'extract', title: 'Evidence', icon: Quote },
  mainNav[6],
  { id:'toolbar', title:'Toolbar', icon:Wrench },
] as const;

function currentView(): View {
  const page = window.location.hash.slice(1).split('?')[0];
  if (roadmap.some(task => task.id === page) || mainNav.some(tab => tab.id === page) || ['toolbar', 'budget', 'references', 'primer', 'terms', 'support', 'projects', 'preferences', 'privacy', 'explore', 'conferences', 'history', 'notebook', 'account-profile'].includes(page)) return page as View;
  return 'overview';
}

function currentTopic() {
  const [view, parameters] = window.location.hash.slice(1).split('?');
  if (!['discover', 'paper-search', 'guide', 'conferences'].includes(view) || !parameters) return undefined;
  const topic = new URLSearchParams(parameters).get('topic');
  if (topic && topic.trim().length >= 3 && topic.length <= 300) return topic;
  return undefined;
}

function currentSourceSelection() {
  const [view, parameters] = window.location.hash.slice(1).split('?');
  if (!['writing', 'screen', 'extract', 'notebook'].includes(view) || !parameters) return undefined;
  const params = new URLSearchParams(parameters), paperId = params.get('paper'), claimId = params.get('claim');
  return paperId && paperId.length <= 500 ? { paperId, ...(claimId && claimId.length <= 500 ? { claimId } : {}) } : undefined;
}

export function useAtlasNavigation() {
  const [view, setView] = useState<View>(currentView);
  const [searchTopic, setSearchTopic] = useState(currentTopic);
  // An unsubmitted suggestion is neither a URL parameter nor a search history entry.
  const [missionPhrase, setMissionPhrase] = useState<string>();
  const [libraryCategory, setLibraryCategory] = useState(libraryCategoryFromHash);
  const [scholarRoute, setScholarRoute] = useState(currentScholarRoute);
  const [reusedSearch, setReusedSearch] = useState<Project['searches'][number]['run']>();
  const [sourceSelection, setSourceSelection] = useState(currentSourceSelection);
  const [literatureLayout, setLiteratureLayout] = useState<'desk' | 'cards'>('desk');
  const [evidenceEditing, setEvidenceEditing] = useState(false);
  const evidenceEditingRef = useRef(false);
  const [zenWriting, setZenWriting] = useState(false);
  const currentRoute = useRef(window.location.hash);
  const routePosition = useRef<number>(window.history.state?.atlasPosition ?? 0);
  const journeyDeparture = useRef<(() => boolean) | null>(null);
  // A manual choice belongs to its history entry. An unset choice follows Guided preferences.
  const [immersiveJourney, setImmersiveJourney] = useState<boolean | undefined>(() => window.history.state?.atlasImmersive);
  const [pendingJourneyExit, setPendingJourneyExit] = useState<{ proceed: () => void }>();
  const [notice, setNotice] = useState('');
  const [publishTool, setPublishTool] = useState(() => publishToolFromHash(window.location.hash));
  const [mobile, setMobile] = useState(false);
  const isPhone = useMobileViewport();
  const [mobileSheet, setMobileSheet] = useState<'new' | 'more'>();
  const [projectAction, setProjectAction] = useState<{ kind: 'remove' | 'menu' | 'export'; project: Project }>();
  const main = useRef<HTMLElement>(null);
  const routeScroll = useRef(new Map<number, number>());
  useEffect(() => {
    window.history.replaceState({ ...window.history.state, atlasPosition: routePosition.current }, '');
    const oldScrollRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    const recordScroll = () => { routeScroll.current.set(routePosition.current, window.scrollY); };
    let restoring: { position: number; proceed: () => void } | undefined;
    let approvedHash: string | undefined;
    const onHash = () => {
      if (evidenceEditingRef.current) { window.history.replaceState(window.history.state, '', currentRoute.current || '#overview'); setNotice('Save or cancel your open edits before leaving this view.'); return; }
      const hash = window.location.hash;
      const position: unknown = window.history.state?.atlasPosition;
      if (restoring && position === restoring.position && hash === currentRoute.current) {
        setPendingJourneyExit({ proceed: restoring.proceed });
        restoring = undefined;
        return;
      }
      const approved = approvedHash !== undefined && approvedHash === hash;
      approvedHash = undefined;
      if (!approved && currentView() !== 'primer' && journeyDeparture.current && !journeyDeparture.current()) {
        const delta = typeof position === 'number' ? position - routePosition.current : 0;
        if (delta) {
          restoring = { position: routePosition.current, proceed: () => { approvedHash = hash; window.history.go(delta); } };
          window.history.go(-delta);
        } else {
          window.history.pushState({ atlasPosition: ++routePosition.current }, '', currentRoute.current || '#primer');
          setPendingJourneyExit({ proceed: () => {
            window.history.replaceState(window.history.state, '', hash || window.location.pathname + window.location.search);
            approvedHash = hash;
            onHash();
          } });
        }
        return;
      }
      const scrollTop = typeof position === 'number' ? routeScroll.current.get(position) ?? 0 : 0;
      if (typeof position === 'number') routePosition.current = position;
      else window.history.replaceState({ ...window.history.state, atlasPosition: ++routePosition.current }, '');
      const destination = currentView();
      currentRoute.current = hash;
      setImmersiveJourney(destination === 'primer' ? window.history.state?.atlasImmersive : undefined);
      if (destination !== 'writing') setZenWriting(false);
      if (destination === 'publish-hub') setPublishTool(publishToolFromHash(hash));
      setView(destination); setMissionPhrase(undefined); setSearchTopic(currentTopic()); setReusedSearch(undefined); setSourceSelection(currentSourceSelection()); setMobile(false); setMobileSheet(undefined);
      setScholarRoute(currentScholarRoute());
      setLibraryCategory(libraryCategoryFromHash());
      setProjectAction(undefined);
      requestAnimationFrame(() => window.scrollTo({ top: scrollTop, behavior: 'instant' }));
      main.current?.focus({ preventScroll: true });
    };
    window.addEventListener('hashchange', onHash);
    window.addEventListener('scroll', recordScroll, { passive: true });
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('scroll', recordScroll);
      window.history.scrollRestoration = oldScrollRestoration;
    };
  }, []);

  function go(destination: View, topic?: string, reuse?: Project['searches'][number]['run'], tool?: PublishTool, scholars?: ScholarRoute, journey = false, category: LibraryCategory = 'papers') {
    if (evidenceEditingRef.current) { setMobileSheet(undefined); setNotice('Save or cancel your open edits before leaving this view.'); return; }
    const carriedSource = ['screen', 'extract'].includes(destination) && ['screen', 'extract'].includes(view) ? sourceSelection : undefined;
    const scholarParams = destination === 'paper-search' && scholars ? new URLSearchParams({
      section: 'scholars', ...(scholars.institution ? { institution: scholars.institution } : {}), ...(scholars.author ? { author: scholars.author } : {}),
      ...(scholars.task ? { task: scholars.task } : {}),
    }) : undefined;
    const hash = destination === 'library' && category !== 'papers' ? '#library?category=' + category : journey && destination==='paper-search' ? '#paper-search?'+new URLSearchParams({plan:'1',topic:topic??''}) : scholarParams ? `#paper-search?${scholarParams}` : destination === 'publish-hub' && tool && tool !== 'guide' ? '#publish-hub?tool=' + tool : topic ? `#${destination}?${new URLSearchParams({ topic })}` : carriedSource ? `#${destination}?${new URLSearchParams({ paper: carriedSource.paperId })}` : `#${destination}`;
    function navigate() {
      routeScroll.current.set(routePosition.current, window.scrollY);
      const immersive = destination === 'primer' ? (view === 'primer' ? immersiveJourney : isPhone || undefined) : undefined;
      if (window.location.hash !== hash) window.history.pushState({ atlasPosition: ++routePosition.current, atlasImmersive: immersive }, '', hash);
      setImmersiveJourney(immersive);
      if (destination !== 'writing') setZenWriting(false);
      if (destination === 'publish-hub') setPublishTool(tool ?? 'guide');
      setView(destination);
      setMissionPhrase(undefined);
      setSearchTopic(topic);
      setLibraryCategory(category);
      setScholarRoute(scholarParams ? scholars : undefined);
      setReusedSearch(reuse);
      setSourceSelection(carriedSource);
      currentRoute.current = hash;
      setMobile(false);
      setMobileSheet(undefined);
      setProjectAction(undefined);
      window.scrollTo({ top: 0 });
      main.current?.focus({ preventScroll: true });
    }
    if (destination !== 'primer' && journeyDeparture.current && !journeyDeparture.current()) {
      setPendingJourneyExit({ proceed: navigate });
      return;
    }
    navigate();
  }
  function openSource(destination: 'screen' | 'extract' | 'writing' | 'notebook', paperId: string, claimId?: string) {
    if (evidenceEditingRef.current) { setNotice('Save or cancel your open edits before leaving this view.'); return; }
    go(destination);
    const selection = { paperId, ...(claimId ? { claimId } : {}) };
    window.history.replaceState(window.history.state, '', `#${destination}?${new URLSearchParams({ paper: paperId, ...(claimId ? { claim: claimId } : {}) })}`);
    currentRoute.current = window.location.hash;
    setSourceSelection(selection);
    setLiteratureLayout('desk');
  }

  function setOpenEdits(editing: boolean) {
    evidenceEditingRef.current = editing;
    setEvidenceEditing(editing);
  }

  function openNote(paperId?: string) {
    if (paperId) openSource('notebook', paperId);
    else go('notebook');
  }

  return {
    view, searchTopic, missionPhrase, setMissionPhrase, scholarRoute, libraryCategory, reusedSearch, sourceSelection, setSourceSelection, currentRoute, literatureLayout,
    setLiteratureLayout, evidenceEditing, evidenceEditingRef, zenWriting, setZenWriting,
    journeyDeparture, immersiveJourney, setImmersiveJourney, pendingJourneyExit, setPendingJourneyExit,
    notice, setNotice, publishTool, mobile, setMobile, isPhone, mobileSheet, setMobileSheet,
    projectAction, setProjectAction, main, go, openSource, setOpenEdits, openNote
  };
}
