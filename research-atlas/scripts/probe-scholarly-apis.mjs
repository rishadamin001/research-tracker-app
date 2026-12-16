import { createServer } from 'node:http';
import { once } from 'node:events';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { z } from 'zod';

const graph = 'https://api.semanticscholar.org/graph/v1';
const eutils = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';
const doi = '10.1145/3706598.3713664';
const fields = 'paperId,title,year,authors,externalIds,citationCount,referenceCount,url';
const queryUrl = (endpoint, params) => endpoint + '?' + new URLSearchParams(params);
const semanticPaper = z.object({
  paperId: z.string().regex(/^[a-f0-9]{40}$/i),
  title: z.string().max(20000).nullish(),
  year: z.number().int().nullish(),
  externalIds: z.record(z.string(), z.unknown()).nullish(),
  citationCount: z.number().int().nonnegative().nullish(),
  referenceCount: z.number().int().nonnegative().nullish(),
  authors: z.array(z.object({ name: z.string().nullish() })).nullish(),
  url: z.url().nullish(),
});
const semanticSearch = z.object({
  total: z.number().int().nonnegative(), next: z.number().int().nonnegative().optional(),
  data: z.array(semanticPaper).max(2),
});
const probes = [
  ['Semantic Scholar search', queryUrl(graph + '/paper/search', { query: 'human computer interaction', limit: '2', fields })],
  ['Semantic Scholar DOI lookup', queryUrl(graph + '/paper/DOI:' + encodeURIComponent(doi), { fields })],
  ['Europe PMC PubMed cursor', queryUrl('https://www.ebi.ac.uk/europepmc/webservices/rest/search', {
    query: '(Hypothyroidism) AND SRC:MED', format: 'json', resultType: 'core', pageSize: '2', cursorMark: '*', synonym: 'false',
  })],
  ['NCBI ESearch', queryUrl(eutils + '/esearch.fcgi', { db: 'pubmed', term: 'Hypothyroidism[tiab]', retmax: '2', retmode: 'json' })],
  ['NCBI ESummary', queryUrl(eutils + '/esummary.fcgi', { db: 'pubmed', id: '11850928', retmode: 'json' })],
  ['NCBI EFetch', queryUrl(eutils + '/efetch.fcgi', { db: 'pubmed', id: '11850928', retmode: 'xml' })],
];

// This script runs only when explicitly requested. It sends the fixed example queries above.
async function check({ label, url, origin }) {
  const started = performance.now();
  try {
    const res = await fetch(url, { credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(12_000), headers: origin ? { Origin: origin } : undefined });
    const report = { label, status: res.status, ms: Math.round(performance.now() - started),
      allowOrigin: res.headers.get('access-control-allow-origin'), retryAfter: res.headers.get('retry-after') };
    if (!res.ok) return report;
    if (label === 'NCBI EFetch') return { ...report, pubmedXml: /<PubmedArticleSet\b/.test(await res.text()) };
    return { ...report, body: await res.json() };
  } catch (error) {
    return { label, ms: Math.round(performance.now() - started), error: error.name };
  }
}

export function summarize({ body, ...report }) {
  if (body === undefined) return report;
  if (report.label === 'Semantic Scholar search') {
    const data = semanticSearch.parse(body);
    return { ...report, total: data.total, returned: data.data.length, next: data.next };
  }
  if (report.label === 'Semantic Scholar DOI lookup') {
    const paper = semanticPaper.parse(body);
    return { ...report, doiMatches: String(paper.externalIds?.DOI ?? '').toLowerCase() === doi, referenceCount: paper.referenceCount };
  }
  if (report.label === 'Europe PMC PubMed cursor') {
    return { ...report, sources: body.resultList?.result?.map(record => record.source), nextCursor: Boolean(body.nextCursorMark) };
  }
  return { ...report, records: body.esearchresult?.idlist?.length ?? body.result?.uids?.length };
}

async function run() {
  const selected = process.argv[2] ? probes.filter(([label]) => label.startsWith(process.argv[2])) : probes;
  if (!selected.length) throw new Error('Pass a probe label prefix such as Europe PMC, NCBI or Semantic Scholar.');
  const server = createServer((_request, response) => response.end('Atlas scholarly API probe'));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.ATLAS_CHROMIUM_PATH });
    const page = await browser.newPage({ serviceWorkers: 'block' });
    await page.goto(origin);
    for (const [label, url] of selected) {
      const serverResult = await check({ label, url, origin });
      const browserResult = await page.evaluate(check, { label, url });
      const report = result => {
        try { return summarize(result); }
        catch { return { label: result.label, status: result.status, ms: result.ms, error: 'Unexpected response schema' }; }
      };
      console.log(JSON.stringify({ server: report(serverResult), browser: report(browserResult) }));
    }
  } finally {
    await browser?.close();
    server.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await run();
