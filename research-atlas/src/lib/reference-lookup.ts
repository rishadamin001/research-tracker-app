import { parseCrossrefResults, parseEuropePmcResults, type AdditionalSearchProvider } from './additional-search';
import { normalizeDoi } from './model';
import { paperReference } from './reference-list';
import { referenceSchema, type Reference } from './reference-manager';
import { readSearchQuota } from './search-provenance';

const responseLimit = 1_000_000;
const cache = new Map<string, { expires: number; item: Reference }>();
const providers: Record<AdditionalSearchProvider, { busy: boolean; next: number }> = {
  Crossref: { busy: false, next: 0 },
  'Europe PMC': { busy: false, next: 0 },
};
const invalid = 'Enter a complete DOI or a numeric PMID, or add the reference manually.';
const safeDoi = /^10\.\d{4,9}\/(?=.*[a-z0-9])[-._;()/:+a-z0-9]+$/i;

function target(value: string) {
  if (value.length > 350) throw Error(invalid);
  const pmid = value.trim().match(/^(?:pmid:\s*)?([1-9]\d{0,11})$/i)?.[1];
  if (pmid) {
    const query = new URLSearchParams({ query: `EXT_ID:${pmid} AND SRC:MED`, format: 'json', resultType: 'core', pageSize: '1' });
    return { provider: 'Europe PMC' as const, pmid, url: 'https://www.ebi.ac.uk/europepmc/webservices/rest/search?' + query };
  }
  let doi: string;
  try { doi = normalizeDoi(value); } catch { throw Error(invalid); }
  // Avoid transmitting URL parameters, fragments or free text pasted alongside a DOI.
  if (!safeDoi.test(doi)) throw Error(invalid);
  return { provider: 'Crossref' as const, doi, url: 'https://api.crossref.org/works/' + encodeURIComponent(doi) };
}

async function readRecord(response: Response, signal: AbortSignal): Promise<unknown> {
  if (!response.body || Number(response.headers.get('Content-Length')) > responseLimit) {
    void response.body?.cancel().catch(() => {});
    throw Error();
  }
  const reader = response.body.getReader();
  const stop = () => { void reader.cancel().catch(() => {}); };
  signal.addEventListener('abort', stop, { once: true });
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0, text = '';
  try {
    while (true) {
      signal.throwIfAborted();
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > responseLimit) throw Error();
      text += decoder.decode(value, { stream: true });
    }
    signal.throwIfAborted();
    return JSON.parse(text + decoder.decode());
  } finally {
    signal.removeEventListener('abort', stop);
    stop();
  }
}

function fields(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw as Record<string, unknown> : {};
}

// Adapt singleton responses for the discovery parsers. Omit ISSNs to avoid unrelated
// journal ranking requests and skip abstracts and full-text links in a citation lookup.
async function parseRecord(raw: unknown, request: ReturnType<typeof target>) {
  const data = fields(raw);
  if (request.provider === 'Crossref') {
    const item = { ...fields(data.message), ISSN: undefined, abstract: undefined };
    const { papers: [paper] } = await parseCrossrefResults({ message: { 'total-results': 1, items: [item] } });
    if (paper.doi !== request.doi) throw Error();
    return paper;
  }
  const rows = fields(data.resultList).result;
  if (data.hitCount !== 1 || !Array.isArray(rows) || rows.length !== 1) throw Error();
  const row = fields(rows[0]);
  if (row.id !== request.pmid || (row.pmid !== undefined && row.pmid !== request.pmid)) throw Error();
  const info = fields(row.journalInfo);
  const journal = info.journal ? { title: fields(info.journal).title } : undefined;
  const item = { ...row, abstractText: undefined, fullTextUrlList: undefined, journalInfo: { ...info, journal } };
  const { papers: [paper] } = await parseEuropePmcResults({ hitCount: 1, resultList: { result: [item] } }, true);
  return paper;
}

export async function lookupReference(value: string, signal: AbortSignal): Promise<Reference> {
  signal.throwIfAborted();
  const request = target(value);
  const { provider, url } = request;
  const cached = cache.get(url);
  if (cached && cached.expires > Date.now()) return { ...structuredClone(cached.item), id: crypto.randomUUID() };
  if (cached) cache.delete(url);
  const state = providers[provider];
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw Error('You are offline. Add the reference manually or reconnect to look it up.');
  if (state.busy || state.next > Date.now()) throw Error(provider + ' is busy. Wait before trying again or add the reference manually.');
  const timeout = AbortSignal.timeout(12_000);
  const active = AbortSignal.any([signal, timeout]);
  state.busy = true;
  state.next = Date.now() + 1_000;
  let problem = provider + ' could not be reached. Try again later or add the reference manually.';
  try {
    const response = await fetch(url, { signal: active, credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', cache: 'no-store' });
    if (!response.ok) {
      void response.body?.cancel().catch(() => {});
      if (response.status === 429) {
        const until = readSearchQuota(response.headers, Date.now(), true)?.retryAfterUntil;
        state.next = Math.max(state.next, until ? Date.parse(until) : Date.now() + 60_000);
        problem = provider + ' has limited requests. Try again later or add the reference manually.';
      } else if (response.status === 404) problem = provider + ' found no match. Check the identifier or add the reference manually.';
      throw Error();
    }
    problem = provider + ' did not return a usable exact match. Check the identifier or add the reference manually.';
    const paper = await parseRecord(await readRecord(response, active), request);
    active.throwIfAborted();
    const item = referenceSchema.parse({ ...paperReference(paper, crypto.randomUUID()), retrieved: paper.metricsRetrievedAt });
    if ((item.doi && !safeDoi.test(item.doi)) || /<\/?[a-z!]/i.test(JSON.stringify(item))) throw Error();
    if (cache.size >= 20) cache.delete(cache.keys().next().value!);
    cache.set(url, { expires: Date.now() + 10 * 60_000, item: structuredClone(item) });
    return item;
  } catch {
    signal.throwIfAborted();
    if (timeout.aborted) throw Error(provider + ' timed out. Try again or add the reference manually.');
    throw Error(problem);
  } finally { state.busy = false; }
}
