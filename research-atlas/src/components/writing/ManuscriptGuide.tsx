import { BookOpen, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import type { Paper, Project } from '@/lib/model';
import type { ManuscriptSetup, WritingSectionId } from '@/lib/writing-studio';
import { ContextGuide } from '@/components/planning/ContextGuide';

const prompts: Record<string, [string, string][]> = {
  abstract: [['Purpose', 'Summarize the question and why it matters.'], ['Approach', 'Describe what you actually did.'], ['Outcome', 'Report the main result and limit after drafting the manuscript.']],
  introduction: [['Background', 'Name the setting and explain what is already known.'], ['Problem', 'Explain the problem and who or what it affects.'], ['Existing evidence', 'Compare the studies behind your starting point.'], ['Research gap', 'Explain what remains uncertain in the sources you reviewed.'], ['Objectives', 'State the question and what the project aims to establish.']],
  methods: [['Design', 'Describe your study design or review approach.'], ['Setting and evidence', 'Describe who or what you studied and how you selected it.'], ['Analysis and ethics', 'State the procedures, analysis and relevant ethical decisions.']],
  results: [['Recorded findings', 'Report findings you have recorded, with their scope and uncertainty.'], ['Organization', 'Order the evidence by question or theme. Save interpretation for the discussion.']],
  discussion: [['Interpretation', 'Explain how the finding addresses the research question.'], ['Comparison', 'Compare it with earlier evidence and consider alternative explanations.'], ['Limits', 'State what the design or evidence leaves unresolved.']],
  conclusion: [['Answer', 'Return to the question and summarize the supported answer.'], ['Next work', 'Name a plausible next step that follows from the limitations.']],
};

export function ManuscriptGuide({ id, title, hint, project, setup, insert, research, keywords, applyKeywords, close, tutorial, recommend, writeIndependently }: {
  id: WritingSectionId; title: string; hint: string; project: Project; setup?: ManuscriptSetup;
  insert: (text: string) => void; research: (tool: 'sources' | 'evidence' | 'search') => void;
  keywords: string[]; applyKeywords: (text: string) => void; close: () => void; tutorial: () => void;
  recommend: (paper: Paper) => void;
  writeIndependently?: () => void;
}) {
  const blocks = prompts[id] ?? [['Purpose', 'Explain how this section contributes to the research question.']];
  const [selected, setSelected] = useState(0);
  const [example, setExample] = useState<string>();
  const [label, question] = blocks[selected] ?? blocks[0];
  const examplePaper = project.papers.find(paper => paper.decision === 'include' && !paper.isRetracted && (paper.doi || paper.url));
  const sample = id === 'introduction'
    ? '[Describe your research setting]. [Compare two recorded sources]. [State what remains uncertain and your objective].'
    : id === 'methods' && (setup?.kind === 'Research proposal' || setup?.readiness === 'Planning')
      ? '[Describe the proposed design and selection criteria]. [State the planned analysis and review requirements].'
      : `[${question}]`;
  return <section className="panel" aria-label="Section writing guide">
    <h3><BookOpen size={17} aria-hidden="true" /> {title} guide</h3>
    <p>{hint}</p>
    {id === 'methods' && project.design && <p><strong>Recorded study plan</strong><br />{project.design}</p>}
    {id === 'results' && <p><strong>Analysis record</strong><br />{project.analysisRecord || 'Add actual results when your analysis is available.'}</p>}
    <p className="muted">{setup?.kind ?? project.discipline} · Instructional example</p>
    <div className="button-row manuscript-blocks">{blocks.map(([name], index) => <button key={name} type="button" className="button secondary small" aria-pressed={selected === index} onClick={() => {setSelected(index); setExample(undefined);}}>{name}</button>)}</div>
    <p><strong>{label}</strong><br />{question}</p>
    <label className="field"><span>Editable example outline</span><textarea rows={3} value={example ?? sample} onChange={event => setExample(event.target.value)} /></label>
    <div className="button-row">
      <button type="button" className="button secondary small" disabled={example === ''} onClick={() => insert(example ?? sample)}>Insert prompt</button>
      {selected + 1 < blocks.length && <button type="button" className="text-button" onClick={() => {setSelected(selected + 1); setExample(undefined);}}>Next block <ChevronRight size={16} aria-hidden="true" /></button>}
    </div>
    <div className="button-row">
      <button type="button" className="text-button" onClick={() => research(id === 'introduction' ? 'search' : 'evidence')}>{id === 'introduction' ? 'Find background papers' : 'Review recorded evidence'}</button>
      <button type="button" className="text-button" onClick={() => research('sources')}>Open saved sources</button>
    </div>
    {keywords.length > 0 && <div className="manuscript-guide-keywords">
      <h4>Suggested search terms</h4>
      {keywords.map(keyword => <button type="button" className="button secondary small" key={keyword} onClick={() => applyKeywords(keyword)}>{keyword}</button>)}
    </div>}
    {examplePaper && <div className="manuscript-guide-keywords"><h4>Read an example from your sources</h4>
      <button type="button" className="text-button" aria-haspopup="dialog" onClick={() => recommend(examplePaper)}>{examplePaper.title}</button>
    </div>}
    <ContextGuide stage="writing" label="Before sharing your manuscript" />
    <div className="button-row">
      <button type="button" className="button secondary small" onClick={tutorial}>Show writing walkthrough</button>
      <button type="button" className="text-button" onClick={close}>Skip guidance and write</button>
      {writeIndependently && <button type="button" className="text-button" onClick={writeIndependently}>Write independently</button>}
    </div>
  </section>;
}
