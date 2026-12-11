import { useState } from 'react';
import { ArrowLeft, ArrowRight, BarChart3, BookOpen, Check, ClipboardList, Code2, Compass, FileText, Flag, FlaskConical, GraduationCap, Layers3, LibraryBig, ListTree, MessagesSquare, Pencil, Plus, Search, type LucideIcon } from 'lucide-react';
import type { Project } from '@/lib/model';
import { manuscriptKinds, type ManuscriptJourneyDraft, type ManuscriptSetup } from '@/lib/writing-studio';
import { manuscriptObjectives, proposeManuscriptOutline } from '@/lib/manuscript-journey';
import { ManuscriptMaterials, manuscriptMaterials } from './ManuscriptMaterials';
import { AtlasDialog } from '@/components/shared/AtlasDialog';

const defaultKind = { quantitative: 'Quantitative research', qualitative: 'Qualitative research', mixed: 'Mixed-methods research', literature: 'Literature review' } as const;
const steps = [
  { title: 'What are you writing?', icon: BookOpen },
  { title: 'What do you want to find out?', icon: Compass },
  { title: 'How far along are you?', icon: FlaskConical },
  { title: 'Where will this manuscript go?', icon: Flag },
  { title: 'Make it yours', icon: Pencil },
  { title: 'Review your outline', icon: ListTree },
];
const readiness = ['Exploring', 'Reviewing literature', 'Planning', 'Collecting data', 'Analyzing', 'Writing', 'Revising'];
const outputs = ['Undergraduate assignment', 'Thesis', 'Conference paper', 'Journal article', 'Research proposal', 'Research report'];
const approachCards: Record<ManuscriptSetup['kind'], { icon: LucideIcon; hint: string }> = {
  'Quantitative research': { icon: BarChart3, hint: 'Measure outcomes, compare groups, or examine relationships using numbers.' },
  'Qualitative research': { icon: MessagesSquare, hint: 'Explore experiences, processes or meanings in interviews, observations or documents.' },
  'Mixed-methods research': { icon: Layers3, hint: 'Connect numerical findings with interviews, observations or other qualitative evidence.' },
  'Literature review': { icon: LibraryBig, hint: 'Organize and compare what published studies report on a specific question.' },
  'Systematic review': { icon: Search, hint: 'Choose this structure if you plan to document eligibility rules, searches and study selection.' },
  'Conceptual paper': { icon: Compass, hint: 'Develop or compare ideas, definitions and frameworks.' },
  'Research proposal': { icon: ClipboardList, hint: 'Explain a question and the study you plan to carry out.' },
  'Case study': { icon: FlaskConical, hint: 'Study one case or a small number of cases within clear boundaries.' },
  'Technical research': { icon: Code2, hint: 'Design, compare or evaluate an algorithm, system or prototype.' },
  Thesis: { icon: GraduationCap, hint: 'Build a longer academic argument with chapters and supporting material.' },
  'Custom or undecided': { icon: Pencil, hint: 'Begin with a flexible outline and choose an approach later.' },
};

export function ManuscriptSetupDialog({ project, close, saveDraft, independent, apply }: {
  project: Project;
  close: () => void;
  saveDraft: (draft: ManuscriptJourneyDraft) => void;
  independent: (draft: ManuscriptJourneyDraft) => void;
  apply: (setup: ManuscriptSetup, outline: NonNullable<ManuscriptJourneyDraft['outline']>) => void;
}) {
  const [draft, setDraft] = useState<ManuscriptJourneyDraft>(() => project.writingStudio?.journeyDraft ?? {
    step: 0,
    setup: project.writingStudio?.setup ?? {
      kind: project.studyType ? defaultKind[project.studyType] : 'Custom or undecided',
      title: project.title.slice(0, 200), author: '', output: '', guidance: 'guided',
      readiness: project.analysisRecord.trim() ? 'Analyzing' : project.design.trim() ? 'Planning' : project.papers.length ? 'Reviewing literature' : '',
      context: [project.discipline, project.topic, project.question || project.questionDraft, project.objectives, project.design, project.setting].filter(Boolean).join('\n').slice(0, 4000),
    },
  });
  const { setup, outline, step } = draft;
  const ActiveIcon = steps[step].icon;
  const materials = step === 4 ? manuscriptMaterials(project) : undefined;
  function set<K extends keyof ManuscriptSetup>(key: K, value: ManuscriptSetup[K]) {
    const changesOutline = (key === 'kind' || key === 'objective' || key === 'output') && value !== setup[key];
    if (changesOutline && outline && !window.confirm('Update this decision and rebuild the proposed outline? Your saved manuscript stays as it is.')) return;
    setDraft(current => ({ ...current, setup: { ...current.setup, [key]: value,
      ...(key === 'kind' && value !== current.setup.kind ? { objective: '' } : {}),
    }, ...(changesOutline && current.outline ? { outline: undefined } : {}) }));
  }
  function next() {
    setDraft(current => current.step === 4
      ? { ...current, step: 5, outline: current.outline ?? proposeManuscriptOutline(project, current.setup) }
      : { ...current, step: current.step + 1 });
    requestAnimationFrame(() => document.getElementById('writing-journey-step')?.focus({ preventScroll: true }));
  }
  function exit() { saveDraft(draft); close(); }
  function choiceList<T extends string>(items: readonly T[], value: string, onSelect: (item: T) => void, label: string, iconFor?: (item: T) => LucideIcon) {
    return <div className="manuscript-kind-grid" role="group" aria-label={label}>
      {items.map(item => {
        const Icon = item === value ? Check : iconFor?.(item) ?? FileText;
        return <button type="button" key={item} className="atlas-choice" aria-pressed={item === value} onClick={() => onSelect(item)}>
          <Icon size={17} aria-hidden="true" /><strong>{item}</strong>
        </button>;
      })}
    </div>;
  }
  return <AtlasDialog title="Personalize your manuscript" sheet onClose={exit}>
    <div className="writing-journey">
      <header className="writing-journey-hero" data-tone="violet">
        <span className="writing-journey-icon"><ActiveIcon size={25} aria-hidden="true" /></span>
        <div><p className="eyebrow">Writing Journey · {step + 1} of {steps.length}</p>
          <h3 id="writing-journey-step" tabIndex={-1}>{steps[step].title}</h3>
          <progress aria-label="Writing Journey progress" value={step + 1} max={steps.length} />
        </div>
      </header>
      {step === 0 && <>
        {(project.question || project.topic) && <p className="writing-journey-context"><LibraryBig size={17} aria-hidden="true" />{project.question || project.topic}</p>}
        {choiceList(manuscriptKinds, setup.kind, kind => set('kind', kind), 'Research approach', kind => approachCards[kind].icon)}
        <p className="muted" aria-live="polite">{approachCards[setup.kind].hint}</p>
      </>}
      {step === 1 && <>
        {choiceList(manuscriptObjectives[setup.kind] ?? ['Explore a question', 'Compare evidence', 'Develop a study plan'], setup.objective ?? '', value => set('objective', value), 'Research objective')}
        <label className="field"><span>Your objective</span><input maxLength={200} value={setup.objective ?? ''} onChange={event => set('objective', event.target.value)} /></label>
      </>}
      {step === 2 && <>
        {choiceList(readiness, setup.readiness, value => set('readiness', value), 'Research readiness')}
        <label className="field"><span>Describe your stage</span><input maxLength={120} value={setup.readiness} onChange={event => set('readiness', event.target.value)} /></label>
      </>}
      {step === 3 && <>
        {choiceList(outputs, setup.output, value => set('output', value), 'Intended output')}
        <label className="field"><span>Describe your intended output</span><input maxLength={120} value={setup.output} onChange={event => set('output', event.target.value)} /></label>
      </>}
      {step === 4 && <>
        <label className="field"><span>Manuscript title</span><input value={setup.title} maxLength={200} onChange={event => set('title', event.target.value)} /></label>
        <label className="field"><span>Author information</span><input value={setup.author} maxLength={200} onChange={event => set('author', event.target.value)} /></label>
        <details><summary>Review imported project context</summary><label className="field"><span>Planning context for this manuscript</span><textarea rows={4} value={setup.context} maxLength={4000} onChange={event => set('context', event.target.value)} /></label></details>
        <div className="button-row" role="group" aria-label="Guidance preference">
          {(['guided', 'concise', 'independent'] as const).map(option => <button className="button secondary small" type="button" key={option} aria-pressed={setup.guidance === option} onClick={() => set('guidance', option)}>
            {option === 'guided' ? 'Step-by-step' : option === 'concise' ? 'Brief prompts' : 'Independent'}
          </button>)}
        </div>
      </>}
      {materials && <ManuscriptMaterials groups={materials} selection={setup.materials} onChange={value => set('materials', value)} />}
      {step === 5 && outline && <>
        <p>Edit the headings before applying. Existing draft text and source links stay in their sections.</p>
        <ol className="manuscript-setup-outline">{outline.map((item, index) => <li key={item.id}>
          <input aria-label={'Section ' + (index + 1) + ' title'} maxLength={120} value={item.title} onChange={event =>
            setDraft({ ...draft, outline: outline.map(row => row.id === item.id ? { ...row, title: event.target.value } : row) })} />
          <div className="button-row">
            {([-1, 1] as const).map(offset => <button key={offset} type="button" className="text-button" aria-label={'Move ' + item.title + (offset < 0 ? ' up' : ' down')} disabled={!outline[index + offset]} onClick={() => {
              const ordered = [...outline];
              [ordered[index], ordered[index + offset]] = [ordered[index + offset], ordered[index]];
              setDraft({ ...draft, outline: ordered });
            }}>{offset < 0 ? 'Up' : 'Down'}</button>)}
            {item.id.startsWith('custom-') && !project.writingStudio?.outline?.some(row => row.id === item.id) &&
              <button type="button" className="text-button" aria-label={'Omit ' + item.title} onClick={() => setDraft({ ...draft, outline: outline.filter(row => row.id !== item.id) })}>Omit</button>}
          </div>
        </li>)}</ol>
        <button className="button secondary small" type="button" disabled={outline.length >= 30} onClick={() =>
          setDraft({ ...draft, outline: [...outline, { id: 'custom-' + crypto.randomUUID() as typeof outline[number]['id'], title: 'New section' }] })}><Plus size={16} aria-hidden="true" />Add section</button>
      </>}
      <footer className="writing-journey-actions button-row">
        {step > 0 && <button type="button" className="button secondary" onClick={() => setDraft({ ...draft, step: step - 1 })}><ArrowLeft size={16} aria-hidden="true" />Back</button>}
        {step < 5 && <><button className="text-button" type="button" onClick={next}>Skip</button>
          <button className="button" type="button" onClick={next}>{step === 4 ? 'Preview outline' : 'Continue'}<ArrowRight size={16} aria-hidden="true" /></button></>}
        {step === 5 && outline && <button type="button" className="button" disabled={outline.some(item => !item.title.trim())}
          onClick={() => apply(setup, outline.map(item => ({ ...item, title: item.title.trim() })))}>Use this outline</button>}
      </footer>
      <div className="writing-journey-secondary button-row">
        <button type="button" className="text-button" onClick={exit}>Save and exit</button>
        <button type="button" className="text-button" onClick={() => independent(draft)}>Start writing independently</button>
      </div>
    </div>
  </AtlasDialog>;
}
