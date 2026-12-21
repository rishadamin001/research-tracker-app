import { useGuided } from '@/components/guided/context';
import { journeyCopy, journeyLabel, studySuggestion } from '@/components/guided/JourneyCopy';
import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { Activity, ArrowLeft, BriefcaseBusiness, Check, Cpu, Ellipsis, Leaf, Maximize2, Minimize2, Pencil, RotateCcw, Scale, Search, Users } from 'lucide-react';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { answer, freshJourney, interest, journeyKey, journeySeed, readJourney, recordJourneySearch, reviseJourney, toggleJourneyPaper, type JourneyDraft } from '@/lib/atlas-journey';
import { disciplines } from '@/lib/content';
import type { Paper } from '@/lib/model';
import { JourneyLiterature } from './JourneyLiterature';
import './topic-explorer.css';

const icons = [BriefcaseBusiness, Cpu, Leaf, Users, Scale, Activity];
const tones = ['violet', 'blue', 'green', 'rose', 'amber', 'green'];
const examples = ['Student wellbeing', 'Technology use', 'Environmental change'];

export function AtlasJourney({ ready, projects, library, onTransfer, onOpenSearch, onExit, onReturnToProject, immersive, onToggleImmersive, departureCheck }: {
  ready: boolean; library:Paper[]; projects: { id: string; title: string }[];
  onTransfer: (draft: JourneyDraft, destination: string) => string | undefined;
  onOpenSearch: (query: string) => void; onExit: () => void; onReturnToProject?: () => void; immersive: boolean; onToggleImmersive: () => void;
  departureCheck: RefObject<(() => boolean) | null>;
}) {
  const { bn, help, prefs, languageControl } = useGuided();
  const { t, label, num } = journeyCopy(bn);
  const [draft, setDraft] = useState(readJourney);
  const [editing, setEditing] = useState(false);
  const [journeyMenu, setJourneyMenu] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [destination, setDestination] = useState('');
  const [transferError, setTransferError] = useState('');
  const [storageError, setStorageError] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const customInput = useRef<HTMLInputElement>(null);
  const papers = draft.step === 'papers';
  const topic = answer(draft.answers, 'topic');
  const areas = draft.answers.interest ?? [];
  const suggested = studySuggestion(prefs.area);
  const fields = disciplines.filter(field => areas.length ? areas.includes(field.name) : field.name === suggested);
  const domains = fields.flatMap(field => field.domains);
  const topics = [...new Set([...(prefs.department && prefs.department.length <= 150 && (!areas.length || suggested && areas.includes(suggested)) ? [prefs.department] : []),
    ...(domains.length ? domains : examples)])];
  const custom = Boolean(topic && !topics.includes(topic));
  const transferred = projects.some(project => project.id === draft.transferId);
  const canReset = papers || draft.firstPaperHandled || draft.papers.length || draft.searches.length || Object.keys(draft.answers).length > 0;

  useLayoutEffect(() => {
    function save() {
      try { localStorage.setItem(journeyKey, JSON.stringify(draft)); setStorageError(false); return true; }
      catch { setStorageError(true); return false; }
    }
    function beforeUnload(event: BeforeUnloadEvent) {
      if (save()) return;
      event.preventDefault();
      event.returnValue = true;
    }
    save();
    departureCheck.current = save;
    window.addEventListener('beforeunload', beforeUnload);
    return () => {
      departureCheck.current = null;
      window.removeEventListener('beforeunload', beforeUnload);
    };
  }, [draft, departureCheck]);

  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [papers, draft.transferId]);
  useLayoutEffect(() => { if (editing) customInput.current?.focus(); }, [editing]);

  function edit(key: 'interest' | 'topic', value: string) {
    setDraft(previous => {
      const next = reviseJourney(previous, key, value ? [value] : []);
      // Old Journey suggestions may be the user's only saved question draft.
      const answers = previous.answers.suggestion ? { ...next.answers, suggestion: previous.answers.suggestion } : next.answers;
      return { ...next, answers, step: 'topic' };
    });
  }
  function showPapers(open: boolean) {
    setEditing(false);
    setDraft(previous => ({ ...previous, step: open ? 'papers' : 'topic' }));
  }
  const useTopic = <button className="button" aria-haspopup="dialog" disabled={!ready || !topic.trim()} onClick={() => {
    setTransferError(''); setDestination(transferred ? draft.transferId : ''); setConfirm(true);
  }}>{t('Use this topic')}</button>;

  return <div className="atlas-journey topic-explorer">
    <header className="topic-heading">
      <h1 id="journey-question" data-tour="journey-decisions" tabIndex={-1} ref={heading}>{papers ? t('Explore papers') : t('What are you curious about?')}</h1>
      <div className="button-row">
        {immersive && <button className="icon-button" aria-label={t('Exit immersive mode')} onClick={onToggleImmersive}><Minimize2 size={19}/></button>}
        <button className="icon-button" aria-label={t('Journey options')} aria-haspopup="dialog" onClick={() => setJourneyMenu(true)}><Ellipsis size={20}/></button>
      </div>
    </header>

    {storageError && <p role="alert" className="notice">{t('This browser could not save the draft. Keep this page open or transfer it to a project before leaving.')}</p>}
    {help && <details className="journey-bn-tip" lang="bn-BD"><summary>বাংলা সাহায্য</summary>
      <p>{papers ? 'খুঁজুন বোতাম চাপলে প্রথম উপযুক্ত গবেষণাপত্রটি খসড়ায় যোগ হবে। চাইলে সরাতে পারেন।' : 'একটি বিষয় বেছে নিন বা নিজে লিখুন। প্রকল্প তৈরি না করেও গবেষণাপত্র খুঁজতে পারেন।'}</p>
      {!papers && topics.map(value => <p key={value}>{value} · {journeyLabel(value,true)}</p>)}
    </details>}

    {!papers && <section className="topic-picker" aria-labelledby="journey-question">
      <fieldset className="topic-disciplines">
        <legend>{t('Choose an area')}</legend>
        {disciplines.map(({name}, index) => {
          const Icon = icons[index];
          return <button className="atlas-choice" data-tone={tones[index]} type="button" key={name} aria-pressed={areas.includes(name)}
            onClick={() => { setEditing(false); edit('interest', areas.includes(name) ? '' : name); }}>
            <span className="atlas-choice-icon"><Icon size={20} aria-hidden="true"/></span>
            <strong>{label(name)}</strong><Check className="atlas-choice-check" size={16} aria-hidden="true"/>
          </button>;
        })}
      </fieldset>
      <fieldset className="topic-picks">
        <legend>{t('Suggested topics')}</legend>
        {topics.map(value => <button className="topic-pick" key={value} aria-pressed={topic === value && !editing}
          onClick={() => { setEditing(false); edit('topic', value); }}>
          {value === prefs.department ? value : label(value)}
        </button>)}
        <button className="topic-pick" aria-expanded={editing || custom} aria-controls="custom-topic" onClick={() => {
          if (editing || custom) customInput.current?.focus();
          else { setEditing(true); edit('topic', ''); }
        }}><Pencil size={15} aria-hidden="true"/>{t('Something else…')}</button>
      </fieldset>
      <div id="custom-topic" hidden={!editing && !custom}>
        {(editing || custom) && <label className="field"><span>{t('Your own topic')}</span>
          <input ref={customInput} value={topic} maxLength={200} onChange={e => { setEditing(true); edit('topic', e.target.value); }} />
        </label>}
      </div>
    </section>}
    <div className="topic-actions" data-tour="journey-canvas">
      {papers && <button className="text-button" onClick={() => showPapers(false)}><ArrowLeft size={16} aria-hidden="true"/>{t('Change topic')}</button>}
      {useTopic}
      {!papers && <button className="button secondary" onClick={() => showPapers(true)}><Search size={16} aria-hidden="true"/>{t('Explore papers')}
        {draft.papers.length > 0 && ' · ' + num(draft.papers.length)}</button>}
      {onReturnToProject && <button className="text-button" onClick={onReturnToProject}>{t('Open My Research')}</button>}
      <button className="text-button" onClick={onExit}>{storageError ? t('Exit journey') : t('Save and exit')}</button>
    </div>
    {papers && <JourneyLiterature key={draft.transferId} initialQuery={draft.paperQuery ?? interest(draft.answers)} library={library}
      remember={paperQuery => setDraft(previous => ({...previous, paperQuery}))} saved={draft.papers}
      autoSave={!draft.firstPaperHandled && !draft.papers.length} storageError={storageError}
      togglePaper={paper => setDraft(previous => toggleJourneyPaper(previous, paper))}
      record={(item, first) => setDraft(previous => recordJourneySearch(previous, item, first))}
      openSearch={onOpenSearch} />}

    {journeyMenu && <AtlasDialog title={t('Journey options')} closeLabel={bn?'বন্ধ করুন':undefined} sheet onClose={() => setJourneyMenu(false)}>
      <div className="button-row">
        {immersive && languageControl}
        <button className="button secondary" onClick={() => { setJourneyMenu(false); onToggleImmersive(); }}>{immersive ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}{immersive ? t('Exit immersive mode') : t('Immersive mode')}</button>
        {canReset && <button className="button secondary" aria-haspopup="dialog" onClick={() => { setJourneyMenu(false); setConfirmReset(true); }}><RotateCcw size={16} aria-hidden="true" />{t('Start a fresh draft')}</button>}
      </div>
    </AtlasDialog>}
    {confirm && <AtlasDialog title={t('Use this topic')} closeLabel={bn?'বন্ধ করুন':undefined} onClose={() => setConfirm(false)} description={t('Choose a destination for your draft and saved references. Existing research fields and records keep their current values.')}>
      <p><strong>{custom ? topic : label(topic)}</strong> · {t('Selected papers')} {num(draft.papers.length)}</p>
      {draft.answers.title?.length ? <p>{t('Working title')} · {journeySeed(draft).title}</p> : null}
      {(draft.answers.question?.length || draft.answers.suggestion?.length) ? <p>{t('Draft question')} · {journeySeed(draft).questionDraft}</p> : null}
      <label className="field"><span>{t('Destination')}</span><select data-initial-focus value={destination} onChange={event => setDestination(event.target.value)}>
        {!transferred && <option value="">{t('Create a new project')}</option>}
        {projects.map(project => <option key={project.id} value={project.id}>{project.title}</option>)}
      </select></label>
      <div className="button-row"><button className="button secondary" onClick={() => setConfirm(false)}>{t('Keep editing')}</button><button className="button" onClick={() => {
        const error = onTransfer({ ...draft, answers: { ...draft.answers, topic: [topic.trim()] } }, destination);
        if (error) setTransferError(error); else setConfirm(false);
      }}>{destination ? t('Add to selected project') : t('Create project')}</button></div>
      {transferError && <p className="notice" role="alert">{label(transferError)}</p>}
    </AtlasDialog>}
    {confirmReset && <AtlasDialog title={t('Start a fresh draft?')} closeLabel={bn?'বন্ধ করুন':undefined} onClose={() => setConfirmReset(false)} description={t('This clears the current journey draft. Projects you already created stay in your workspace.')}>
      <div className="button-row"><button data-initial-focus className="button secondary" onClick={() => setConfirmReset(false)}>{t('Keep this draft')}</button><button className="button danger" onClick={() => {
        setDraft(freshJourney()); setEditing(false); setConfirmReset(false);
      }}>{t('Start fresh')}</button></div>
    </AtlasDialog>}
  </div>;
}
