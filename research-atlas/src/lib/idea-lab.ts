import { z } from 'zod';
import { disciplines } from './content';
import { freshJourney } from './atlas-journey';

export const ideaKey = 'atlas-idea-lab-v1';
export const ideaSteps = ['Interest', 'Topic', 'Purpose', 'Context', 'Direction', 'Review'] as const;
export const subjects = [...disciplines, { name: 'Education', domains: ['Student motivation', 'Learning technologies', 'Teaching methods', 'Academic habits', 'Educational accessibility'] }];
const extraTopics: Record<string, string[]> = {
  'Business & management': ['Consumer behavior', 'Financial technology', 'Employee motivation'],
  'Computing & engineering': ['AI in education', 'Accessible interfaces', 'Software maintenance'],
  'Environment & life sciences': ['Urban biodiversity', 'Sustainable agriculture', 'Air quality'],
  'Social sciences & humanities': ['Student wellbeing', 'Community participation', 'Online communities'],
  'Law & governance': ['Data protection', 'Access to justice', 'Public procurement'],
  'Health & pharmacy': ['Medication safety', 'Access to care', 'Health literacy'],
  Education: ['Assessment feedback', 'Inclusive teaching', 'Peer learning'],
};

export const intents = {
  experience: { label: 'Understand an experience', detail: 'Explore how people describe something.', purpose: 'interpret', goal: 'Explore experiences' },
  why: { label: 'Explore why it happens', detail: 'Look at possible explanations.', purpose: 'explore', goal: 'Understand a problem' },
  compare: { label: 'Compare two things', detail: 'Look for differences between alternatives.', purpose: 'explore', goal: 'Compare alternatives' },
  relate: { label: 'Look for a relationship', detail: 'Check what changes together.', purpose: 'explore', goal: 'Identify related factors' },
  describe: { label: 'Describe a pattern', detail: 'Find out what is happening.', purpose: 'describe', goal: 'Understand a problem' },
  improve: { label: 'Improve something', detail: 'Consider what could work better.', purpose: 'design', goal: 'Evaluate a system' },
  review: { label: 'Review existing research', detail: 'Bring together what papers say.', purpose: 'synthesize', goal: 'Review existing research' },
  unsure: { label: 'I’m still exploring', detail: 'Keep the question open while you read.', purpose: 'explore', goal: 'Still exploring' },
} as const;

const draftSchema = z.object({
  step: z.enum(ideaSteps), subject: z.string().max(120), topic: z.string().max(150),
  intent: z.enum(['experience', 'why', 'compare', 'relate', 'describe', 'improve', 'review', 'unsure']),
  context: z.string().max(150), direction: z.number().int().min(0).max(5),
  title: z.string().max(200), question: z.string().max(500),
  guidance: z.enum(['', 'close', 'occasional', 'independent']),
});
export type IdeaDraft = z.infer<typeof draftSchema>;

export function freshIdea(): IdeaDraft {
  return { step: 'Interest', subject: '', topic: '', intent: 'unsure', context: '', direction: 0, title: '', question: '', guidance: '' };
}

export function readIdea() {
  try {
    const result = draftSchema.safeParse(JSON.parse(localStorage.getItem(ideaKey) ?? 'null'));
    return result.success ? result.data : undefined;
  } catch { return undefined; }
}

export function topicOptions(subject: string) {
  const core = subjects.find(field => field.name === subject)?.domains ?? [];
  return [...new Set([...core, ...(extraTopics[subject] ?? []), ...(!core.length ? ['Technology use', 'Student wellbeing', 'Environmental change', 'Public services', ...subjects.flatMap(field => field.domains)] : [])])];
}

export function contextOptions(draft: IdeaDraft) {
  if (draft.intent === 'review') return ['Recent research papers', 'Published reviews', 'Reports and working papers'];
  if (draft.intent === 'experience') return ['Students', 'Practitioners', 'Published first-person accounts'];
  if (draft.subject === 'Computing & engineering' || draft.intent === 'improve') return ['Existing tools', 'Public datasets', 'Published case studies'];
  if (draft.subject === 'Law & governance') return ['Published policies', 'Public records', 'Published case studies'];
  return ['Public datasets', 'Published case studies', 'A defined time period'];
}

export function ideaDirections(draft: IdeaDraft) {
  const topic = draft.topic.trim() || 'the selected topic';
  const scope = draft.context.trim() ? ` (scope: ${draft.context.trim()})` : '';
  const choices: Record<IdeaDraft['intent'], [string, string][]> = {
    experience: [['Everyday experiences', 'How do people describe their experiences with'], ['Barriers and support', 'What barriers and sources of support do people report in relation to'], ['Different perspectives', 'What different perspectives do people share about']],
    why: [['Possible explanations', 'What might explain differences in'], ['Conditions and barriers', 'What conditions are associated with barriers around'], ['Open explanations', 'What competing explanations have been proposed for']],
    compare: [['Compare approaches', 'How do available approaches differ for'], ['Compare settings', 'How does the available evidence vary across settings for'], ['Compare over time', 'What differences over time can be documented for']],
    relate: [['Factors that vary together', 'Which factors appear to vary alongside'], ['Strength of relationships', 'How consistent are the reported relationships around'], ['Alternative explanations', 'Which other factors might explain relationships observed in']],
    describe: [['Common patterns', 'What recurring patterns can be described in'], ['Variation', 'Where does the greatest variation appear in'], ['Change over time', 'What changes over time can be described for']],
    improve: [['Practical improvements', 'What changes could be evaluated to improve outcomes for'], ['Trade-offs', 'What trade-offs should guide possible improvements in'], ['Review current practice', 'What limitations in current practice could guide improvements in']],
    review: [['Map the evidence', 'What kinds of evidence have researchers published about'], ['Compare findings', 'Where do published studies agree or disagree on'], ['Check existing approaches', 'How do published studies investigate']],
    unsure: [['Explore the evidence', 'What is already known about'], ['Narrow the scope', 'What is one aspect researchers could investigate further within'], ['Compare interpretations', 'How do existing sources interpret']],
  };
  return [...choices[draft.intent], ['Define the problem', 'How have sources defined the central problem in'],
    ['Check what can be measured', 'What evidence could be used to investigate'],
    ['Look for uncertainty', 'What remains uncertain in the available evidence about']]
    .map(([label, question]) => ({ label, title: `${label} in ${topic}`.slice(0, 200), question: `${question} ${topic}${scope}?` }));
}

export function ideaSummary(draft: IdeaDraft) {
  const direction = ideaDirections(draft)[draft.direction];
  return { title: draft.title.trim() || direction.title, question: draft.question.trim() || direction.question };
}

export function ideaJourney(draft: IdeaDraft) {
  const summary = ideaSummary(draft);
  return {
    ...freshJourney(), step: 'papers', answers: {
      interest: draft.subject ? [draft.subject] : [], topic: [draft.topic.trim()], goal: [intents[draft.intent].goal],
      context: draft.context ? [draft.context] : [], title: [summary.title], question: [summary.question],
    },
  };
}
