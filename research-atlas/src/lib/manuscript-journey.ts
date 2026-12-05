import type { Project } from './model';
import { currentWritingStudio, writingSections, type ManuscriptOutline, type ManuscriptSetup } from './writing-studio';

export const manuscriptObjectives: Partial<Record<ManuscriptSetup['kind'], readonly string[]>> = {
  'Quantitative research': ['Investigate relationships', 'Compare groups', 'Measure a phenomenon', 'Estimate an effect', 'Predict an outcome'],
  'Qualitative research': ['Understand experiences', 'Explore perceptions', 'Investigate processes', 'Develop themes'],
  'Mixed-methods research': ['Explain quantitative findings', 'Compare both kinds of evidence', 'Develop a later measure'],
  'Literature review': ['Compare findings', 'Organize themes', 'Explore disagreements', 'Investigate a possible gap'],
  'Systematic review': ['Synthesize findings', 'Compare eligible studies', 'Document gaps in the evidence'],
  'Conceptual paper': ['Develop a framework', 'Connect theories', 'Clarify a concept'],
  'Case study': ['Describe a bounded case', 'Compare cases', 'Explain a process'],
  'Technical research': ['Develop a solution', 'Compare architectures', 'Evaluate an algorithm', 'Design and test a prototype'],
  'Research proposal': ['Assess feasibility', 'Design a study', 'Plan a literature review'],
  Thesis: ['Develop a research argument', 'Document an original study', 'Synthesize existing research'],
};

const approachSections: Partial<Record<ManuscriptSetup['kind'], readonly string[]>> = {
  'Quantitative research': ['Variables and measures', 'Declarations'],
  'Qualitative research': ['Research context', 'Reflexivity'],
  'Mixed-methods research': ['Integration of findings'],
  'Literature review': ['Research gaps and disagreements'],
  'Systematic review': ['Eligibility criteria', 'Study selection', 'Data extraction'],
  'Conceptual paper': ['Theoretical background'],
  'Research proposal': ['Objectives', 'Feasibility and ethics', 'Timeline'],
  'Case study': ['Case context'],
  'Technical research': ['System design', 'Evaluation plan'],
  Thesis: ['Literature review', 'Appendices'],
};

const objectiveSections: Record<string, string> = {
  'Investigate relationships': 'Variables and proposed relationships', 'Compare groups': 'Comparison groups and baseline',
  'Measure a phenomenon': 'Measurement and validity', 'Estimate an effect': 'Effect estimates and uncertainty',
  'Predict an outcome': 'Prediction and validation', 'Understand experiences': 'Participant perspectives',
  'Explore perceptions': 'Patterns in perceptions', 'Investigate processes': 'Process and context', 'Develop themes': 'Coding and themes',
  'Organize themes': 'Synthesis by theme', 'Compare findings': 'Comparison of findings', 'Explore disagreements': 'Conflicting findings',
  'Investigate a possible gap': 'Scope and candidate gap', 'Develop a solution': 'Solution requirements',
  'Compare architectures': 'Architecture trade-offs', 'Evaluate an algorithm': 'Benchmarks and evaluation metrics',
  'Design and test a prototype': 'Prototype and test plan',
};

export function proposeManuscriptOutline(project: Project, setup: ManuscriptSetup): ManuscriptOutline {
  const studio = currentWritingStudio(project);
  const existing = studio.outline;
  const outline = existing ?? writingSections(project).map(({ id, title }) => ({ id, title }));
  const labels: Record<string, string> = setup.kind === 'Research proposal'
    ? { introduction: 'Background and research question', methods: 'Proposed methodology', results: 'Planned analysis', discussion: 'Anticipated constraints' }
    : setup.kind === 'Qualitative research' ? { methods: 'Qualitative methods', results: 'Findings and themes' }
    : setup.kind === 'Literature review' ? { methods: 'Review approach', results: 'Thematic synthesis' }
    : setup.kind === 'Systematic review' ? { methods: 'Search methods', results: 'Review results' } : {};
  const base = existing ?? outline.map(item => ({ ...item, title: labels[item.id] ?? item.title }));
  const mainChoice = setup.objective && objectiveSections[setup.objective];
  const additions = [...new Set([
    ...(existing && studio.setup?.kind === setup.kind ? [] : approachSections[setup.kind] ?? []),
    ...(mainChoice ? [mainChoice] : []),
    ...(setup.output === 'Thesis' ? ['Appendices'] : []),
  ])].filter(title => !base.some(item => item.title.toLocaleLowerCase() === title.toLocaleLowerCase()));
  const extras = additions.slice(0, 30 - base.length).map(title => ({ id: `custom-${crypto.randomUUID()}` as const, title }));
  return existing ? [...existing, ...extras] : [...base.slice(0, 2), ...extras, ...base.slice(2)];
}
