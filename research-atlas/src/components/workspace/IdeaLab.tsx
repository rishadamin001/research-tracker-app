import { useGuided } from '@/components/guided/context';
import { journeyCopy, journeyLabel, ideaExamples, studySuggestion } from '@/components/guided/JourneyCopy';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, BookOpen, BriefcaseBusiness, Check, Code, Compass, GraduationCap,
  HeartPulse, Leaf, Lightbulb, Search, Scale, Sparkles,
} from 'lucide-react';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { contextOptions, freshIdea, ideaDirections, ideaSteps, ideaSummary, intents, subjects, topicOptions, type IdeaDraft } from '@/lib/idea-lab';
import { AtlasArtwork } from './AtlasArtwork';
import './idea-lab.css';

const subjectIcons = [BriefcaseBusiness, Code, Leaf, BookOpen, Scale, HeartPulse, GraduationCap];
const headings = ['What are you curious about?', 'What would you like to look at more closely?', 'What would you like to find out?',
  'Would a narrower scope help?', 'Which direction feels worth exploring?', 'Your idea is taking shape'];

type Props = {
  draft: IdeaDraft;
  suggestedSubject?: string;
  existingJourney: boolean;
  change: (draft: IdeaDraft) => boolean;
  close: () => void;
  direct: () => void;
  search: (keywords: string) => void;
  create: (draft: IdeaDraft) => string | undefined;
  journey: (draft: IdeaDraft) => string | undefined;
};

function Choice({ selected, label, detail, icon, choose }: {
  selected: boolean; label: string; detail?: string; icon?: typeof Compass; choose: () => void;
}) {
  const Icon = icon ?? Lightbulb;
  return <button type="button" className="idea-choice" aria-pressed={selected} onClick={choose}>
    <span className="idea-choice-icon"><Icon size={19} aria-hidden="true" /></span>
    <span><strong>{label}</strong>{detail && <small>{detail}</small>}</span>
    {selected && <Check size={16} aria-hidden="true" />}
  </button>;
}

export function IdeaLab({ draft, suggestedSubject, existingJourney, change, close, direct, search, create, journey }: Props) {
  const { bn, help: bilingual, prefs, languageControl } = useGuided();
  const { t, label: localize, num } = journeyCopy(bn);
  const fromPrefs = studySuggestion(prefs.area) ?? suggestedSubject;
  const [more, setMore] = useState(false);
  const [help, setHelp] = useState(false);
  const [showBn, setShowBn] = useState(false);
  const [editing, setEditing] = useState(false);
  const [searching, setSearching] = useState(false);
  const [keywords, setKeywords] = useState(draft.topic);
  const [error, setError] = useState('');
  const [failedSave, setFailedSave] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const step = ideaSteps.indexOf(draft.step);
  const summary = ideaSummary(draft);
  const topicReady = Boolean(draft.topic.trim());
  const topics = topicOptions(draft.subject);
  const department = prefs.department.trim();
  if (department && department.length <= 150 && !topics.includes(department)
    && (!draft.subject || fromPrefs === draft.subject)) topics.unshift(department);
  const additionalDirections = more || draft.direction >= 3;
  const labChoices = bn ? ideaExamples(draft) : ideaDirections(draft);
  const translated = labChoices[draft.direction];
  const allowed = step === 0 ? Boolean(draft.subject) : step === 1 ? topicReady : step !== 5 || topicReady;

  useEffect(() => {
    heading.current?.focus();
  }, [step]);

  function update(fields: Partial<IdeaDraft>) {
    setError('');
    setFailedSave(!change({ ...draft, ...fields }));
  }

  function move(index: number) {
    setMore(false); setHelp(draft.guidance === 'close' || (draft.guidance === 'occasional' && index === 4)); setEditing(false); setSearching(false);
    update({ step: ideaSteps[index] });
  }

  function canReplaceEdits() {
    return !(draft.title || draft.question) || window.confirm(t('This change will replace your edited title or question with a new starting point. Continue?'));
  }

  function choose(fields: Partial<Pick<IdeaDraft, 'subject' | 'topic' | 'intent' | 'context'>>) {
    if (Object.entries(fields).every(([key, value]) => draft[key as keyof IdeaDraft] === value) || !canReplaceEdits()) return;
    const changedSubject = fields.subject !== undefined && fields.subject !== draft.subject;
    const changedIntent = fields.intent !== undefined && fields.intent !== draft.intent;
    update({
      ...(changedSubject && !topicOptions(fields.subject!).includes(draft.topic) ? { topic: '', context: '' } : {}),
      ...(changedIntent && !contextOptions({ ...draft, ...fields }).includes(draft.context) ? { context: '' } : {}),
      ...fields, direction: 0, title: '', question: '',
    });
  }

  function leave(action: () => void) {
    if (!failedSave || window.confirm(t('This idea could not be saved on this device. Leave without saving the latest changes?'))) action();
  }

  const details = <>
    {draft.subject && <span>{localize(draft.subject)}</span>}
    {topicReady && <strong>{draft.topic}</strong>}
    {draft.intent !== 'unsure' && <span>{localize(intents[draft.intent].label)}</span>}
    {draft.context.trim() && <span>{draft.context.trim()}</span>}
    {step === 4 && topicReady && <p><small>{t('Provisional question')}</small>{summary.question}</p>}
    {draft.guidance && <small>{{close: t('Step-by-step guidance'), occasional: t('Occasional suggestions'), independent: t('Independent exploration')}[draft.guidance]}</small>}
  </>;

  return <AtlasDialog title={t('Atlas Idea Lab')} onClose={() => leave(close)}>
    <div className="idea-lab">
      <div className="idea-progress" aria-label={bn?`${num(ideaSteps.length)}টির মধ্যে ধাপ ${num(step+1)} — ${localize(draft.step)}`:`Step ${step + 1} of ${ideaSteps.length}: ${draft.step}`}>
        <span>{num(step + 1)} / {num(ideaSteps.length)} <strong>{t(draft.step)}</strong></span>
        {languageControl}
        <span className="idea-progress-bars" aria-hidden="true">{ideaSteps.map((label, index) => <i key={label} data-filled={index <= step} />)}</span>
      </div>
      <div className="idea-layout">
        <section aria-labelledby="idea-step-heading" className="idea-step" key={draft.step}>
          <div className="idea-step-heading">
            <h3 id="idea-step-heading" ref={heading} tabIndex={-1}>{localize(headings[step])}</h3>
            <button type="button" className="icon-button" aria-label={t('Help with this step')} aria-expanded={help} onClick={() => setHelp(!help)}><BookOpen size={19} aria-hidden="true" /></button>
          </div>
          {bilingual && <button className="text-button" lang="bn-BD" aria-expanded={showBn} onClick={()=>setShowBn(value=>!value)}>বাংলা সাহায্য</button>}
          {(help || bilingual && showBn) && <p className="idea-help" lang={bilingual && showBn ? 'bn-BD' : undefined}>{journeyLabel([
            'Start with a subject you’d enjoy reading about. You can change it later.',
            'A smaller topic gives you clearer keywords. Choose one or use a phrase you already have.',
            'Choose what you want to learn. You can decide how to study it later.',
            'Scope can be a set of sources, a time period, a system or a group you can access.',
            'Treat these questions as starting points. Check existing research, available evidence and permissions before choosing one.',
            'Your question stays a draft. Read relevant work and check what you can realistically study before committing to a design.',
          ][step],bn || (bilingual && showBn))}</p>}
          {step === 0 && <>
            {fromPrefs && subjects.some(field => field.name === fromPrefs) && <p className="idea-helper">{t('From your workspace preferences:')} <strong>{localize(fromPrefs)}</strong></p>}
            <div className="idea-choices">{subjects.map((field, index) =>
              <Choice key={field.name} selected={draft.subject === field.name} icon={subjectIcons[index]} label={localize(field.name)}
                detail={field.domains.slice(0, 2).map(localize).join(' · ')} choose={() => choose({ subject: field.name })} />)}
              <Choice selected={draft.subject === 'Interdisciplinary research'} label={t('More than one subject')} icon={Sparkles} choose={() => choose({ subject: 'Interdisciplinary research' })} />
            </div>
            <div className="idea-links">
              <button className="text-button" onClick={() => {
                if (!draft.subject || canReplaceEdits()) update({ subject: '', step: 'Topic', ...(draft.subject ? { direction: 0, title: '', question: '' } : {}) });
              }}>{t('I’m not sure yet')}</button>
              <button className="text-button" onClick={() => leave(direct)}>{t('Enter my own idea')}</button>
            </div>
          </>}
          {step === 1 && <>
            <div className="idea-choices">{(more ? topics : topics.slice(0, 4)).map(topic =>
              <Choice key={topic} selected={draft.topic === topic} label={topic===department?topic:localize(topic)} choose={() => choose({ topic })} />)}
            </div>
            <div className="idea-links">
              <button className="text-button" onClick={() => setMore(!more)}>{more ? 'Fewer topics' : 'More topics'}</button>
              <button className="text-button" onClick={() => {
                const index = topics.indexOf(draft.topic);
                const next = topics[index < 0 ? Math.min(2, topics.length - 1) : (index + 1) % topics.length];
                if (topics.indexOf(next) >= 4) setMore(true);
                choose({ topic: next });
              }}><Sparkles size={16} aria-hidden="true" />{t('Surprise me')}</button>
            </div>
            <label className="field">{t('Or enter your own topic')}<input maxLength={150} value={draft.topic} onChange={event => choose({ topic: event.target.value })} /></label>
          </>}
          {step === 2 && <div className="idea-choices">{(Object.keys(intents) as IdeaDraft['intent'][]).map(intent =>
            <Choice key={intent} selected={draft.intent === intent} label={localize(intents[intent].label)} detail={localize(intents[intent].detail)}
              icon={intent === 'review' ? BookOpen : intent === 'unsure' ? Compass : Lightbulb} choose={() => choose({ intent })} />)}</div>}
          {step === 3 && <>
            <div className="idea-choices">{contextOptions(draft).map(context =>
              <Choice key={context} selected={draft.context === context} label={localize(context)} choose={() => choose({ context })} />)}
              <Choice selected={!draft.context} label={t('Leave the scope open')} icon={Compass} choose={() => choose({ context: '' })} />
            </div>
            <label className="field">{t('Or add your own scope')} <span className="muted">{t('(optional)')}</span>
              <input maxLength={150} value={draft.context} onChange={event => choose({ context: event.target.value })} /></label>
          </>}
          {step === 4 && <>
            <p className="idea-helper">{t('Choose a starting point. You can edit the wording in the next step.')}</p>
            <div className="idea-choices idea-directions">{(additionalDirections ? labChoices : labChoices.slice(0, 3)).map((option, index) =>
              <Choice key={option.label} selected={index === draft.direction} label={option.label} detail={option.question}
                choose={() => { if (index !== draft.direction && canReplaceEdits()) update({ direction: index, title: '', question: '' }); }} />)}</div>
            {!additionalDirections && <button className="text-button" onClick={() => setMore(true)}>{t('Explore more ideas')}</button>}
          </>}
          {step === 5 && <>
            <div className="idea-review">
              <small>{t('Working title')}</small><strong>{summary.title}</strong>
              <small>{t('Provisional question')}</small><p>{summary.question}</p>
              <button className="text-button" aria-expanded={editing} onClick={() => setEditing(!editing)}>{t('Edit title and question')}</button>
            </div>
            {bn && !editing && !draft.title && !draft.question && <div className="idea-helper">
              <p>{translated.question}</p>
              <button type="button" className="text-button" onClick={()=>update({title:translated.title,question:translated.question})}>বাংলা শিরোনাম ও প্রশ্ন ব্যবহার করুন</button>
            </div>}
            {editing && <div className="idea-editor">
              <label className="field">{t('Working title')}<input maxLength={200} defaultValue={summary.title}
                onChange={event => update({ title: event.target.value })} /></label>
              <label className="field">{t('Provisional question')}<textarea maxLength={500} defaultValue={summary.question}
                onChange={event => update({ question: event.target.value })} /></label>
            </div>}
            <fieldset className="idea-guidance"><legend>{t('Guidance')} <span className="muted">{t('(optional)')}</span></legend>
              {([['close', 'Guide me closely'], ['occasional', 'Occasional suggestions'], ['independent', 'Explore independently']] as const).map(([value, label]) =>
                <button type="button" key={value} className="button secondary" aria-pressed={draft.guidance === value}
                  onClick={() => { setHelp(value === 'close'); update({ guidance: draft.guidance === value ? '' : value }); }}>{t(label)}</button>)}
            </fieldset>
            <div className="idea-links">
              <button className="text-button" aria-expanded={searching} onClick={() => { setSearching(!searching); setKeywords(draft.topic.trim()); }}><Search size={16} aria-hidden="true" />{t('Explore related papers')}</button>
              <button className="text-button" onClick={() => setError(journey(draft) ?? '')}>
                {existingJourney ? t('Open my existing Atlas Journey') : t('Continue in Atlas Journey')}
              </button>
            </div>
            {existingJourney && <small className="idea-helper">{t('Your existing Journey draft stays intact.')}</small>}
            {searching && <div className="idea-search">
              <label className="field">{t('Search keywords')}<input maxLength={300} value={keywords} onChange={event => setKeywords(event.target.value)} /></label>
              <small>{t('Only these keywords go to the scholarly search provider.')}</small>
              <button className="button secondary" disabled={keywords.trim().length < 2} onClick={() => leave(() => search(keywords.trim()))}>{t('Search in Discover')} <ArrowRight size={16} aria-hidden="true" /></button>
            </div>}
          </>}
        </section>
        <details className="idea-preview">
          <summary><Compass size={17} aria-hidden="true" /> {t('Your emerging idea')}</summary>
          <div className="idea-preview-body">
            <AtlasArtwork kind="compass" />
            {draft.subject || topicReady ? details : <p>{t('Pick something you’d like to learn more about.')}</p>}
          </div>
        </details>
        <aside className="idea-preview-wide" aria-label={t('Your emerging idea')}>
          <AtlasArtwork kind="compass" />
          <h4>{t('Your emerging idea')}</h4>
          {draft.subject || topicReady ? details : <p>{t('Pick something you’d like to learn more about.')}</p>}
        </aside>
      </div>
      {(error || failedSave) && <p role="alert" className="idea-error">{error ? localize(error) : t('Idea Lab could not save the latest changes on this device.')}</p>}
      <footer className="idea-footer">
        {step > 0 && <button className="button secondary" onClick={() => move(step - 1)}><ArrowLeft size={17} aria-hidden="true" />{t('Back')}</button>}
        <button className="text-button idea-reset" onClick={() => {
          if (window.confirm(t('Start over and discard this Idea Lab draft?'))) {
            setMore(false); setHelp(false); setEditing(false); setSearching(false); update(freshIdea());
          }
        }}>{t('Start over')}</button>
        {step === 5 ? <button className="button idea-primary" disabled={!allowed} onClick={() => setError(create(draft) ?? '')}>{t('Create my research project')} <ArrowRight size={17} aria-hidden="true" /></button>
          : <button className="button idea-primary" disabled={!allowed} onClick={() => move(step + 1)}>{t('Continue')} <ArrowRight size={17} aria-hidden="true" /></button>}
      </footer>
    </div>
  </AtlasDialog>;
}
