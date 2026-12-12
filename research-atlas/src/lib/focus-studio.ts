import { z } from 'zod';
import { disciplines } from './content';
import { nextDeadline, type Conference } from './conferences';
import type { Project } from './model';
import type { Preferences } from './preferences';
import { manuscriptStyles } from './writing-studio';

export const goals = {
  'paper-search': 'Discover literature', screen: 'Review literature', methods: 'Design a study',
  extract: 'Record evidence', data: 'Analyze data', writing: 'Write a manuscript',
  publication: 'Publish research', conferences: 'Discover conferences',
} as const;
export const accents = ['Automatic','Atlas blue','Emerald','Indigo','Gold','Teal','Forest','Purple','Burgundy','Terracotta'] as const;
type Field = NonNullable<Conference['disciplines']>[number];
const profiles = new Map<string, {accent: typeof accents[number]; fields: Field[]; tools: (keyof typeof goals)[]}>([
  ['Business & management', {accent:'Emerald', fields:['Business and management','Economics and finance'], tools:['extract','methods','writing']}],
  ['Computing & engineering', {accent:'Indigo', fields:['Computer science and information technology','Engineering and technology'], tools:['paper-search','writing','conferences']}],
  ['Environment & life sciences', {accent:'Forest', fields:['Environmental sciences','Natural sciences'], tools:['methods','data','extract']}],
  ['Social sciences & humanities', {accent:'Purple', fields:['Social sciences','Humanities and arts','Education'], tools:['screen','extract','writing']}],
  ['Law & governance', {accent:'Burgundy', fields:['Law'], tools:['screen','extract','publication']}],
  ['Health & pharmacy', {accent:'Teal', fields:['Medicine and health sciences'], tools:['screen','extract','methods']}],
]);

export const focusSchema = z.object({
  version: z.literal(1),
  setup: z.enum(['saved','skipped']),
  disciplines: z.array(z.string().refine(value => disciplines.some(item => item.name === value))).max(disciplines.length),
  interests: z.array(z.string().trim().min(1).max(65)).max(12),
  goals: z.array(z.enum(Object.keys(goals) as (keyof typeof goals)[])).max(8),
  accent: z.enum(accents),
  region: z.enum(['any','bangladesh','international']),
  format: z.enum(['any','physical','hybrid','online']),
  recommendations: z.boolean(),
  institution: z.string().trim().max(150),
  openAccess: z.boolean(),
  citation: z.enum(manuscriptStyles),
});
export type FocusProfile = z.infer<typeof focusSchema>;
export const emptyFocus: FocusProfile = {
  version: 1, setup:'skipped', disciplines:[], interests:[], goals:[], accent:'Automatic',
  region:'any', format:'any', recommendations:true, institution:'', openAccess:false, citation:'draft',
};

export function workspacePolicy(prefs: Preferences) {
  const guided = prefs.interfaceMode !== 'expert';
  return {
    focus: !guided, guided, walkthroughs: guided, automaticTours: guided && prefs.autoTours !== false,
    contextual: guided && prefs.contextHelp !== false, compact: prefs.compactResults ?? !guided,
  };
}

export function focusDefaults(profile: FocusProfile, project?: Project) {
  const discipline = project?.discipline || profile.disciplines[0];
  const defaults = profiles.get(discipline);
  const accent = profile.accent === 'Automatic' ? defaults?.accent ?? 'Atlas blue' : profile.accent;
  const tools = [...new Set([...profile.goals, ...defaults?.tools ?? []])];
  return {accent, tools};
}

export function relevantEvents(events: Conference[], today: string, profile: FocusProfile, project?: Project) {
  if (!profile.recommendations) return [];
  const subjects = project?.discipline ? [project.discipline] : profile.disciplines;
  const fields = new Set(subjects.flatMap(subject => profiles.get(subject)?.fields ?? []));
  const terms = [project?.domain, project?.topic].filter((term): term is string => !!term?.trim());
  const words = new Set([project?.topic,project?.question,project?.title].join(' ').toLowerCase()
    .match(/[\p{L}\p{N}]{5,}/gu)?.filter(word => !/^(study|project|research|about|which|their|where|using|among|effects|impact|analysis|synthetic)$/.test(word)));
  return events.flatMap(event => {
    if (event.end < today || event.status === 'cancelled' || event.status === 'postponed') return [];
    const text = [event.title,event.field,...event.topics ?? []].join(' ').toLowerCase();
    const match = terms.find(term => text.includes(term.toLowerCase())) ||
      text.match(/[\p{L}\p{N}]{5,}/gu)?.find(word => words.has(word));
    const field = event.disciplines?.find(item => fields.has(item));
    const interest = profile.interests.find(term => text.includes(term.toLowerCase()));
    if (!match && !field && (!interest || (project?.discipline && fields.size))) return [];
    const deadline = nextDeadline(event,today,true);
    const organizer = !event.provenance || event.provenance === 'organizer';
    const score = (match ? 12 : 0) + (interest ? 8 : 0) + (field ? 6 : 0) + (event.region === profile.region ? 5 : 0) +
      (event.format === profile.format ? 3 : 0) + (deadline ? 2 : 0) + (organizer ? 4 : event.provenance === 'society calendar' ? 1 : 0);
    return [{event, deadline, organizer, reason: match || interest || field, score}];
  }).sort((a,b) => b.score - a.score || a.event.start.localeCompare(b.event.start));
}
