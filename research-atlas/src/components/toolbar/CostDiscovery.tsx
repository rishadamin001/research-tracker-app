import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import type { BudgetEvidence, BudgetLine } from '@/lib/budget-model';
import type { Project } from '@/lib/model';
import { awardSeed, costSuggestions, costViews, searchAwards, studySeed, type CostView } from '@/lib/cost-discovery';
import { runPublicationSearch, searchProviders } from '@/lib/search-publications';
import type { SearchProvider } from '@/lib/search-provenance';
import './cost-discovery.css';

type Props = { project: Project; line?: BudgetLine; record: (seed: Partial<BudgetEvidence>) => void };
type Match = { id: string; title: string; label: string; detail: string; seed: Partial<BudgetEvidence> };
type Page = { query: string; source: string; matches: Match[] };

function Outside({ url, label }: { url: string; label: string }) {
  return <a href={url} target="_blank" rel="noopener noreferrer">{label} <ArrowUpRight size={15} aria-hidden="true"/></a>;
}

function ManualSources({ view, record }: Pick<Props, 'record'> & { view: CostView }) {
  if (view === 'Similar studies') return <button type="button" className="button secondary"
    onClick={() => record({ kind: 'unknown', assessment: 'insufficient' })}>Enter a study manually</button>;
  if (view === 'Funded research projects') return <section>
    <h3>Search public portals manually</h3>
    <p>Paste your terms on the portal, then enter the project link, funding period and amount here.</p>
    <ul>
      <li><Outside label="NIH RePORTER" url="https://reporter.nih.gov/"/> · US health research. Check the fiscal year and subprojects.</li>
      <li><Outside label="NSF Award Search" url="https://www.nsf.gov/awardsearch/"/> · US science and engineering. Filter by program and award type.</li>
      <li><Outside label="UKRI Gateway to Research" url="https://gtr.ukri.org/"/> · UK research and innovation. Check the funding breakdown.</li>
      <li><Outside label="CORDIS" url="https://cordis.europa.eu/search/en"/> · EU projects. Distinguish the EU contribution from the total cost.</li>
    </ul>
    <button type="button" className="button secondary" onClick={() => record({ kind: 'award', assessment: 'context', unit: undefined, spec: undefined })}>Enter an award manually</button>
  </section>;
  return <section>
    <h3>Check local prices manually</h3>
    <p>Open a source or request a dated quotation. Match the specification, unit and quantity before using a price.</p>
    <ul>
      <li><Outside label="University of Dhaka CARS" url="https://www.cars.du.ac.bd/services/analytical/list"/> · Check the test, sample preparation and applicable user rate.</li>
      <li><Outside label="Bangladesh BPPA contract awards" url="https://www.bppa.gov.bd/contract-award/contract-award-list.html"/> · Look for an itemized price. A contract may cover many items.</li>
    </ul>
    <div className="cost-actions">
      <button type="button" className="button secondary" onClick={() => record({ kind: 'procurement' })}>Enter procurement price</button>
      <button type="button" className="button secondary" onClick={() => record({ kind: 'unit' })}>Enter published unit cost</button>
    </div>
  </section>;
}

export function CostDiscovery({ project, line, record }: Props) {
  const [view, setView] = useState<CostView>('Similar studies');
  const [provider, setProvider] = useState<SearchProvider>('OpenAlex');
  const [drafts, setDrafts] = useState<Partial<Record<CostView, string>>>({});
  const [pages, setPages] = useState<Partial<Record<CostView, Page>>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const request = useRef<AbortController | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const suggestions = costSuggestions(view, project, line);
  const terms = drafts[view] ?? suggestions[0];
  const edit = (value: string) => setDrafts(previous => ({ ...previous, [view]: value }));
  const funded = view === 'Funded research projects';
  const source = funded ? 'UKRI' : provider;
  const page = pages[view];

  useEffect(() => () => { request.current?.abort(); }, []);

  function cancel(message: string) {
    request.current?.abort();
    request.current = null;
    setBusy(false);
    setNotice(message);
  }

  async function search(event: FormEvent) {
    event.preventDefault();
    if (request.current) return;
    const query = terms.trim();
    if (query.length < 3 || query.length > 300) return setNotice('Enter 3 to 300 characters.');
    if (navigator.onLine === false) return setNotice('You are offline. You can still enter a record manually.');
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setNotice('');
    try {
      const today = new Date().toISOString().slice(0, 10);
      let matches: Match[];
      if (funded) {
        const awards = await searchAwards(query, controller.signal);
        matches = awards.map(row => {
          const seed = awardSeed(row, today);
          const label = seed.kind === 'award' ? 'Award amount' : 'Funded value to check';
          return {
            id: row.id, title: row.projectTitle, seed,
            label: row.totalGrantValue == null ? 'Unknown funded value' : label + ' · GBP ' + row.totalGrantValue,
            detail: [row.fundingOrgName, row.grantCategory, row.grantRefNumber, 'Context only'].filter(Boolean).join(' · '),
          };
        });
      } else {
        const { papers } = await runPublicationSearch(provider, query, '', false, controller.signal);
        matches = papers.map(paper => ({
          id: paper.id, title: paper.title, seed: studySeed(paper, today), label: 'Related study · cost unknown',
          detail: [paper.isRetracted && 'Retracted', paper.journal, paper.year].filter(Boolean).join(' · '),
        }));
      }
      if (controller.signal.aborted) return;
      const unique = [...new Map(matches.map(row => [row.id, row])).values()];
      setPages(previous => ({ ...previous, [view]: { query, source, matches: unique } }));
    } catch (error) {
      if (!controller.signal.aborted) setNotice(error instanceof Error ? error.message : 'Search failed. Try another source or enter the record manually.');
    } finally {
      if (request.current === controller) { request.current = null; setBusy(false); }
    }
  }

  return <div className="cost-discovery">
    <div className="cost-actions" role="group" aria-label="Evidence sources">
      {costViews.map(name => <button type="button" key={name} className="button secondary" aria-pressed={view === name}
        onClick={() => { if (name !== view) { cancel(''); setView(name); } }}>{name}</button>)}
    </div>
    <p>{funded ? 'Funding can cover several studies. Check commitments, contributions and actual spending separately.'
      : view === 'Cost sources' ? 'Search papers for published unit costs or record a local source below.'
      : 'Look for methods, protocols and supplements. A related study may disclose no costs.'}</p>
    <form onSubmit={search}>
      <label>Search terms<textarea data-initial-focus ref={input} maxLength={300} value={terms} rows={2}
        onChange={event => edit(event.target.value)}/></label>
      <details>
        <summary>Suggested searches</summary>
        {[...new Set(suggestions)].map(suggestion => <button type="button" key={suggestion} className="cost-suggestion"
          onClick={() => { edit(suggestion); input.current?.focus(); }}>{suggestion}</button>)}
      </details>
      <p>Remove private details. Search sends the terms above to {source}.</p>
      <div className="cost-actions">
        {!funded && <label>Paper provider<select value={provider} onChange={event => setProvider(event.target.value as SearchProvider)}>
          {Object.keys(searchProviders).map(name => <option key={name}>{name}</option>)}
        </select></label>}
        <button className="button" disabled={busy} type="submit"><Search size={16} aria-hidden="true"/>Search {source}</button>
        {busy && <button type="button" className="button secondary" onClick={() => cancel('Search canceled.')}>Cancel search</button>}
      </div>
    </form>
    {funded && <small>UKRI Gateway to Research metadata · <Outside url="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/" label="Open Government Licence v3.0"/>. Check the <Outside url="https://gtr.ukri.org/find-research-and-innovation/understanding-the-data-on-gtr" label="funding definitions"/> for Innovate UK and intramural projects.</small>}
    <div role="status">{busy ? 'Searching…' : notice || (page && (page.matches.length ? page.matches.length + ' records on this page.' : 'No matches. Try fewer terms.'))}</div>
    {page?.matches.length && view !== 'Similar studies' ? <details>
      <summary>{funded ? 'Other funding portals and manual entry' : 'Local prices and manual entry'}</summary>
      <ManualSources view={view} record={record}/>
    </details> : <ManualSources view={view} record={record}/>}
    {page && <section>
      <h3>{page.source} results for “{page.query}”</h3>
      {page.matches.map(({ id, seed, title, label, detail }) => <article key={id}>
        <strong>{label}</strong>
        <h4>{seed.url ? <Outside url={seed.url} label={title}/> : title}</h4>
        {detail && <small>{detail}</small>}
        <button type="button" className="button secondary" onClick={() => record(seed)}>{funded ? 'Review funding record' : 'Review study'}</button>
      </article>)}
    </section>}
  </div>;
}
