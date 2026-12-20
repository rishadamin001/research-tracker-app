import { useGuided } from '@/components/guided/context';
import { journeyCopy, journeyLabel, questionExamples, studySuggestion } from '@/components/guided/JourneyCopy';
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
  const { active, bn, help, prefs, languageControl } = useGuided();
  const { t, label: localize, num } = journeyCopy(bn);
  const [draft, setDraft] = useState(readJourney);
  const [custom, setCustom] = useState('');
  const [showCanvas, setShowCanvas] = useState(false);
  const focused = immersive && active && prefs.experience!=='research';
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
  const suggestion = current.id === 'interest' ? studySuggestion(prefs.area)
    : current.id === 'topic' && prefs.department && prefs.department.length <= 150 ? prefs.department : undefined;
  const suggested = suggestion
    ? [current.choices?.find(c=>c.value===suggestion) ?? {value:suggestion,icon:'spark',detail:''},
        ...(current.choices ?? []).filter(c=>c.value!==suggestion)] : current.choices;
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
  function planValue(step: string, value: string) {
    if (!value) return t('Open decision');
    if (!bn) return value;
    if (step === 'papers') return `${num(seed.papers.length)}টি রাখা হয়েছে`;
    // Localize choices in the canvas only. Free text and the research record stay verbatim.
    const source = step === 'topic' && !draft.answers.topic?.length ? 'interest' : step;
    const choices = questions.find(question => question.id === source)?.choices;
    const selected = draft.answers[source];
    if (!choices || !selected) return value;
    const names = selected.join(', ') === value ? selected : selected.filter(item => item === value);
    if (!names.length) return value;
    return names.map(item => choices.some(choice => choice.value === item) ? localize(item) : item).join(', ');
  }
  const choicesLabel = bn?'আমার পছন্দগুলো দেখুন':'View my choices';
  const stageList = (
    <nav aria-label={t('Journey stages')}><ol className="atlas-journey-progress">
      {stages.map((stage, position) => {
        const first = questions.find(question => question.stage === position)!;
        const completed = position < current.stage && (position === 2 ? draft.papers.length > 0 : questions.some(question => question.stage === position && draft.answers[question.id]?.length));
        const Symbol = stageIcons[position];
        return <li key={stage} data-complete={completed}><button aria-current={position === current.stage ? 'step' : undefined} onClick={() => { setShowCanvas(false); go(first.id); }} disabled={position > current.stage}>
          {completed ? <Check size={16} aria-hidden="true" /> : <Symbol size={16} aria-hidden="true" />}<span>{t(stage)}</span>
        </button></li>;
      })}
    </ol></nav>
  );
  const canvas = <>
    <p className="muted">{bn ? `আপনার ${num(answered)}টি সিদ্ধান্ত রাখা হয়েছে` : `${answered} ${answered===1?'decision':'decisions'} recorded`}</p>
    <dl>{planRows.filter(([, value, step]) => value || questions.findIndex(question => question.id === step) <= index).map(([label, value, step]) => <div key={step}><dt>{localize(label)}</dt><dd>{planValue(step,value)} <button type="button" className="text-button" aria-label={bn ? `${localize(label)} বদলান` : 'Edit ' + label} onClick={() => { setShowCanvas(false); go(step); }}>{t('Edit')}</button></dd></div>)}</dl>
    {seed.questionDraft && <p><strong>{t('Draft question')}</strong><br />{seed.questionDraft}</p>}
  </>;

  return <div className="atlas-journey" data-focused={focused} data-tone={tones[current.stage]} data-decision-help={showHelp}>
    <header className="mobile-journey-header">
      <button className="icon-button" aria-label={t('Previous decision')} disabled={!index} onClick={() => go(questions[index - 1].id)}><ArrowLeft size={21}/></button>
      <strong>{t('Atlas Journey')}</strong>
      <button className="icon-button" aria-label={t('Decision help')} aria-expanded={showHelp} onClick={() => setShowHelp(value => !value)}><CircleHelp size={21}/></button>
      {!focused && <button className="icon-button" aria-label={t('Research canvas')} aria-haspopup="dialog" data-tour="journey-canvas" onClick={() => setShowCanvas(true)}><Network size={21}/></button>}
      <button className="icon-button" aria-label={t('Journey options')} aria-haspopup="dialog" onClick={() => setJourneyMenu(true)}><Ellipsis size={22}/></button>
      <button className="icon-button" aria-label={storageError ? t('Exit journey') : t('Save and exit')} onClick={onExit}><X size={21}/></button>
    </header>
    <header className="atlas-journey-header">
      <span><Compass size={21} aria-hidden="true" /><strong>{t('Atlas Journey')}</strong></span>
      <div className="button-row">
        {immersive && !mobile && languageControl}
        {focused && (canReset || onReturnToProject) && <button className="icon-button" type="button" aria-label={t('Journey options')} aria-haspopup="dialog" onClick={()=>setJourneyMenu(true)}><Ellipsis size={22}/></button>}
        <button type="button" className="button secondary small" aria-pressed={immersive} onClick={onToggleImmersive}>
          {immersive ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}
          {immersive ? t('Exit immersive mode') : t('Immersive mode')}
        </button>
        {!focused && canReset && <button type="button" className="button secondary small" aria-haspopup="dialog" onClick={() => setConfirmReset(true)}><RotateCcw size={16} aria-hidden="true" />{t('Start a fresh draft')}</button>}
        {!focused && onReturnToProject && <button type="button" className="text-button" onClick={onReturnToProject}>{t('Return to My Research')}</button>}
        <button type="button" className="button small" onClick={onExit}>{storageError ? t('Exit journey') : t('Save and exit')}</button>
      </div>
    </header>
    {focused ? <div className="journey-decision">
      <span aria-current="step">{bn?'ধাপ':'Step'} {num(index+1)} · {t(stages[current.stage])}</span>
      <button type="button" className="text-button" aria-haspopup="dialog" data-tour="journey-canvas" onClick={()=>setShowCanvas(true)}>
        <Network size={18} aria-hidden="true"/>{choicesLabel}
      </button>
    </div> : stageList}
    <div className="atlas-journey-layout">
      <section className="atlas-journey-card" aria-labelledby="journey-question">
        <div className="atlas-journey-step" key={current.id}>
          <div className="atlas-journey-symbol"><Icon size={24} aria-hidden="true" /></div>
          <h1 id="journey-question" data-tour="journey-decisions" tabIndex={-1} ref={heading}>{localize(current.title)}</h1>
          {(!mobile || showHelp || current.id==='papers') && <p className="journey-intro" >{localize(current.detail)}</p>}
          {help && <details className="journey-bn-tip" lang="bn-BD"><summary>বাংলা সাহায্য</summary>
            <p>{journeyLabel(current.title,true)} {journeyLabel(current.detail,true)}</p>
            {(current.example || current.help) && <p>{journeyLabel(current.example || current.help || '',true)}</p>}
            {current.choices && <ul>{current.choices.map(choice=><li key={choice.value}>{choice.value} · {journeyLabel(choice.value,true)}</li>)}</ul>}
          </details>}
          {suggested && <fieldset className="atlas-journey-choices">
            <legend className="visually-hidden">{current.multiple ? t('Choose any that fit') : t('Choose one')}</legend>
            {suggested.map(({ value, detail, icon }, position) => {
              const Symbol = choiceIcons[icon as keyof typeof choiceIcons] ?? Icon;
              return <button type="button" className="atlas-choice" data-tone={tones[position % tones.length]} key={value} aria-pressed={picked.includes(value)} onClick={() => toggle(value)}>
                <span className="atlas-choice-icon"><Symbol size={19} aria-hidden="true" /></span><span><strong>{localize(value)}</strong>{value===suggestion && <small>{bn?'আপনার পড়ার বিষয় থেকে':'From your study preferences'}</small>}{detail && <small>{detail.split(' · ').map(localize).join(' · ')}</small>}</span><Check className="atlas-choice-check" size={16} aria-hidden="true" />
              </button>;
            })}
          </fieldset>}
          {current.custom && <form className="atlas-custom-choice" onSubmit={event => { event.preventDefault(); addCustom(); }}>
            <label className="field"><span>{t('Your own answer')}</span><input maxLength={200} value={custom} onChange={event => setCustom(event.target.value)} /></label>
            <button type="submit" className="button secondary" disabled={!custom.trim()}>{t('Use answer')}</button>
          </form>}
          {picked.filter(value => !suggested?.some(choice => choice.value === value)).map(value => <button className="atlas-custom-tag" type="button" aria-label={bn ? `নিজের উত্তর সরান — ${value}` : 'Remove custom answer ' + value} key={value} onClick={() => toggle(value)}>{value} <span aria-hidden="true">×</span></button>)}
          {(current.help || current.example) && <>
            {!mobile && <button className="text-button" aria-expanded={showHelp} onClick={() => setShowHelp(!showHelp)}><CircleHelp size={16} aria-hidden="true" />{showHelp ? t('Hide example') : t('See an example')}</button>}
            {showHelp && <p className="journey-example">{localize(current.example || current.help || '')}</p>}
          </>}
          {current.id === 'papers' && <JourneyLiterature initialQuery={draft.paperQuery ?? interest(draft.answers) ?? ''} topic={interest(draft.answers) || ''} goal={answer(draft.answers,'goal')} library={library}
            remember={paperQuery=>setDraft(previous=>({...previous,paperQuery}))} saved={draft.papers} togglePaper={togglePaper}
            record={item => setDraft(previous => ({ ...previous, searches: [...previous.searches.filter(search => search.run?.id !== item.run?.id), item].slice(-20) }))}
            openSearch={onOpenSearch} />}
          {current.id === 'plan' && <div className="atlas-journey-plan">
            <label className="field"><span>{t('Working title')}</span><input maxLength={200} value={draft.answers.title ? answer(draft.answers, 'title') : seed.title} onChange={event => edit('title', event.target.value)} /></label>
            <label className="field"><span>{t('Draft research question')}</span><textarea rows={3} maxLength={2000} value={draft.answers.question?.length ? answer(draft.answers, 'question') : answer(draft.answers, 'suggestion')} onChange={event => edit('question', event.target.value)} /></label>
            <div className="journey-suggestions"><h2>{t('Question directions')}</h2>
              {(bn ? questionExamples(draft.answers) : questionDirections(draft.answers)).map(question => <button type="button" className="atlas-choice" key={question} onClick={() => setDraft(previous => ({ ...previous, answers: { ...previous.answers, question: [], suggestion: [question] } }))}><Sparkles size={18} aria-hidden="true" /><span>{question}</span><ArrowRight size={15} aria-hidden="true" /></button>)}
              <p className="muted">{t('Treat these as starting points. Check the literature and feasibility before settling on a question or method.')}</p>
            </div>
            <ol className="atlas-plan-roadmap" aria-label={t('Suggested project roadmap')}>
              <li><BookOpen size={18} aria-hidden="true" /><span><strong>{t('Read the evidence')}</strong>{seed.papers.length ? t('Review saved papers and compare what they studied.') : t('Search for a few relevant studies and record your terms.')}</span><button className="text-button" onClick={() => go('papers')}>{t('Explore papers')}</button></li>
              <li><Compass size={18} aria-hidden="true" /><span><strong>{t('Check feasibility')}</strong>{localize(seed.approach)}</span><button className="text-button" onClick={() => go(pending[0]?.id ?? 'resources')}>{pending.length ? t('Review open decisions') : t('Review resources')}</button></li>
              <li><GitCompareArrows size={18} aria-hidden="true" /><span><strong>{t('Document your approach')}</strong>{t('Check permissions, available data and practical constraints. Revise the draft as you learn.')}</span></li>
            </ol>
            {seed.papers.length > 0 && <details><summary>{bn ? `রাখা গবেষণাপত্র (${num(seed.papers.length)})` : `Saved literature (${seed.papers.length})`}</summary><ul>{seed.papers.map(paper => <li key={journeyPaperKey(paper)}>{paper.title}</li>)}</ul></details>}
          </div>}
        </div>
        <footer className="atlas-journey-actions">
          {index > 0 && <button className="button secondary" onClick={() => go(questions[index - 1].id)}><ArrowLeft size={16} aria-hidden="true" />{t('Back')}</button>}
          {current.id === 'plan' ? <>
            <button className="button" aria-haspopup="dialog" disabled={!ready} onClick={() => { setTransferError(''); setDestination(transferred ? draft.transferId : ''); setConfirm(true); }}>{t('Review project transfer')} <ArrowRight size={17} aria-hidden="true" /></button>
          </> : current.id==='papers' ? <>
            <small>{seed.papers.length ? (bn?`পরিকল্পনায় ${num(seed.papers.length)}টি যোগ করেছেন`:seed.papers.length+' added to your plan') : bn?'পরে গবেষণাপত্র খুঁজতে পারবেন। কাজটি অসমাপ্ত থাকবে।':'You can find papers later. This task stays unfinished.'}</small>
            <button className="button" onClick={()=>go(questions[index+1].id)}>{seed.papers.length ? t('Continue to research direction') : t('Continue for now')} <ArrowRight size={16}/></button>
          </> : <>
            <button className="text-button" onClick={() => go(questions[index + 1].id)}>{t('Skip for now')}</button>
            <button className="button" disabled={!picked.length && !custom.trim()} onClick={() => { if (custom.trim()) addCustom(); go(questions[index + 1].id); }}>{t('Continue')} <ArrowRight size={17} aria-hidden="true" /></button>
          </>}
        </footer>
      </section>
      {!mobile && !focused && <aside className="atlas-journey-canvas"><div className="atlas-canvas-content" data-tour="journey-canvas">{canvas}</div></aside>}
    </div>
    {(mobile || focused) && showCanvas && <AtlasDialog title={focused?choicesLabel:t('Research canvas')} sheet closeLabel={bn?'বন্ধ করুন':undefined} onClose={() => setShowCanvas(false)}>
      {focused && stageList}<div className="atlas-canvas-content">{canvas}</div></AtlasDialog>}
    {(mobile || focused) && journeyMenu && <AtlasDialog title={t('Journey options')} closeLabel={bn?'বন্ধ করুন':undefined} sheet onClose={() => setJourneyMenu(false)}>
      <div className={mobile?"mobile-sheet-actions":"button-row"}>
        {mobile && languageControl}
        {mobile && <button className="button secondary" aria-pressed={immersive} onClick={() => { setJourneyMenu(false); onToggleImmersive(); }}>{immersive ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}{immersive ? t('Exit immersive mode') : t('Immersive mode')}</button>}
        {canReset && <button className="button secondary" aria-haspopup="dialog" onClick={() => { setJourneyMenu(false); setConfirmReset(true); }}><RotateCcw size={16} aria-hidden="true" />{t('Start a fresh draft')}</button>}
        {onReturnToProject && <button className="button secondary" onClick={() => { setJourneyMenu(false); onReturnToProject(); }}>{t('Return to My Research')}</button>}
      </div>
    </AtlasDialog>}
    {storageError && <p role="alert" className="notice">{t('This browser could not save the draft. Keep this page open or transfer it to a project before leaving.')}</p>}
    {confirm && <AtlasDialog title={t('Transfer your research plan')} onClose={() => setConfirm(false)} description={t('Choose a destination for your draft and saved references. Existing research fields and records keep their current values.')}>
      <label className="field"><span>{t('Destination')}</span><select data-initial-focus value={destination} onChange={event => setDestination(event.target.value)}>
        {!transferred && <option value="">{t('Create a new project')}</option>}
        {projects.map(project => <option key={project.id} value={project.id}>{project.title}</option>)}
      </select></label>
      <div className="button-row"><button className="button secondary" onClick={() => setConfirm(false)}>{t('Keep editing')}</button><button className="button" onClick={() => { const error = onTransfer(draft, destination); if (error) setTransferError(error); else setConfirm(false); }}>{destination ? t('Add to selected project') : t('Create project')}</button></div>
      {transferError && <p className="notice" role="alert">{localize(transferError)}</p>}
    </AtlasDialog>}
    {confirmReset && <AtlasDialog title={t('Start a fresh draft?')} onClose={() => setConfirmReset(false)} description={t('This clears the current journey draft. Projects you already created stay in your workspace.')}>
      <div className="button-row"><button data-initial-focus className="button secondary" onClick={() => setConfirmReset(false)}>{t('Keep this draft')}</button><button className="button danger" onClick={() => {
        setDraft(freshJourney()); setCustom(''); setConfirmReset(false);
      }}>{t('Start fresh')}</button></div>
    </AtlasDialog>}
  </div>;
}
