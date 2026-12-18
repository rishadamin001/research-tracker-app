import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { Activity, ArrowLeft, ArrowRight, BookOpen, BriefcaseBusiness, Check, CircleHelp, Compass, Cpu, GitCompareArrows, Hammer, Leaf, Maximize2, Minimize2, Network, RotateCcw, Scale, Search, Sparkles, Users } from 'lucide-react';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { useMobileViewport } from '@/components/workspace/mobileViewport';
import { Ellipsis, X } from 'lucide-react';
import { answer, freshJourney, interest, journeyKey, journeyPaperKey, journeyQuestions, journeySeed, questionDirections, readJourney, reviseJourney, stages, type JourneyDraft } from '@/lib/atlas-journey';
import type { Paper } from '@/lib/model';
import { JourneyLiterature } from './JourneyLiterature';

const choiceIcons = { business: BriefcaseBusiness, compute: Cpu, leaf: Leaf, people: Users, law: Scale, health: Activity,
  network: Network, compare: GitCompareArrows, build: Hammer, check: Check, book: BookOpen, search: Search, spark: Sparkles, compass: Compass };
const stageIcons = [Compass, Sparkles, BookOpen, GitCompareArrows, Check];
const tones = ['violet', 'blue', 'green', 'rose', 'amber'] as const;

export function AtlasJourney({ ready, projects, library, onTransfer, onOpenSearch, onExit, onReturnToProject, immersive, onToggleImmersive, departureCheck }: {
  ready: boolean; library:Paper[]; projects: { id: string; title: string }[];
  onTransfer: (draft: JourneyDraft, destination: string) => string | undefined;
  onOpenSearch: (query: string) => void; onExit: () => void; onReturnToProject?: () => void; immersive: boolean; onToggleImmersive: () => void;
  departureCheck: RefObject<(() => boolean) | null>;
}) {
  const [draft, setDraft] = useState(readJourney);
  const [custom, setCustom] = useState('');
  const [showCanvas, setShowCanvas] = useState(() => window.matchMedia('(min-width: 761px)').matches);
  const [showHelp, setShowHelp] = useState(false);
  const mobile = useMobileViewport();
  const [journeyMenu, setJourneyMenu] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [destination, setDestination] = useState('');
  const [transferError, setTransferError] = useState('');
  const [storageError, setStorageError] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const questions = journeyQuestions(draft.answers);
  const index = Math.max(0, questions.findIndex(question => question.id === draft.step));
  const current = questions[index];
  const picked = draft.answers[current.id] ?? [];
  const seed = journeySeed(draft);
  const Icon = stageIcons[current.stage];
  const transferred = projects.some(project => project.id === draft.transferId);
  const answered = questions.filter(question => question.choices && draft.answers[question.id]?.length).length;
  const pending = questions.filter(question => question.stage === 3 && !draft.answers[question.id]?.length);
  const planRows = [
    ['Discipline', seed.discipline, 'interest'],
    ['Topic', seed.topic, 'topic'],
    ['Purpose', seed.goal, 'goal'],
    ['Literature', seed.papers.length ? String(seed.papers.length) + ' saved' : '', 'papers'],
    ...questions.filter(question => question.stage === 3).map(question =>
      [question.id === 'context' ? 'Setting' : question.id === 'resources' ? 'Resources' : question.title, answer(draft.answers, question.id), question.id]),
  ];
  function withCustom(previous: JourneyDraft) {
    const value = custom.trim();
    if (!current.custom || !value) return previous;
    const values = previous.answers[current.id] ?? [];
    return reviseJourney(previous, current.id, current.multiple
      ? [...new Set([...values.filter(item => item !== 'I’m not sure yet'), value])].slice(-12) : [value]);
  }

  useLayoutEffect(() => {
    try { localStorage.setItem(journeyKey, JSON.stringify(draft)); setStorageError(false); }
    catch { setStorageError(true); }
  }, [draft]);

  useLayoutEffect(() => {
    function saveBeforeDeparture() {
      try {
        localStorage.setItem(journeyKey, JSON.stringify(withCustom(draft)));
        return true;
      } catch {
        setStorageError(true);
        return false;
      }
    }
    function beforeUnload(event: BeforeUnloadEvent) {
      if (saveBeforeDeparture()) return;
      event.preventDefault();
      event.returnValue = true;
    }
    departureCheck.current = saveBeforeDeparture;
    window.addEventListener('beforeunload', beforeUnload);
    return () => {
      departureCheck.current = null;
      window.removeEventListener('beforeunload', beforeUnload);
    };
  });

  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [draft.step, draft.transferId]);

  function go(id: string) {
    setCustom(''); setShowHelp(false);
    setDraft(previous => ({ ...previous, step: id }));
  }

  function toggle(value: string) {
    const multiple = current.multiple && current.id === 'interest' && value === 'I’m not sure yet' ? false : current.multiple;
    setDraft(previous => reviseJourney(previous, current.id, picked.includes(value) ? picked.filter(item => item !== value)
      : multiple ? [...picked.filter(item => item !== 'I’m not sure yet'), value].slice(0, 12) : [value]));
  }
  function addCustom() {
    if (!custom.trim()) return;
    setDraft(withCustom);
    setCustom('');
  }

  function togglePaper(paper: Paper) {
    setDraft(previous => {
      const key = journeyPaperKey(paper);
      return { ...previous, papers: previous.papers.some(item => journeyPaperKey(item) === key)
        ? previous.papers.filter(item => journeyPaperKey(item) !== key) : [...previous.papers, paper].slice(0, 30) };
    });
  }
  function edit(field: string, value: string) {
    setDraft(previous => ({ ...previous, answers: { ...previous.answers, [field]: [value] } }));
  }

  const canReset = answered > 0 || index > 0 || draft.papers.length > 0 || Boolean(custom.trim());
  const canvas = <>
    <p className="muted">{answered} {answered === 1 ? 'decision' : 'decisions'} recorded</p>
    <dl>{planRows.filter(([, value, step]) => value || questions.findIndex(question => question.id === step) <= index).map(([label, value, step]) => <div key={step}><dt>{label}</dt><dd>{value || 'Open decision'} <button type="button" className="text-button" aria-label={'Edit ' + label} onClick={() => { if (mobile) setShowCanvas(false); go(step); }}>Edit</button></dd></div>)}</dl>
    {seed.questionDraft && <p><strong>Draft question</strong><br />{seed.questionDraft}</p>}
  </>;

  return <div className="atlas-journey" data-tone={tones[current.stage]} data-decision-help={showHelp}>
    <header className="mobile-journey-header">
      <button className="icon-button" aria-label="Previous decision" disabled={!index} onClick={() => go(questions[index - 1].id)}><ArrowLeft size={21}/></button>
      <strong>Atlas Journey</strong>
      <button className="icon-button" aria-label="Decision help" aria-expanded={showHelp} onClick={() => setShowHelp(value => !value)}><CircleHelp size={21}/></button>
      <button className="icon-button" aria-label="Research canvas" aria-haspopup="dialog" data-tour="journey-canvas" onClick={() => setShowCanvas(true)}><Network size={21}/></button>
      <button className="icon-button" aria-label="Journey options" aria-haspopup="dialog" onClick={() => setJourneyMenu(true)}><Ellipsis size={22}/></button>
      <button className="icon-button" aria-label={storageError ? 'Exit journey' : 'Save and exit'} onClick={onExit}><X size={21}/></button>
    </header>
    <header className="atlas-journey-header">
      <span><Compass size={21} aria-hidden="true" /><strong>Atlas Journey</strong></span>
      <div className="button-row">
        <button type="button" className="button secondary small" aria-pressed={immersive} onClick={onToggleImmersive}>
          {immersive ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}
          {immersive ? 'Exit immersive mode' : 'Immersive mode'}
        </button>
        {canReset && <button type="button" className="button secondary small" aria-haspopup="dialog" onClick={() => setConfirmReset(true)}><RotateCcw size={16} aria-hidden="true" />Start a fresh draft</button>}
        {onReturnToProject && <button type="button" className="text-button" onClick={onReturnToProject}>Return to My Research</button>}
        <button type="button" className="button small" onClick={onExit}>{storageError ? 'Exit journey' : 'Save and exit'}</button>
      </div>
    </header>
    <nav aria-label="Journey stages"><ol className="atlas-journey-progress">
      {stages.map((stage, position) => {
        const first = questions.find(question => question.stage === position)!;
        const completed = position < current.stage && (position === 2 ? draft.papers.length > 0 : questions.some(question => question.stage === position && draft.answers[question.id]?.length));
        const Symbol = stageIcons[position];
        return <li key={stage} data-complete={completed}><button aria-current={position === current.stage ? 'step' : undefined} onClick={() => go(first.id)} disabled={position > current.stage}>
          {completed ? <Check size={16} aria-hidden="true" /> : <Symbol size={16} aria-hidden="true" />}<span>{stage}</span>
        </button></li>;
      })}
    </ol></nav>
    <div className="atlas-journey-layout">
      <section className="atlas-journey-card" aria-labelledby="journey-question">
        <div className="atlas-journey-step" key={current.id}>
          <div className="atlas-journey-symbol"><Icon size={24} aria-hidden="true" /></div>
          <h1 id="journey-question" data-tour="journey-decisions" tabIndex={-1} ref={heading}>{current.title}</h1>
          {(!mobile || showHelp || current.id==='papers') && <p className="journey-intro">{current.detail}</p>}
          {current.choices && <fieldset className="atlas-journey-choices">
            <legend className="visually-hidden">{current.multiple ? 'Choose any that fit' : 'Choose one'}</legend>
            {current.choices.map(({ value, detail, icon }, position) => {
              const Symbol = choiceIcons[icon as keyof typeof choiceIcons] ?? Icon;
              return <button type="button" className="atlas-choice" data-tone={tones[position % tones.length]} key={value} aria-pressed={picked.includes(value)} onClick={() => toggle(value)}>
                <span className="atlas-choice-icon"><Symbol size={19} aria-hidden="true" /></span><span><strong>{value}</strong>{detail && <small>{detail}</small>}</span><Check className="atlas-choice-check" size={16} aria-hidden="true" />
              </button>;
            })}
          </fieldset>}
          {current.custom && <form className="atlas-custom-choice" onSubmit={event => { event.preventDefault(); addCustom(); }}>
            <label className="field"><span>Your own answer</span><input maxLength={200} value={custom} onChange={event => setCustom(event.target.value)} /></label>
            <button type="submit" className="button secondary" disabled={!custom.trim()}>Use answer</button>
          </form>}
          {picked.filter(value => !current.choices?.some(choice => choice.value === value)).map(value => <button className="atlas-custom-tag" type="button" aria-label={'Remove custom answer ' + value} key={value} onClick={() => toggle(value)}>{value} <span aria-hidden="true">×</span></button>)}
          {(current.help || current.example) && <>
            {!mobile && <button className="text-button" aria-expanded={showHelp} onClick={() => setShowHelp(!showHelp)}><CircleHelp size={16} aria-hidden="true" />{showHelp ? 'Hide example' : 'See an example'}</button>}
            {showHelp && <p className="journey-example">{current.example || current.help}</p>}
          </>}
          {current.id === 'papers' && <JourneyLiterature initialQuery={draft.paperQuery ?? interest(draft.answers) ?? ''} topic={interest(draft.answers) || ''} goal={answer(draft.answers,'goal')} library={library}
            remember={paperQuery=>setDraft(previous=>({...previous,paperQuery}))} saved={draft.papers} togglePaper={togglePaper}
            record={item => setDraft(previous => ({ ...previous, searches: [...previous.searches.filter(search => search.run?.id !== item.run?.id), item].slice(-20) }))}
            openSearch={onOpenSearch} />}
          {current.id === 'plan' && <div className="atlas-journey-plan">
            <label className="field"><span>Working title</span><input maxLength={200} value={draft.answers.title ? answer(draft.answers, 'title') : seed.title} onChange={event => edit('title', event.target.value)} /></label>
            <label className="field"><span>Draft research question</span><textarea rows={3} maxLength={2000} value={draft.answers.question?.length ? answer(draft.answers, 'question') : answer(draft.answers, 'suggestion')} onChange={event => edit('question', event.target.value)} /></label>
            <div className="journey-suggestions"><h2>Question directions</h2>
              {questionDirections(draft.answers).map(question => <button type="button" className="atlas-choice" key={question} onClick={() => setDraft(previous => ({ ...previous, answers: { ...previous.answers, question: [], suggestion: [question] } }))}><Sparkles size={18} aria-hidden="true" /><span>{question}</span><ArrowRight size={15} aria-hidden="true" /></button>)}
              <p className="muted">Treat these as starting points. Check the literature and feasibility before settling on a question or method.</p>
            </div>
            <ol className="atlas-plan-roadmap" aria-label="Suggested project roadmap">
              <li><BookOpen size={18} aria-hidden="true" /><span><strong>Read the evidence</strong>{seed.papers.length ? 'Review saved papers and compare what they studied.' : 'Search for a few relevant studies and record your terms.'}</span><button className="text-button" onClick={() => go('papers')}>Explore papers</button></li>
              <li><Compass size={18} aria-hidden="true" /><span><strong>Check feasibility</strong>{seed.approach}</span><button className="text-button" onClick={() => go(pending[0]?.id ?? 'resources')}>{pending.length ? 'Review open decisions' : 'Review resources'}</button></li>
              <li><GitCompareArrows size={18} aria-hidden="true" /><span><strong>Document your approach</strong>Check permissions, available data and practical constraints. Revise the draft as you learn.</span></li>
            </ol>
            {seed.papers.length > 0 && <details><summary>Saved literature ({seed.papers.length})</summary><ul>{seed.papers.map(paper => <li key={journeyPaperKey(paper)}>{paper.title}</li>)}</ul></details>}
          </div>}
        </div>
        <footer className="atlas-journey-actions">
          {index > 0 && <button className="button secondary" onClick={() => go(questions[index - 1].id)}><ArrowLeft size={16} aria-hidden="true" />Back</button>}
          {current.id === 'plan' ? <>
            <button className="button" aria-haspopup="dialog" disabled={!ready} onClick={() => { setTransferError(''); setDestination(transferred ? draft.transferId : ''); setConfirm(true); }}>Review project transfer <ArrowRight size={17} aria-hidden="true" /></button>
          </> : current.id==='papers' ? <>
            <small>{seed.papers.length ? seed.papers.length+' added to your plan' : 'You can find papers later. This task stays unfinished.'}</small>
            <button className="button" onClick={()=>go(questions[index+1].id)}>{seed.papers.length ? 'Continue to research direction' : 'Continue for now'} <ArrowRight size={16}/></button>
          </> : <>
            <button className="text-button" onClick={() => go(questions[index + 1].id)}>Skip for now</button>
            <button className="button" disabled={!picked.length && !custom.trim()} onClick={() => { if (custom.trim()) addCustom(); go(questions[index + 1].id); }}>Continue <ArrowRight size={17} aria-hidden="true" /></button>
          </>}
        </footer>
      </section>
      {!mobile && <aside className="atlas-journey-canvas"><div className="atlas-canvas-content" data-tour="journey-canvas">{canvas}</div></aside>}
    </div>
    {mobile && showCanvas && <AtlasDialog title="Research canvas" sheet onClose={() => setShowCanvas(false)}><div className="atlas-canvas-content">{canvas}</div></AtlasDialog>}
    {mobile && journeyMenu && <AtlasDialog title="Journey options" sheet onClose={() => setJourneyMenu(false)}>
      <div className="mobile-sheet-actions">
        <button className="button secondary" aria-pressed={immersive} onClick={() => { setJourneyMenu(false); onToggleImmersive(); }}>{immersive ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}{immersive ? 'Exit immersive mode' : 'Immersive mode'}</button>
        {canReset && <button className="button secondary" aria-haspopup="dialog" onClick={() => { setJourneyMenu(false); setConfirmReset(true); }}><RotateCcw size={16} aria-hidden="true" />Start a fresh draft</button>}
        {onReturnToProject && <button className="button secondary" onClick={() => { setJourneyMenu(false); onReturnToProject(); }}>Return to My Research</button>}
      </div>
    </AtlasDialog>}
    {storageError && <p role="alert" className="notice">This browser could not save the draft. Keep this page open or transfer it to a project before leaving.</p>}
    {confirm && <AtlasDialog title="Transfer your research plan" onClose={() => setConfirm(false)} description="Choose a destination for your draft and saved references. Existing research fields and records keep their current values.">
      <label className="field"><span>Destination</span><select data-initial-focus value={destination} onChange={event => setDestination(event.target.value)}>
        {!transferred && <option value="">Create a new project</option>}
        {projects.map(project => <option key={project.id} value={project.id}>{project.title}</option>)}
      </select></label>
      <div className="button-row"><button className="button secondary" onClick={() => setConfirm(false)}>Keep editing</button><button className="button" onClick={() => { const error = onTransfer(draft, destination); if (error) setTransferError(error); else setConfirm(false); }}>{destination ? 'Add to selected project' : 'Create project'}</button></div>
      {transferError && <p className="notice" role="alert">{transferError}</p>}
    </AtlasDialog>}
    {confirmReset && <AtlasDialog title="Start a fresh draft?" onClose={() => setConfirmReset(false)} description="This clears the current journey draft. Projects you already created stay in your workspace.">
      <div className="button-row"><button data-initial-focus className="button secondary" onClick={() => setConfirmReset(false)}>Keep this draft</button><button className="button danger" onClick={() => {
        setDraft(freshJourney()); setCustom(''); setConfirmReset(false);
      }}>Start fresh</button></div>
    </AtlasDialog>}
  </div>;
}
