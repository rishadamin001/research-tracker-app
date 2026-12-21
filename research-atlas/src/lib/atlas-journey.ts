import { disciplines } from './content';
import { beginnerPaperKey, beginnerSessionKey, parseBeginnerStarter } from './beginner-exploration';
import { projectSchema, type Paper, type Project } from './model';
import { libraryPaper } from './atlas-library';

export const journeyKey = 'atlas-journey-v1';
export const stages = ['Interest', 'Purpose', 'Literature', 'Direction', 'Plan'] as const;
type Choice = { value: string; detail: string; icon?: string };
type Question = {
  id: string; stage: number; title: string; detail: string; choices?: Choice[];
  multiple?: boolean; custom?: boolean; help?: string; example?: string;
  dependsOn?: string[]; when?: (answers: Answers) => boolean;
};
type Answers = Record<string, string[]>;
export type JourneyDraft = {
  paperQuery?: string; step: string; answers: Answers; papers: Paper[]; searches: Project['searches']; transferId: string;
  firstPaperHandled?: boolean;
};
const choice = (value: string, detail = '', icon?: string): Choice => ({ value, detail, icon });
const objective = [
  choice('Understand a problem', 'Describe what is happening. For example, map barriers to course access.', 'compass'),
  choice('Explore experiences', 'Hear how people describe an experience, such as a first semester.', 'people'),
  choice('Identify related factors', 'Explore what moves together, such as commute time and attendance.', 'network'),
  choice('Compare alternatives', 'Compare options, such as two ways to deliver feedback.', 'compare'),
  choice('Build a solution', 'Develop something people could try, such as an accessible prototype.', 'build'),
  choice('Evaluate a system', 'Decide how to assess a tool or programme already in use.', 'check'),
  choice('Review existing research', 'Bring together what papers say about a defined problem.', 'book'),
  choice('Investigate an open question', 'Examine an uncertainty you found in earlier research.', 'search'),
  choice('Still exploring', 'Keep several directions open while you read.', 'spark'),
];
const directions = {
  people: { goals: ['Explore experiences'], choices: ['Interviews', 'Observation', 'Existing accounts'], advice: 'Interviews can surface reported experiences. Observation can complement them where access and consent allow.' },
  compare: { goals: ['Identify related factors', 'Compare alternatives'], choices: ['Existing dataset', 'Matched comparisons', 'New measurements'], advice: 'Define what will be compared, how you will measure it and which other factors might explain a difference.' },
  build: { goals: ['Build a solution', 'Evaluate a system'], choices: ['Prototype testing', 'Benchmark comparison', 'User feedback'], advice: 'Choose a clear baseline and practical success criteria before evaluating a tool.' },
  review: { goals: ['Review existing research'], choices: ['Map the literature', 'Focused review', 'Compare review protocols'], advice: 'Define which sources count and record the databases, dates and inclusion rules you use.' },
};
const areaIcons = ['business', 'compute', 'leaf', 'people', 'law', 'health'];
export const answer = (answers: Answers, id: string) => answers[id]?.join(', ') ?? '';
export const interest = (answers: Answers) => answer(answers, 'topic') || (answers.interest ?? []).find(value => value !== 'I’m not sure yet') || '';
const branch = (id: keyof typeof directions) => (answers: Answers) => directions[id].goals.includes(answer(answers, 'goal'));
const path = (answers: Answers) => (Object.keys(directions) as (keyof typeof directions)[]).find(id => branch(id)(answers));
const individual = (id: string, when: Question['when'], title: string, detail: string, choices: string[], example: string): Question =>
  ({ id, stage: 3, title, detail, choices: choices.map(value => choice(value)), when, custom: true, dependsOn: ['goal'], example });

export function journeyQuestions(answers: Answers): Question[] {
  const topics = disciplines.filter(field => answers.interest?.includes(field.name)).flatMap(field => field.domains);
  const shared = [
    individual('people', branch('people'), 'Whose experience could you explore?', 'Pick a group you could learn from.', ['Students', 'Workers', 'Community members'], 'First-year commuters at one campus.'),
    individual('access', branch('people'), 'How might you hear from them?', directions.people.advice, directions.people.choices, 'Check recruitment, consent and ethics approval before contacting participants.'),
    individual('comparison', branch('compare'), 'What would you compare or measure?', 'Choose a group, outcome, or unit you can define consistently.', ['Two groups', 'Change over time', 'Two measurable factors'], 'Compare waiting times across two settings, and record other factors that could affect them.'),
    individual('measurement', branch('compare'), 'What data could you use?', directions.compare.advice, directions.compare.choices, 'Check the same measures are available for every group. A relationship alone cannot establish a cause.'),
    individual('users', branch('build'), 'Who would use the solution?', 'Start with a group and one problem they face.', ['Learners', 'Staff or practitioners', 'Members of the public'], 'A less time-consuming way for librarians to check returned books.'),
    individual('evaluation', branch('build'), 'How could you tell if it helps?', directions.build.advice, directions.build.choices, 'Compare the new workflow with the existing one using time, error rate, or ease-of-use measures.'),
    individual('coverage', branch('review'), 'Which studies would count?', 'Think about subject, dates, publication types and which databases you can access.', ['Recent peer-reviewed studies', 'Research from a defined setting', 'Studies using comparable methods'], 'Peer-reviewed articles from 2020 onward covering one population.'),
    individual('review', branch('review'), 'How will you bring papers together?', directions.review.advice, directions.review.choices, 'Start with a mapping review if you need to see what kinds of evidence exist.'),
    individual('angle', a => !path(a), 'Which direction would you like to keep open?', 'Explore possibilities while you get familiar with your topic.', ['Describe what happens', 'Compare ideas in the literature', 'Look at a specific setting'], 'Save a broad question and refine it after reading abstracts and methods.'),
    { id: 'context', stage: 3, title: 'Where would your research take place?', detail: 'A place, time period, or source collection can make your idea easier to investigate.', choices: ['One institution', 'A local community', 'Published records'].map(value => choice(value)), custom: true },
    { id: 'resources', stage: 3, title: 'What can you work with?', detail: 'Choose resources you could realistically access.', choices: ['Library databases', 'Public data', 'Supervisor support', 'Access to a study setting'].map(value => choice(value)), multiple: true, custom: true, help: 'Check permissions, time, skills and ethics before committing to an approach.' },
  ];
  return [
    { id: 'interest', stage: 0, title: 'What are you curious about?', detail: 'Choose the areas you’d like to explore.', multiple: true, custom: true,
      choices: [...disciplines.map((field, index) => choice(field.name, field.domains.slice(0, 3).join(' · '), areaIcons[index])), choice('Interdisciplinary research', 'Connect ideas from different fields.', 'network'), choice('I’m not sure yet', 'Start with a broad view.', 'spark')] },
    { id: 'topic', stage: 0, title: 'What would you like to look at more closely?', detail: 'Pick a starting topic or use your own words.', choices: (topics.length ? [...new Set(topics)] : ['Student wellbeing', 'Technology use', 'Environmental change']).map(value => choice(value)), custom: true, dependsOn: ['interest'] },
    { id: 'goal', stage: 1, title: 'What would you like to discover or accomplish?', detail: 'Choose what you want to get out of this project.', choices: objective, custom: true },
    { id: 'papers', stage: 2, title: 'Find your first research papers', detail: 'Research papers help you discover what other researchers have already studied.' },
    ...shared.filter(question => !('when' in question) || question.when?.(answers)),
    { id: 'plan', stage: 4, title: 'Shape your research plan', detail: 'Edit what you’d like to take into your workspace.' },
  ];
}

export function reviseJourney(draft: JourneyDraft, id: string, values: string[]): JourneyDraft {
  const previous = draft.answers[id] ?? [];
  if (previous.join('\0') === values.join('\0')) return draft;
  const answers = { ...draft.answers, [id]: values };
  const changed = new Set([id]);
  for (const question of journeyQuestions(draft.answers)) {
    if (question.dependsOn?.some(dependency => changed.has(dependency))) {
      changed.add(question.id);
      delete answers[question.id];
    }
  }
  if (['interest', 'topic', 'goal', 'context'].some(key => changed.has(key))) delete answers.suggestion;
  return { ...draft, answers, ...((changed.has('interest')||changed.has('topic')) && {paperQuery:undefined}) };
}

export function questionDirections(answers: Answers) {
  const topic = interest(answers) || 'this topic';
  const context = answer(answers, 'context');
  const scope = context ? ' in ' + context : '';
  const open = 'What is known about ' + topic + scope + ', and what remains uncertain?';
  const selected = path(answers);
  const people = answer(answers, 'people') || 'people';
  const comparison = answer(answers, 'comparison') || 'the groups I can study';
  const users = answer(answers, 'users') || 'intended users';
  if (selected === 'people') return ['How do ' + people + ' describe their experiences of ' + topic + scope + '?', open];
  if (selected === 'compare') return ['How does ' + topic + ' differ across ' + comparison + scope + '?', open];
  if (selected === 'build') return ['How could a solution for ' + topic + ' meet the needs of ' + users + scope + '?', open];
  if (selected === 'review') return ['What findings and limitations are reported in published studies about ' + topic + scope + '?', open];
  return ['What patterns can I investigate about ' + topic + scope + '?', open];
}

export function journeySeed(draft: JourneyDraft) {
  const { answers, papers, searches } = draft;
  const topic = interest(answers);
  const selected = path(answers);
  const fields = journeyQuestions(answers).filter(question => question.stage === 3 && answer(answers, question.id));
  return {
    title: answer(answers, 'title').trim() || (topic ? 'Exploring ' + topic : 'Untitled research project'),
    discipline: answer(answers, 'interest').replace(/,? ?I’m not sure yet/g, ''),
    topic, goal: answer(answers, 'goal'), experience: 'Beginner', setting: answer(answers, 'context'),
    questionDraft: (answers.question?.length ? answer(answers, 'question') : answer(answers, 'suggestion')).trim(),
    topicIdeas: fields.map(question => question.title + '\n' + answer(answers, question.id)).join('\n\n'),
    constraints: answer(answers, 'resources'), papers, searches,
    approach: selected ? directions[selected].advice : 'Read the saved literature before choosing an approach.',
  };
}

export function journeyPaperKey(paper: Paper) { return beginnerPaperKey(paper); }

// Only called for an explicit topic search. Keep the decision after removal,
// independent of the rolling search log and of which topic is now selected.
export function firstJourneyPaper(item: Project['searches'][number], results: Paper[]) {
  const run = item.run;
  return results.find(paper => run?.resultIds?.includes(paper.id) && paper.id.trim() &&
    paper.source === run.provider && !paper.isRetracted && paper.title.trim() && paper.title !== 'Untitled work');
}

export function recordJourneySearch(draft: JourneyDraft, item: Project['searches'][number], first?: Paper): JourneyDraft {
  const searches = [...draft.searches.filter(search => search.run?.id !== item.run?.id), item].slice(-20);
  if (draft.firstPaperHandled || draft.papers.length || !first) return { ...draft, searches };
  return { ...draft, searches, firstPaperHandled: true, papers: [libraryPaper(first)] };
}

export function toggleJourneyPaper(draft: JourneyDraft, paper: Paper): JourneyDraft {
  const key = journeyPaperKey(paper);
  const remaining = draft.papers.filter(item => journeyPaperKey(item) !== key);
  const removing = remaining.length !== draft.papers.length;
  if (!removing && remaining.length >= 30) return draft;
  return { ...draft, firstPaperHandled: true, papers: removing ? remaining : [...remaining, libraryPaper(paper)] };
}

export function mergeJourneyProject(project: Project, draft: JourneyDraft): Project {
  const seed = journeySeed(draft);
  const keys = new Set(project.papers.map(journeyPaperKey));
  const papers = [...project.papers];
  for (const paper of seed.papers) {
    const key = journeyPaperKey(paper);
    if (papers.length >= 2000) break;
    if (!keys.has(key)) { keys.add(key); papers.push(paper); }
  }
  const recorded = new Set(project.searches.map(search => search.run?.id));
  const searches = [...project.searches, ...seed.searches.filter(search => !recorded.has(search.run?.id))].slice(0, 1000);
  return { ...project, papers, searches, topic: project.topic || seed.topic, goal: project.goal || seed.goal,
    setting: project.setting || seed.setting, constraints: project.constraints || seed.constraints,
    topicIdeas: project.topicIdeas || seed.topicIdeas,
    questionDraft: project.questionDraft || (project.question ? undefined : seed.questionDraft || undefined) };
}

export function freshJourney(): JourneyDraft {
  return { step: 'interest', answers: {}, papers: [], searches: [], transferId: crypto.randomUUID() };
}

export function parseJourney(raw: unknown): JourneyDraft | undefined {
  if (!raw || typeof raw !== 'object' || !('answers' in raw) || !raw.answers || typeof raw.answers !== 'object' || Array.isArray(raw.answers)) return;
  const answers: Answers = Object.fromEntries(Object.entries(raw.answers).filter(([key, values]) =>
    /^[a-z]+$/.test(key) && Array.isArray(values) && values.every(value => typeof value === 'string'))
    .map(([key, values]) => [key, values.slice(0, 12).map((value: string) => value.slice(0, ['question', 'suggestion'].includes(key) ? 2000 : 200))]));
  const choices = journeyQuestions(answers);
  const saved = projectSchema.pick({ papers: true, searches: true }).safeParse(raw);
  return {
    ...('paperQuery' in raw && typeof raw.paperQuery==='string' ? {paperQuery:raw.paperQuery.slice(0,300)} : {}),
    ...('firstPaperHandled' in raw && raw.firstPaperHandled === true && { firstPaperHandled: true }),
    answers, step: 'step' in raw && choices.some(question => question.id === raw.step) ? String(raw.step) : 'interest',
    papers: saved.success ? saved.data.papers.slice(0, 30) : [], searches: saved.success ? saved.data.searches.slice(-20) : [],
    transferId: 'transferId' in raw && typeof raw.transferId === 'string' && /^[a-f0-9-]{36}$/.test(raw.transferId) ? raw.transferId : crypto.randomUUID(),
  };
}

export function readJourney(): JourneyDraft {
  try {
    const saved = parseJourney(JSON.parse(localStorage.getItem(journeyKey) ?? 'null'));
    if (saved) return saved;
    const legacy = parseBeginnerStarter(JSON.parse(sessionStorage.getItem(beginnerSessionKey) ?? 'null'));
    const draft = freshJourney();
    if (legacy.interest.trim()) {
      draft.answers = { topic: [legacy.interest], ...(legacy.discipline ? { interest: [legacy.discipline] } : {}),
        ...(legacy.context ? { context: [legacy.context] } : {}), ...(legacy.title ? { title: [legacy.title] } : {}),
        ...(legacy.questionDraft ? { question: [legacy.questionDraft] } : {}) };
      draft.step = 'topic';
    }
    return draft;
  } catch { return freshJourney(); }
}

export function hasJourneyDraft() {
  const draft = readJourney();
  return draft.step !== 'interest' || Object.values(draft.answers).some(values => values.some(value => value.trim())) || draft.papers.length > 0;
}
