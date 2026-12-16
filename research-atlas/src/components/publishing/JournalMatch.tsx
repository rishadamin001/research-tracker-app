import { useEffect, useRef, useState } from 'react';
import type { Project } from '@/lib/model';
import { fetchJournalIdentity, journalSuggestions, suggestionCandidate, type JournalIdentity, type JournalSuggestion } from '@/lib/journal-match';
import { runPublicationSearch } from '@/lib/search-publications';
import type { SearchRun } from '@/lib/search-provenance';
import { External } from '@/components/shared/External';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { JournalFee, PublicationIdentity, QuartileBadge } from '@/components/shared/publication/RankingControls';
import { JournalMatchSetup, type MatchStart } from './JournalMatchSetup';
import './journal-match.css';

type MatchResult = { run: SearchRun; suggestions: JournalSuggestion[] };

export function JournalMatch({ project, update, onProjects, start }: { project?: Project; update: (patch: Partial<Project>) => void; onProjects?: () => void; start?: MatchStart }) {
  const [draft, setDraft] = useState(project?.journalMatchDraft ?? { title: '', abstract: '', keywords: '', query: '' });
  const [detail,setDetail]=useState<JournalSuggestion>();
  const [result, setResult] = useState<MatchResult>();
  const [identities, setIdentities] = useState<Record<string, JournalIdentity>>({});
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState('');
  const request = useRef<AbortController | null>(null);
  const identityRequests = useRef(new Map<string, AbortController>());
  const suggestions = result?.suggestions ?? [];
  const retrievedAt = result && (result.run.pages[0]?.retrievedAt ?? result.run.completedAt);
  useEffect(() => { const identities = identityRequests.current; return () => { request.current?.abort(); identities.forEach(controller => controller.abort()); }; }, []);
  function edit(patch: Partial<typeof draft>) { const next = { ...draft, ...patch }; setDraft(next); if (project) update({ journalMatchDraft: next }); }
  async function search() {
    request.current?.abort(); const controller = new AbortController(); request.current = controller;
    identityRequests.current.forEach(request => request.abort()); identityRequests.current.clear();
    setBusy(true); setNotice('');
    try {
      const { papers, run } = await runPublicationSearch('OpenAlex', draft.query.trim(), '', false, controller.signal, { sourceType: 'journal' });
      if (request.current !== controller) return;
      const matches = journalSuggestions(papers, run);
      setResult({ run, suggestions: matches }); setIdentities({});
      setNotice(`${papers.length} article records examined. ${matches.length ? '' : 'No candidate journals found for this search. '}Suggestions require a supplied ISSN or journal title and publisher. This search covers a sample of indexed records.`);
    } catch (error) { if (!controller.signal.aborted) setNotice(error instanceof Error ? error.message : 'Search unavailable. Try again.'); }
    finally { if (request.current === controller) { request.current = null; setBusy(false); } }
  }
  async function identify(item: JournalSuggestion) {
    identityRequests.current.get(item.key)?.abort(); const controller = new AbortController(); identityRequests.current.set(item.key, controller);
    try { const identity = await fetchJournalIdentity(item.issns[0], controller.signal); if (!controller.signal.aborted) setIdentities(previous => ({ ...previous, [item.key]: identity })); }
    catch (error) { if (!controller.signal.aborted) setNotice(error instanceof Error ? error.message : 'Identity lookup unavailable.'); }
    finally { if (identityRequests.current.get(item.key) === controller) identityRequests.current.delete(item.key); }
  }
  function save(item: JournalSuggestion) {
    if (!project) { onProjects?.(); return; }
    if (project.journalCandidates.length >= 100) { setNotice('Your shortlist is full. Remove an older candidate first.'); return; }
    if (project.journalCandidates.some(candidate => candidate.title === item.title && candidate.matchEvidence?.query === item.run.userQuery)) { setNotice('This suggestion is already in your shortlist.'); return; }
    update({ journalCandidates: [...project.journalCandidates, suggestionCandidate(item, identities[item.key])] }); setNotice('Saved with supporting articles and search provenance. Complete the venue checks in your shortlist.');
  }
  return <section aria-labelledby="journal-match-heading">
    <div className="panel"><h2 id="journal-match-heading">Journal Match</h2>
      <JournalMatchSetup project={project} draft={draft} start={start} edit={edit} busy={busy} search={() => void search()} />
      <details><summary>How matching works</summary><p>Atlas looks for journals with related articles. Manuscript details stay on this device. Review the query before sending it to OpenAlex. Check journal quality, indexing and fit separately.</p></details>
    </div>
    {notice && <p className="notice" role="status">{notice}</p>}
    {result && retrievedAt && <section className="panel" aria-labelledby="journal-match-run-heading">
      <h3 id="journal-match-run-heading">Last completed OpenAlex search</h3>
      <p className="journal-match-query">Query sent · “{result.run.executedQuery}”</p>
      <p>Applied filters · {result.run.filters.map(filter => filter === 'primary_location.source.type:journal' ? 'Primary journal source' : filter).join(', ') || 'None'}</p>
      <p>Retrieved <time dateTime={retrievedAt}>{new Date(retrievedAt).toLocaleString()}</time></p>
    </section>}
    {suggestions.length > 0 && <p>Ordered by the number and relevance positions of related articles in this search. Quartiles are a separate journal measure, not proof of fit. Showing up to six candidates.</p>}
    {detail && <AtlasDialog title="Journal details" sheet onClose={()=>setDetail(undefined)}><h3>{detail.title}</h3><p>{identities[detail.key]?.publisher ?? detail.publisher ?? 'Publisher unconfirmed'}</p><p>ISSN {detail.issns.join(', ') || 'unavailable'}</p><JournalFee fee={identities[detail.key]?.fee}/><p>{identities[detail.key] ? 'Identity checked '+new Date(identities[detail.key].checkedAt).toLocaleDateString() : 'Journal identity has not been checked in this session.'}</p>{identities[detail.key]?.homepage && <External href={identities[detail.key].homepage!}>Official journal website</External>}<h4>Related articles</h4><ul>{detail.papers.map(({paper})=><li key={paper.id}><External href={paper.url}>{paper.title}</External></li>)}</ul></AtlasDialog>}
    {suggestions.slice(0, 6).map(item => { const identity = identities[item.key]; return <article className="panel" key={item.key}>
      <PublicationIdentity title={item.title} publisher={identity?.publisher ?? item.publisher} type="journal" />
      <QuartileBadge value={item.papers[0].paper.journalQuartile} /><JournalFee fee={identity?.fee} />
      <p>{item.papers.length} related article{item.papers.length === 1 ? '' : 's'} · Matched by {item.identityBasis} · ISSN: {item.issns.join(', ') || 'not supplied'}</p>
      <details><summary>Inspect supporting articles</summary><ol>{item.papers.map(({ paper, position }) => <li key={paper.id}><External href={paper.url}>{paper.title}</External> · {paper.year ?? 'Year unknown'} · Search position {position}</li>)}</ol></details>
      {item.issns.length > 0 && <button className="button secondary" onClick={() => void identify(item)}>Check journal identity & listed fees</button>}
      {identity && <p>OpenAlex identity checked {new Date(identity.checkedAt).toLocaleDateString()}. {identity.homepage && <External href={identity.homepage}>Journal website</External>} Provider-reported DOAJ listing: {identity.inDoaj == null ? 'unknown' : identity.inDoaj ? 'yes' : 'no'}. Verify current indexing independently.</p>}
      <div className="button-row"><button type="button" className="text-button" aria-haspopup="dialog" onClick={()=>setDetail(item)}>Journal details</button>
      <button className="button" onClick={() => save(item)}>{project ? 'Save to journal shortlist' : 'Choose a project to save'}</button></div>
    </article>; })}
  </section>;
}
