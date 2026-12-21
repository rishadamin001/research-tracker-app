import { z } from 'zod';
import type { Paper, Project } from './model';
import type { BudgetEvidence, BudgetLine } from './budget-model';
import { readSearchQuota } from './search-provenance';

export const costViews = ['Similar studies', 'Funded research projects', 'Cost sources'] as const;
export type CostView = typeof costViews[number];

function words(...parts: (string | undefined)[]) {
  return parts.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim().slice(0, 300);
}

// Suggestions stay on the device. Only use explicit sample counts, never infer them from a line quantity.
export function costSuggestions(view: CostView, project: Project, line?: BudgetLine) {
  const topic = (project.topic.trim() || (project.title === 'Untitled research project' ? '' : project.title)).slice(0, 90);
  const method = project.design.trim().slice(0, 50) || project.studyType;
  const location = project.setting.trim().slice(0, 45);
  const sample = project.sampling.match(/\bn\s*=\s*\d{1,7}\b|\b\d{1,7}\s+(?:participants|respondents|samples|patients|households)\b/i)?.[0];
  const item = line?.name.trim().slice(0, 65);
  const context = words(topic || project.domain || project.discipline, method);
  const hints = words(context, item, line?.category, project.instruments.slice(0, 200));
  const focused = /laboratory|assay|reagent|specimen/i.test(hints) ? 'laboratory assay unit costs'
    : /survey|questionnaire|enumerator/i.test(hints) ? 'survey fieldwork enumerator costs'
    : /interview|focus group/i.test(hints) ? 'interview transcription rates'
    : words(item || project.discipline, 'data collection costs');
  if (view === 'Funded research projects') return [
    context, words(project.discipline, topic, location), words(item || topic, project.studyType, 'research'),
  ];
  if (view === 'Cost sources') return [
    words(item || context, 'unit costs', location), words(focused, location), words(method || topic, sample, 'cost analysis'),
  ];
  return [
    words(context, location), words(topic, project.studyType, sample, 'study protocol'),
    words(item || topic, 'supplementary materials', 'budget'), words(location, focused),
  ];
}

function shorten(title: string) {
  return title.length > 200 ? title.slice(0, 199).trimEnd() + '…' : title;
}

export function studySeed(paper: Paper, retrieved: string): Partial<BudgetEvidence> {
  const doi = paper.doi && paper.doi.length <= 300 && /^10\.\d{4,9}\/\S+$/i.test(paper.doi) ? paper.doi : undefined;
  const url = [paper.url, doi && 'https://doi.org/' + doi, paper.oa].find(value => {
    if (!value || value.length > 2048) return false;
    try {
      const u = new URL(value);
      return ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password;
    } catch { return false; }
  });
  return {
    title: shorten(paper.title), url: url || undefined, doi, kind: 'unknown', assessment: 'insufficient',
    unit: undefined, spec: undefined,
    retrieved, limitations: 'Related study. Check the paper and supplements for a disclosed cost.',
  };
}

const award = z.object({
  id: z.guid(), projectTitle: z.string().trim().min(1).max(3000),
  fundingOrgName: z.string().max(200).nullish(), grantCategory: z.string().max(200).nullish(),
  grantRefNumber: z.string().max(200).nullish(),
  totalGrantValue: z.number().nonnegative().max(Number.MAX_SAFE_INTEGER).nullish(),
  startDate: z.iso.datetime().nullish(), endDate: z.iso.datetime().nullish(),
});
const results = z.object({ awardList: z.array(z.object({ awardListItem: award })).max(100) });
export type UkriAward = z.infer<typeof award>;

export function parseAwards(raw: unknown) {
  const response = results.safeParse(raw);
  if (!response.success) throw Error('UKRI returned an unexpected result. Check the public portal.');
  return response.data.awardList.map(row => row.awardListItem);
}

export function awardSeed(row: UkriAward, retrieved: string): Partial<BudgetEvidence> {
  const value = row.totalGrantValue?.toString();
  // Other categories can mix private contributions or intramural spending.
  // Never round a fractional penny into a different amount.
  const ordinary = row.grantCategory === 'Research Grant' && row.fundingOrgName && row.fundingOrgName !== 'Innovate UK';
  const amount = ordinary && value && /^\d{1,13}(?:\.\d{1,2})?$/.test(value) ? value : undefined;
  const dates = [row.startDate?.slice(0, 10), row.endDate?.slice(0, 10)].filter(Boolean);
  return {
    title: shorten(row.projectTitle), url: 'https://gtr.ukri.org/find-research-and-innovation/project/' + row.id,
    kind: amount ? 'award' : 'unknown', assessment: 'context', currency: 'GBP', amount, retrieved,
    unit: undefined, spec: undefined,
    meaning: value ? 'UKRI funded value, GBP ' + value + '. Check the funding basis before comparing.' : 'No funded value supplied.',
    notes: ['UKRI Gateway to Research (OGL v3.0)', row.fundingOrgName, row.grantRefNumber, row.grantCategory,
      dates.length === 2 && dates.join(' to ')].filter(Boolean).join(' · '),
    limitations: 'Project-level funding. Check the project record for contributions, dates and spending.',
  };
}

async function readAwards(response: Response, signal: AbortSignal) {
  const limit = 1_000_000;
  const reader = response.body?.getReader();
  if (!reader) throw Error('UKRI returned an empty response.');
  let bytes = 0, text = '';
  const decoder = new TextDecoder();
  try {
    while (true) {
      const { value, done } = await reader.read();
      signal.throwIfAborted();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > limit) throw Error('UKRI returned too much data. Try a narrower search.');
      text += decoder.decode(value, { stream: true });
    }
    return parseAwards(JSON.parse(text + decoder.decode()));
  } finally {
    void reader.cancel().catch(() => {});
  }
}

// UKRI applies dynamic limits. Use a single page per explicit search, with no automatic retries.
let pending = false;
let nextSearch = 0;
export async function searchAwards(terms: string, signal: AbortSignal) {
  const query = terms.trim();
  signal.throwIfAborted();
  if (query.length < 3 || query.length > 300) throw Error('Enter 3 to 300 characters.');
  if (pending || Date.now() < nextSearch) throw Error('Please wait before searching UKRI again, or use the public portal.');
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw Error('Reconnect to search UKRI or enter a record manually.');
  const timeout = AbortSignal.timeout(12_000);
  const active = AbortSignal.any([signal, timeout]);
  pending = true;
  nextSearch = Date.now() + 2_000;
  try {
    const response = await fetch('https://gtr.ukri.org/api/v3/awards?' + new URLSearchParams({ query }), {
      credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', redirect: 'error', signal: active,
    });
    if (!response.ok) {
      void response.body?.cancel().catch(() => {});
      if (response.status === 429) {
        const until = readSearchQuota(response.headers, Date.now(), true)?.retryAfterUntil;
        nextSearch = Math.max(nextSearch, until ? Date.parse(until) : Date.now() + 60_000);
        throw Error('UKRI has limited requests. Try again later or use the public portal.');
      }
      throw Error('UKRI search is unavailable. Try the public portal or record the project manually.');
    }
    return await readAwards(response, active);
  } catch (error) {
    signal.throwIfAborted();
    if (timeout.aborted) throw Error('UKRI did not respond in time. Try again or enter the project manually.');
    if (error instanceof TypeError || error instanceof SyntaxError) throw Error('Could not read UKRI results. Try the public portal.');
    throw error;
  } finally {
    pending = false;
  }
}
