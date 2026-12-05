import { useState } from 'react';
import { ArrowLeft, ArrowRight, FileText } from 'lucide-react';
import type { Project } from '@/lib/model';
import { currentWritingStudio, manuscriptKinds, writingSections, type ManuscriptOutline, type ManuscriptSetup } from '@/lib/writing-studio';
import { AtlasDialog } from '@/components/shared/AtlasDialog';

type Kind = ManuscriptSetup['kind'];
const defaultKind = { quantitative: 'Quantitative research', qualitative: 'Qualitative research', mixed: 'Mixed-methods research', literature: 'Literature review' } as const;
const additionalSections: Partial<Record<Kind, string[]>> = {
  'Quantitative research': ['Literature review', 'Declarations'],
  'Qualitative research': ['Research context', 'Reflexivity'],
  'Mixed-methods research': ['Literature review', 'Integration of findings'],
  'Literature review': ['Research gaps and disagreements'],
  'Systematic review': ['Eligibility criteria', 'Study selection', 'Data extraction', 'Synthesis'],
  'Conceptual paper': ['Theoretical background'],
  'Research proposal': ['Objectives', 'Feasibility and ethics', 'Timeline'],
  'Case study': ['Case context'],
  'Technical research': ['System design', 'Evaluation plan'],
};

function propose(project: Project, kind: Kind): ManuscriptOutline {
  const studio = currentWritingStudio(project);
  if (studio.outline) {
    if (studio.setup?.kind === kind) return studio.outline;
    const newTitles = (additionalSections[kind] ?? []).filter(title => !studio.outline?.some(item => item.title.toLocaleLowerCase() === title.toLocaleLowerCase()));
    return [...studio.outline, ...newTitles.slice(0, 30 - studio.outline.length).map(title => ({ id: `custom-${crypto.randomUUID()}` as const, title }))];
  }
  const outline = writingSections(project).map(({ id, title }) => ({ id, title }));
  const labels: Partial<Record<string, string>> = kind === 'Research proposal'
    ? { introduction: 'Background and research question', methods: 'Proposed methodology', results: 'Planned analysis', discussion: 'Anticipated constraints' }
    : kind === 'Qualitative research' ? { methods: 'Qualitative methods', results: 'Findings and themes' }
    : kind === 'Literature review' ? { methods: 'Review approach', results: 'Thematic synthesis' }
    : kind === 'Systematic review' ? { methods: 'Search methods', results: 'Review results' }
    : {};
  const customized = outline.map(item => ({ ...item, title: labels[item.id] ?? item.title }));
  const extras = (additionalSections[kind] ?? []).map(title => ({ id: `custom-${crypto.randomUUID()}` as const, title }));
  customized.splice(kind === 'Systematic review' ? 3 : 2, 0, ...extras);
  return customized;
}

export function ManuscriptSetupDialog({ project, close, apply }: {
  project: Project;
  close: () => void;
  apply: (setup: ManuscriptSetup, outline: ManuscriptOutline) => void;
}) {
  const [setup, setSetup] = useState<ManuscriptSetup>(() => project.writingStudio?.setup ?? {
    kind: project.studyType ? defaultKind[project.studyType] : 'Custom or undecided',
    title: project.title.slice(0, 200), author: '', readiness: '', output: '', guidance: 'guided',
    context: [project.topic, project.question || project.questionDraft, project.objectives, project.design, project.setting].filter(Boolean).join('\n').slice(0, 4000),
  });
  const [outline, setOutline] = useState<ManuscriptOutline>();
  function set<K extends keyof ManuscriptSetup>(key: K, value: ManuscriptSetup[K]) {
    setSetup(current => ({ ...current, [key]: value }));
  }
  function move(index: number, offset: number) {
    if (!outline) return;
    const ordered = [...outline];
    [ordered[index], ordered[index + offset]] = [ordered[index + offset], ordered[index]];
    setOutline(ordered);
  }
  return <AtlasDialog title="Personalize your manuscript" sheet onClose={close}>
    {!outline ? <>
      <p className="muted">{project.discipline} · {project.papers.length} sources · {(project.notebookNotes ?? []).length} notes</p>
      <label className="field"><span>Manuscript title</span><input value={setup.title} maxLength={200} onChange={event => set('title', event.target.value)} /></label>
      <label className="field"><span>Author information</span><input value={setup.author} maxLength={200} onChange={event => set('author', event.target.value)} /></label>
      <details><summary>Review imported project context</summary><label className="field"><span>Planning context for this manuscript</span><textarea rows={4} value={setup.context} maxLength={4000} onChange={event => set('context', event.target.value)} /></label></details>
      <fieldset><legend>Manuscript type</legend><div className="manuscript-kind-grid">
        {manuscriptKinds.map(kind => <button type="button" key={kind} className="atlas-choice" aria-pressed={setup.kind === kind} onClick={() => set('kind', kind)}><FileText size={17} aria-hidden="true" /><strong>{kind}</strong></button>)}
      </div></fieldset>
      {setup.kind === 'Systematic review' && <p className="muted">A systematic review needs predefined eligibility criteria, reproducible searches and documented study selection. Use this outline if that matches your planned work.</p>}
      <label className="field"><span>Research readiness</span><select value={setup.readiness} onChange={event => set('readiness', event.target.value)}><option value="">Skip this choice</option>{['Exploring', 'Reviewing literature', 'Planning', 'Collecting data', 'Analyzing', 'Writing', 'Revising'].map(item => <option key={item}>{item}</option>)}</select></label>
      <label className="field"><span>Intended output</span><select value={setup.output} onChange={event => set('output', event.target.value)}><option value="">Skip this choice</option>{['Undergraduate assignment', 'Thesis', 'Conference paper', 'Journal article', 'Research proposal', 'Research report'].map(item => <option key={item}>{item}</option>)}</select></label>
      <label className="field"><span>Writing assistance</span><select value={setup.guidance} onChange={event => set('guidance', event.target.value as ManuscriptSetup['guidance'])}><option value="guided">Step-by-step guidance</option><option value="concise">Concise guidance</option><option value="independent">Independent writing</option></select></label>
      <button type="button" className="button" onClick={() => setOutline(propose(project, setup.kind))}>Preview outline <ArrowRight size={16} aria-hidden="true" /></button>
    </> : <>
      <p>Edit the proposed headings. Existing draft text and source links stay in their sections.</p>
      <ol className="manuscript-setup-outline">{outline.map((item, index) => <li key={item.id}>
        <input aria-label={`Section ${index + 1} title`} maxLength={120} value={item.title} onChange={event => setOutline(outline.map(row => row.id === item.id ? { ...row, title: event.target.value } : row))} />
        <div className="button-row">
          <button type="button" className="text-button" aria-label={`Move ${item.title} up`} disabled={index === 0} onClick={() => move(index, -1)}>Up</button>
          <button type="button" className="text-button" aria-label={`Move ${item.title} down`} disabled={index === outline.length - 1} onClick={() => move(index, 1)}>Down</button>
          {!project.writingStudio?.outline?.some(row => row.id === item.id) && item.id.startsWith('custom-') &&
            <button type="button" className="text-button" aria-label={`Omit ${item.title}`} onClick={() => setOutline(outline.filter(row => row.id !== item.id))}>Omit</button>}
        </div>
      </li>)}</ol>
      <div className="button-row">
        <button type="button" className="button secondary" onClick={() => setOutline(undefined)}><ArrowLeft size={16} aria-hidden="true" /> Back</button>
        <button type="button" className="button" disabled={outline.some(item => !item.title.trim())} onClick={() => apply(setup, outline.map(item => ({ ...item, title: item.title.trim() })))}>Use this outline</button>
      </div>
    </>}
  </AtlasDialog>;
}
