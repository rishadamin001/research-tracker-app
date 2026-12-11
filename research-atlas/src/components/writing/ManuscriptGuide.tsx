import { BookOpen, ChevronRight, Search, Sparkles } from 'lucide-react';
import { useState } from 'react';
import type { Paper, Project } from '@/lib/model';
import type { ManuscriptSetup, WritingSectionId } from '@/lib/writing-studio';
import { manuscriptMaterials } from './ManuscriptMaterials';
import { matchingPaperTerms } from '@/lib/paper-relevance';
import { ContextGuide } from '@/components/planning/ContextGuide';

const prompts: Record<string, [string, string][]> = {
  abstract: [['Purpose', 'Summarize the question and why it matters.'], ['Approach', 'Describe what you actually did.'], ['Outcome', 'Report the main result and limit after drafting the manuscript.']],
  introduction: [['Background', 'Name the setting and explain what is already known.'], ['Problem', 'Explain the problem and who or what it affects.'], ['Existing evidence', 'Compare the studies behind your starting point.'], ['Research gap', 'Explain what remains uncertain in the sources you reviewed.'], ['Objectives', 'State the question and what the project aims to establish.']],
  methods: [['Design', 'Describe your study design or review approach.'], ['Setting and evidence', 'Describe who or what you studied and how you selected it.'], ['Analysis and ethics', 'State the procedures, analysis and relevant ethical decisions.']],
  results: [['Recorded findings', 'Report findings you have recorded, with their scope and uncertainty.'], ['Organization', 'Order the evidence by question or theme. Save interpretation for the discussion.']],
  discussion: [['Interpretation', 'Explain how the finding addresses the research question.'], ['Comparison', 'Compare it with earlier evidence and consider alternative explanations.'], ['Limits', 'State what the design or evidence leaves unresolved.']],
  conclusion: [['Answer', 'Return to the question and summarize the supported answer.'], ['Next work', 'Name a plausible next step that follows from the limitations.']],
  literature: [['Compare findings', 'Compare studies that measured the same thing. Keep different populations or measures separate.'],
    ['Explore disagreements', 'Check whether different methods or settings might explain different results.'],
    ['Organize themes', 'Group papers by pattern and give each group a clear name.'],
    ['Limitations', 'Describe what your current search and inclusion rules leave out.']],
  declarations: [['Author roles', 'Record each person’s actual contribution and confirm it with them.'],
    ['Funding and interests', 'Declare relevant support and interests using the venue’s instructions.'],
    ['Data and ethics', 'State data access conditions and the approval or exemption you actually obtained.']],
};

const methodOptions = {
  qualitative: [['Sampling and setting', 'Explain how and why you selected participants or materials.'],
    ['Coding and reflexivity', 'Describe how codes became themes and how the researchers’ role shaped interpretation.']],
  quantitative: [['Measurement', 'Define the variables and explain how the measurements were collected.'],
    ['Comparison or model', 'Identify the baseline, analysis assumptions and uncertainty measures you actually used.']],
  literature: [['Search and eligibility', 'Record the sources, dates, terms and eligibility rules behind the review.'],
    ['Selection and synthesis', 'Explain how you screened sources and compared the evidence.']],
  technical: [['Implementation', 'Describe the system and constraints so another researcher can reproduce the setup.'],
    ['Evaluation', 'Describe inputs, baselines, metrics and any settings that could affect comparisons.']],
} satisfies Record<string, [string, string][]>;

function guidanceFor(id: WritingSectionId, title: string, project: Project, setup?: ManuscriptSetup) {
  const kind = setup?.kind ?? '';
  if (id === 'methods') {
    const key = /review/i.test(kind) ? 'literature' : /technical/i.test(kind) ? 'technical'
      : /qualitative/i.test(kind) ? 'qualitative' : /quantitative/i.test(kind) ? 'quantitative' : project.studyType;
    return [...prompts.methods, ...(key && Object.hasOwn(methodOptions, key) ? methodOptions[key as keyof typeof methodOptions] : [])];
  }
  if (id === 'results' && (kind === 'Research proposal' || setup?.readiness === 'Planning')) return [
    ['Planned analysis', 'Describe what you plan to analyze and how you will interpret uncertainty.'],
    ['Planned outputs', 'Outline the tables or themes you expect to report using blank labels.'],
  ] as [string, string][];
  if (/literature|synthesis|conflicting|candidate gap/i.test(title)) return prompts.literature;
  if (/declarations?|references/i.test(title)) return prompts.declarations;
  return prompts[id] ?? [['Purpose', 'Explain how this section contributes to the research question.'],
    ['Sources', 'Connect claims to the evidence that supports them.']];
}

function relevantSources(project: Project, title: string, setup?: ManuscriptSetup) {
  const context = [project.topic, project.question, setup?.objective, title].filter(Boolean).join(' ');
  return project.papers.filter(paper => paper.decision !== 'exclude' && !paper.isRetracted && (paper.doi || paper.url)).map(paper => {
    const matches = matchingPaperTerms(paper, context);
    const selected = Boolean(setup?.materials?.papers.includes(paper.id));
    return { paper, matches, selected, priority: Number(selected) * 1000 + matches.length * 4 + Number(paper.decision === 'include') };
  }).filter(item => item.selected || item.matches.length).sort((a, b) => b.priority - a.priority).slice(0, 3);
}

export function ManuscriptGuide({ id, title, hint, project, setup, insert, research, keywords, applyKeywords, close, tutorial, recommend, writeIndependently }: {
  id: WritingSectionId; title: string; hint: string; project: Project; setup?: ManuscriptSetup;
  insert: (text: string) => void; research: (tool: 'sources' | 'evidence' | 'search') => void;
  keywords: string[]; applyKeywords: (text: string) => void; close: () => void; tutorial: () => void;
  recommend: (paper: Paper) => void;
  writeIndependently?: () => void;
}) {
  const blocks = guidanceFor(id, title, project, setup);
  const [selected, setSelected] = useState(0);
  const [example, setExample] = useState<string>();
  const [label, question] = blocks[selected] ?? blocks[0];
  const examples = relevantSources(project, title, setup);
  const sample = id === 'introduction' && label === 'Background'
    ? '[Describe the setting and who it affects]. [Summarize one finding from a source you checked].'
    : id === 'introduction' && label === 'Research gap'
      ? '[Compare what the papers establish]. [State what your search leaves unresolved]. [Explain how your question addresses that uncertainty].'
    : id === 'methods' && label === 'Design' && (setup?.kind === 'Research proposal' || setup?.readiness === 'Planning')
      ? '[Describe the proposed design and selection criteria]. [State the planned analysis and review requirements].'
      : '[Write in your own words. ' + question + ']';
  const focusTerms: Record<string, string> = {
    Background: 'background review', Problem: 'research problem', 'Existing evidence': 'comparative studies',
    'Research gap': 'limitations', Objectives: 'research objectives', 'Planned analysis': 'study methods',
    'Search and eligibility': 'systematic review methods', 'Recorded findings': 'findings', Interpretation: 'discussion',
  };
  const focusTerm = focusTerms[label];
  const suggestedQuery = focusTerm && keywords[0] ? (keywords[0] + ' ' + focusTerm).slice(0, 300) : (keywords[1] ?? keywords[0] ?? '');
  const suggestions = [...new Set([suggestedQuery, ...keywords].filter(Boolean))];
  const materials = setup?.materials;
  const contextGroups = materials ? manuscriptMaterials(project).map(group => ({
    ...group, entries: group.entries.filter(item => materials[group.key].includes(item.id)),
  })).filter(group => group.entries.length) : [];
  return <section className="panel" aria-label="Section writing guide">
    <h3><Sparkles size={17} aria-hidden="true" /> Writing Mentor</h3>
    <p>{hint}</p>
    {(project.question || project.questionDraft) && <p className="muted">Research question · {project.question || project.questionDraft}</p>}
    {contextGroups.length > 0 && <details><summary>Review your selected writing materials</summary>
      {contextGroups.map(group => <div key={group.key}><h4>{group.title}</h4>
        <ul>{group.entries.map(item => <li key={item.id}>{item.label}</li>)}</ul></div>)}
    </details>}
    {setup?.objective && <p className="muted">Current objective · {setup.objective}</p>}
    {id === 'methods' && (project.design || project.sampling || project.instruments || project.ethics) && <details>
      <summary>Read your recorded study plan</summary>
      {[['Design', project.design], ['Sampling', project.sampling], ['Instruments', project.instruments], ['Ethics', project.ethics]]
        .filter(([, value]) => value.trim()).map(([name, value]) => <p key={name}><strong>{name}.</strong> {value}</p>)}
    </details>}
    {id === 'results' && (project.analysisRecord.trim() ? <details><summary>Read your analysis record</summary><p>{project.analysisRecord}</p>
      <button type="button" className="button secondary small" onClick={() => insert(project.analysisRecord)}>Insert recorded analysis</button></details>
      : <p className="muted">Add actual results when your analysis is available.</p>)}
    <div className="button-row manuscript-blocks">{blocks.map(([name], index) => <button key={name} type="button" className="button secondary small" aria-pressed={selected === index} onClick={() => {setSelected(index); setExample(undefined);}}>{name}</button>)}</div>
    <p><strong>{label}</strong><br />{question}</p>
    {suggestedQuery && <button type="button" className="button small" onClick={() => applyKeywords(suggestedQuery)}>
      <Search size={15} aria-hidden="true" />Find relevant examples
    </button>}
    <label className="field"><span>Editable instructional example</span><textarea rows={3} value={example ?? sample} onChange={event => setExample(event.target.value)} /></label>
    <div className="button-row">
      <button type="button" className="button secondary small" disabled={example === ''} onClick={() => insert(example ?? sample)}>Insert prompt</button>
      {selected + 1 < blocks.length && <button type="button" className="text-button" onClick={() => {setSelected(selected + 1); setExample(undefined);}}>Next block <ChevronRight size={16} aria-hidden="true" /></button>}
    </div>
    <div className="button-row">
      <button type="button" className="text-button" onClick={() => research(id === 'introduction' ? 'search' : 'evidence')}>{id === 'introduction' ? 'Find background papers' : 'Review recorded evidence'}</button>
      <button type="button" className="text-button" onClick={() => research('sources')}>Open saved sources</button>
    </div>
    {suggestions.length > 1 && <div className="manuscript-guide-keywords">
      <h4>Other search keywords</h4>
      <p className="muted">Review the keywords before sending a search. Find papers with a similar question or approach.</p>
      {suggestions.filter(keyword => keyword !== suggestedQuery).map(keyword => <button type="button" className="button secondary small" key={keyword} onClick={() => applyKeywords(keyword)}><Search size={15} aria-hidden="true" />{keyword}</button>)}
    </div>}
    {examples.length > 0 && <div className="manuscript-guide-keywords"><h4>Related saved papers</h4>
      {examples.map(({ paper, matches, selected }, i) => <article key={paper.id + ':' + i}>
        <button type="button" className="text-button" aria-haspopup="dialog" onClick={() => recommend(paper)}><BookOpen size={15} aria-hidden="true" />{paper.title}</button>
        <p className="muted">{selected ? 'Selected for this manuscript' : 'Matches ' + matches.slice(0, 3).join(', ')} · {paper.oa ? 'Open-access record' : 'Check access'} · {paper.abstract ? 'Abstract available' : 'Metadata available'}</p>
      </article>)}
    </div>}
    <ContextGuide stage="writing" label="Before sharing your manuscript" />
    <div className="button-row">
      <button type="button" className="button secondary small" onClick={tutorial}>Show writing walkthrough</button>
      <button type="button" className="text-button" onClick={close}>Skip guidance and write</button>
      {writeIndependently && <button type="button" className="text-button" onClick={writeIndependently}>Write independently</button>}
    </div>
  </section>;
}
