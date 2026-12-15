import { AtlasArtwork } from '@/components/workspace/AtlasArtwork';
import { useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, ArrowUp, Compass, Lightbulb, Search, X, type LucideIcon } from 'lucide-react';
import { tourSteps } from './tourSteps';

type Step = { target: string; fallbackTarget?: string; title: string; text: string; icon: LucideIcon; example?: string };
type Props = { onExampleSearch?: (query: string) => void; steps?: readonly Step[]; sectionTitle?: string; index: number; move: (step: number) => void; skip: () => void; dismiss: () => void; finish: (action?: 'journey' | 'idea' | 'papers') => void };

const practiceQueries = [
  { query: 'students', reason: 'A broad search mixes many topics. Add the group and setting to narrow it.' },
  { query: 'commuter students campus study spaces', reason: 'This combines a group and setting. Scan results to see whether the terms match how researchers describe the topic.' },
] as const;

type PracticeQuery = (typeof practiceQueries)[number];

function SearchPractice({ selected, choose }: { selected?: PracticeQuery; choose: (query: PracticeQuery) => void }) {
  return <div className="tour-practice">
    <p>Which query would you try for a study of commuter students’ campus study spaces?</p>
    <div role="group" aria-label="Example search queries">
      {practiceQueries.map(row => <button type="button" key={row.query} className="button secondary"
        aria-pressed={selected === row} onClick={() => choose(row)}>{row.query}</button>)}
    </div>
    {selected && <p role="status">{selected.reason}</p>}
  </div>;
}

function subscribeFullscreen(change: () => void) {
  document.addEventListener('fullscreenchange', change);
  return () => document.removeEventListener('fullscreenchange', change);
}

function visibleBounds(target: HTMLElement, viewport: DOMRect) {
  const rect = target.getBoundingClientRect();
  let { left, top, right, bottom } = viewport;
  const topbar = target.closest('.journey-shell')?.querySelector('.journey-topbar');
  if (topbar && (!document.fullscreenElement || document.fullscreenElement.contains(topbar)) && !topbar.contains(target)) {
    const header = topbar.getBoundingClientRect();
    if (header.top <= top && header.bottom > top) top = Math.min(bottom, header.bottom);
  }
  for (let node = target.parentElement; node && node !== document.body; node = node.parentElement) {
    const style = getComputedStyle(node), bounds = node.getBoundingClientRect();
    if (style.overflowX !== 'visible') { left = Math.max(left, bounds.left); right = Math.min(right, bounds.right); }
    if (style.overflowY !== 'visible') { top = Math.max(top, bounds.top); bottom = Math.min(bottom, bounds.bottom); }
  }
  if (Math.min(rect.right, right) <= Math.max(rect.left, left) || Math.min(rect.bottom, bottom) <= Math.max(rect.top, top)) return;
  return { left: Math.max(left, rect.left - 3), right: Math.min(right, rect.right + 3),
    top: Math.max(top, rect.top - 3), bottom: Math.min(bottom, rect.bottom + 3) };
}

export function TourSpotlight({ steps = tourSteps, sectionTitle, index, move, skip, dismiss, finish, onExampleSearch }: Props) {
  const id = useId();
  const host = useSyncExternalStore(subscribeFullscreen, () => document.fullscreenElement ?? document.body);
  const shell = useRef<HTMLDivElement>(null);
  const arrow = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const fallback = useRef<HTMLParagraphElement>(null);
  const step: Step | undefined = steps[index];
  const [practiceQuery, setPracticeQuery] = useState<PracticeQuery>();
  const practiceStep = step?.target === 'discover-query' && onExampleSearch;
  useLayoutEffect(() => {
    const box = card.current!;
    const frame = ring.current!;
    const pointer = arrow.current!;
    const controller = new AbortController();
    const { signal } = controller;
    let request = 0;
    let observed: Element | undefined;
    const resize = new ResizeObserver(schedule);
    resize.observe(box);
    function position() {
      const pad = 10;
      const vv = window.visualViewport;
      const viewport = new DOMRect(vv?.offsetLeft ?? 0, vv?.offsetTop ?? 0,
        vv?.width ?? document.documentElement.clientWidth, vv?.height ?? innerHeight);
      const app = document.getElementById('root')?.querySelector<HTMLElement>('.journey-shell');
      if (shell.current) {
        const theme = app?.dataset.theme ?? 'system', motion = app?.dataset.motion ?? '';
        if (shell.current.dataset.theme !== theme) shell.current.dataset.theme = theme;
        if (shell.current.dataset.motion !== motion) shell.current.dataset.motion = motion;
      }
      function findTarget(name: string) {
        return Array.from(document.querySelectorAll<HTMLElement>('[data-tour="' + name + '"]')).find(el =>
          host.contains(el) && el.getClientRects().length > 0 && getComputedStyle(el).visibility === 'visible' && !el.closest('[inert]'));
      }
      const target = step && (findTarget(step.target) ?? (step.fallbackTarget ? findTarget(step.fallbackTarget) : undefined));
      if (target && observed !== target) {
        if (observed) resize.unobserve(observed);
        observed = target;
        resize.observe(target);
        target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
        const header = app?.querySelector('.journey-topbar');
        const sticky = header?.getBoundingClientRect();
        const rect = target.getBoundingClientRect();
        if (header && sticky && host.contains(header) && !header.contains(target) && sticky.top <= viewport.top && rect.top < sticky.bottom) {
          window.scrollBy({ top: rect.top - sticky.bottom - pad, behavior: 'instant' });
        }
      }
      if (!target && observed) { resize.unobserve(observed); observed = undefined; }
      const bounds = target && visibleBounds(target, viewport);
      if (fallback.current && fallback.current.hidden !== Boolean(bounds)) fallback.current.hidden = Boolean(bounds);
      const maxHeight = Math.max(1, viewport.height - 2 * pad);
      box.style.maxWidth = Math.max(1, viewport.width - 2 * pad) + 'px';
      box.style.maxHeight = maxHeight + 'px';
      let width = box.offsetWidth, height = box.offsetHeight;
      const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));
      let x = viewport.left + (viewport.width - width) / 2;
      let y = viewport.top + (viewport.height - height) / 2;
      let direction = '';
      if (bounds) {
        const { left, right, top, bottom } = bounds;
        const above = top - viewport.top - 2 * pad;
        const below = viewport.bottom - bottom - 2 * pad;
        if (viewport.right - right >= width + 2 * pad) { x = right + pad; y = top; direction = 'left'; }
        else if (left - viewport.left >= width + 2 * pad) { x = left - width - pad; y = top; direction = 'right'; }
        else if (Math.max(above, below) >= Math.min(height, 150)) {
          const useBelow = below >= height || below >= above;
          box.style.maxHeight = Math.min(maxHeight, useBelow ? below : above) + 'px';
          height = box.offsetHeight;
          width = box.offsetWidth;
          x = (left + right - width) / 2;
          y = useBelow ? bottom + pad : top - height - pad;
          direction = useBelow ? 'up' : 'down';
        } else {
          // For a tall, full-width target, keep a usable slice above the coach.
          box.style.maxHeight = Math.min(maxHeight, Math.max(150, viewport.height / 2)) + 'px';
          height = box.offsetHeight;
          y = viewport.bottom - height - pad;
          if (y - pad > top) { bounds.bottom = Math.min(bottom, y - pad); direction = 'up'; }
        }
      }
      const left = clamp(x, viewport.left + pad, viewport.right - width - pad);
      const top = clamp(y, viewport.top + pad, viewport.bottom - height - pad);
      box.style.left = left + 'px';
      box.style.top = top + 'px';
      const hidden = !bounds || !direction;
      if (frame.hidden !== hidden) frame.hidden = hidden;
      if (pointer.hidden !== hidden) pointer.hidden = hidden;
      if (bounds && direction) {
        frame.style.left = bounds.left + 'px';
        frame.style.top = bounds.top + 'px';
        frame.style.width = (bounds.right - bounds.left) + 'px';
        frame.style.height = (bounds.bottom - bounds.top) + 'px';
        const cx = (bounds.left + bounds.right) / 2, cy = (bounds.top + bounds.bottom) / 2;
        pointer.dataset.direction = direction;
        pointer.style.left = (direction === 'left' ? left : direction === 'right' ? left + width : clamp(cx, left + 14, left + width - 14)) + 'px';
        pointer.style.top = (direction === 'up' ? top : direction === 'down' ? top + height : clamp(cy, top + 14, top + height - 14)) + 'px';
      }
    }
    function schedule() { cancelAnimationFrame(request); request=requestAnimationFrame(position); }
    const mutations = new MutationObserver(schedule);
    mutations.observe(document.getElementById('root')!, { childList: true, subtree: true, attributes: true, attributeFilter: ['class','hidden','inert','data-theme','data-motion'] });
    window.addEventListener('resize',schedule,{signal});
    window.addEventListener('scroll',schedule,{signal,capture:true});
    window.visualViewport?.addEventListener('resize',schedule,{signal});
    window.visualViewport?.addEventListener('scroll',schedule,{signal});
    document.addEventListener('animationend',schedule,{signal});
    // Navigation can slide into view on a phone.
    document.addEventListener('transitionend',schedule,{signal});
    position(); heading.current?.focus({preventScroll:true});
    return () => { controller.abort(); mutations.disconnect(); resize.disconnect(); cancelAnimationFrame(request); };
  },[step, host]);
  return createPortal(<div ref={shell} className="atlas-tour journey-shell">
    <div aria-hidden="true" ref={ring} className="tour-target-ring" hidden/>
    <div aria-hidden="true" ref={arrow} className="tour-pointer" hidden><ArrowUp size={14}/></div>
    <section role="dialog" aria-modal="false" aria-labelledby={id + '-heading'} aria-describedby={id + '-copy'} className="tour-coach" data-practice={Boolean(practiceStep)} ref={card}>
      <header><span>{step ? (sectionTitle ?? 'Workspace tour')+' · '+(index+1)+' of '+steps.length : 'Workspace tour complete'}</span><button className="icon-button" aria-label="Close tour" onClick={dismiss}><X size={18}/></button></header>
      {sectionTitle && step && <progress className="tour-lesson-progress" aria-label="Tutorial steps" max={steps.length} value={index+1} />}
      {step && <step.icon className="coach-icon" size={22}/>}
      <h2 ref={heading} tabIndex={-1} id={id + '-heading'}>{step?.title ?? 'Ready to begin your research?'}</h2>
      <p id={id + '-copy'}>{step?.text ?? 'Choose a starting point for your next step.'}</p>
      {step?.example && <details key={step.target} className="tour-example">
        <summary>Worked example</summary><AtlasArtwork kind={step.target.startsWith('discover') ? 'search' : 'academy'} /><p>{step.example}</p>
      </details>}
      {practiceStep && <details className="tour-example">
        <summary>Try a search</summary><SearchPractice selected={practiceQuery} choose={setPracticeQuery} />
      </details>}
      {sectionTitle && step && <p ref={fallback} hidden className="muted">This control is out of view or unavailable. You can continue to the next step.</p>}
      {step ? <div key="step-actions" className="button-row">
        {practiceStep && practiceQuery && <button type="button" className="button secondary tour-run-example" onClick={() => practiceStep(practiceQuery.query)}>Run example in Discover</button>}
        <button className="button secondary" disabled={!index} onClick={()=>move(index-1)}><ArrowLeft size={15}/>Back</button><button className="button" onClick={()=>sectionTitle && index === steps.length - 1 ? finish() : move(index+1)}>{sectionTitle && index === steps.length - 1 ? 'Finish tour' : 'Next'}<ArrowRight size={15}/></button><button className="text-button" onClick={skip}>Skip tour</button></div>
      : sectionTitle ? <button className="button" onClick={()=>finish()}>Finish tour</button> : <div key="completion-actions" className="tour-start-actions">
        <button type="button" className="button tour-start-primary" onClick={()=>finish('journey')}>
          <Compass size={18} aria-hidden="true" />
          <span>Start guided research<small>Recommended for beginners</small></span>
        </button>
        <button type="button" className="button secondary" onClick={()=>finish('idea')}><Lightbulb size={17} aria-hidden="true" />Shape my idea</button>
        <button type="button" className="button secondary" onClick={()=>finish('papers')}><Search size={17} aria-hidden="true" />Find papers</button>
        <button type="button" className="text-button" onClick={()=>finish()}>Finish tour</button>
      </div>}
    </section>
  </div>, host);
}
