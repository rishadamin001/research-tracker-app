import { Building2, Filter, Search, Tags, Users } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import type { Paper } from '@/lib/model';
import {
  findInstitutions, hasScholarPage, institutionById, resolveInstitution, scholarPageLimit, searchScholars, searchScholarTopics,
  type Institution, type Scholar, type ScholarFilters, type ScholarPage, type ScholarTopic, type TopicScope,
} from '@/lib/scholars';
import type { ScholarRoute } from '@/components/workspace/useAtlasNavigation';
import { ScholarIdentity, ScholarMetrics, ScholarProfile, scholarAffiliationNote } from './ScholarProfile';
import { useScholarTask } from './useScholarTask';
import './scholars.css';

const modes = [
  { id: 'institution', title: 'Institutions', icon: Building2, label: 'Institution name', placeholder: 'e.g. University of Dhaka' },
  { id: 'researcher', title: 'Researchers', icon: Users, label: 'Researcher name', placeholder: 'e.g. Edward F. Gilman' },
  { id: 'topic', title: 'Topics', icon: Tags, label: 'Topic keywords', placeholder: 'e.g. Urban forestry' },
] as const;
type Mode = typeof modes[number]['id'];
const countryCodes = 'BD IN PK NP LK BT MV AF AU CA CN DE FR GB JP MY NZ SG US ZA'.split(' ');
const scopes = ['topic', 'subfield', 'field', 'domain'] as const;
const format = new Intl.NumberFormat();

export type ScholarPaperActions = {
  onSaveLibrary: (paper: Paper) => void;
  inLibrary: (paper: Paper) => boolean;
  onSaveProject: (paper: Paper) => void;
  inProject: (paper: Paper) => boolean;
  hasProject: boolean;
  projectFull: boolean;
};
type Props = ScholarPaperActions & { route: ScholarRoute; navigate: (route: ScholarRoute) => void };
type Refinements = { country: string; sort: ScholarFilters['sort']; topic?: ScholarTopic; scope: TopicScope };
const defaultFilters: Refinements = { country: '', sort: 'default', scope: 'topic' };

function InstitutionOptions({ institutions, onSelect }: { institutions: Institution[]; onSelect: (item: Institution) => void }) {
  return <ul className="scholar-results">{institutions.map(item => <li key={item.openAlex ?? item.ror} className="panel scholar-option">
    <button type="button" className="text-button" onClick={() => onSelect(item)}>{item.name}</button>
    <p className="muted">{[item.country, item.types.join(', '), item.openAlex, item.source].filter(Boolean).join(' · ')}</p>
    {item.aliases.length > 0 && <small>Also known as {item.aliases.slice(0, 3).join(', ')}</small>}
    {item.relationships.length > 0 && <details><summary>Parent and child organizations</summary>
      <ul>{item.relationships.map(relation => <li key={relation.ror}><a href={relation.ror} target="_blank" rel="noreferrer">{relation.name}</a> · {relation.type}</li>)}</ul>
    </details>}
  </li>)}</ul>;
}

function cardAffiliations(scholar: Scholar, selectedId?: string) {
  const selected = selectedId ? scholar.affiliations.find(item => item.openAlex === selectedId) : undefined;
  const affiliations = selected ? [selected, ...scholar.affiliations.filter(item => item !== selected)] : scholar.affiliations;
  return affiliations.slice(0, 2).map(item => item.name).join(', ');
}

function ScholarFilterDialog({ initial, close, apply }: { initial: Refinements; close: () => void; apply: (selected: Refinements) => void }) {
  const [draft, setDraft] = useState(initial);
  const [query, setQuery] = useState('');
  const topics = useScholarTask<ScholarTopic[]>();
  const countryNames = new Intl.DisplayNames(['en'], { type: 'region' });
  function findTopics(event: FormEvent) {
    event.preventDefault();
    void topics.run(signal => searchScholarTopics(query.trim(), signal));
  }
  return <AtlasDialog sheet title="Researcher filters" onClose={close}>
    <div className="scholar-filter-fields">
      <label>Affiliation country<select data-initial-focus value={draft.country} onChange={event => setDraft({ ...draft, country: event.target.value })}>
        <option value="">Any country</option>{countryCodes.map(code => <option key={code} value={code}>{countryNames.of(code)}</option>)}
        {draft.country && !countryCodes.includes(draft.country) && <option value={draft.country}>{countryNames.of(draft.country)}</option>}
      </select></label>
      <small className="muted">Country applies to an OpenAlex last-known affiliation, which can differ from the institution you selected.</small>
      <label>Sort researchers<select value={draft.sort} onChange={event => setDraft({ ...draft, sort: event.target.value as ScholarFilters['sort'] })}>
        <option value="default">OpenAlex default</option><option value="citations">Lifetime citations</option><option value="publications">Lifetime publications</option>
      </select></label>
      <form className="scholar-search-line" onSubmit={findTopics}><label>Find an OpenAlex topic
        <input value={query} minLength={2} maxLength={150} required onChange={event => setQuery(event.target.value)} />
      </label><button className="button secondary" type="submit" disabled={topics.pending}>Find topics</button></form>
      {topics.pending && <p role="status">Finding topics…</p>}
      {topics.error && <p role="alert">{topics.error}</p>}
      {topics.data && <label>Topic matches<select value={topics.data.some(topic => topic.id === draft.topic?.id) ? draft.topic?.id : ''} onChange={event => {
        setDraft({ ...draft, topic: topics.data?.find(topic => topic.id === event.target.value), scope: 'topic' });
      }}><option value="">{topics.data.length ? 'Choose a topic' : 'No topics found'}</option>
        {topics.data.map(topic => <option key={topic.id} value={topic.id}>{topic.name}</option>)}</select></label>}
      {draft.topic && <label>Topic or discipline<select value={draft.scope} onChange={event => {
        const scope = event.target.value;
        setDraft(scope === 'any' ? { ...draft, topic: undefined, scope: 'topic' } : { ...draft, scope: scope as TopicScope });
      }}><option value="any">Any topic</option>{scopes.map(scope => {
        const selected = scope === 'topic' ? draft.topic : draft.topic?.[scope];
        return selected && <option key={scope} value={scope}>{scope[0].toUpperCase() + scope.slice(1)} · {selected.name}</option>;
      })}</select></label>}
      <small className="muted">Topic filters use researcher-level associations from OpenAlex.</small>
      <button type="button" className="button" onClick={() => apply(draft)}>Apply filters</button>
    </div>
  </AtlasDialog>;
}

export default function ScholarExplorer({ route, navigate, ...actions }: Props) {
  const [mode, setMode] = useState<Mode>('institution');
  const [query, setQuery] = useState('');
  const [name, setName] = useState('');
  const [filters, setFilters] = useState(defaultFilters);
  const [filterOpen, setFilterOpen] = useState(false);
  const [confirmed, setConfirmed] = useState<Institution>();
  const [recentInstitution, setRecentInstitution] = useState<Institution>();
  const [profilePreview, setProfilePreview] = useState<Scholar>();
  const [mapped, setMapped] = useState<Institution>();
  const institutions = useScholarTask<Institution[]>();
  const resolution = useScholarTask<Institution[]>();
  const topics = useScholarTask<ScholarTopic[]>();
  const authors = useScholarTask<ScholarPage<Scholar>>();
  const restoreTrigger = useRef<HTMLButtonElement>(null);
  const profileWasOpen = useRef(false);
  const currentMode = modes.find(item => item.id === mode)!;
  const institutionKey = route.institution;
  const lastInstitution = recentInstitution?.ror === institutionKey || recentInstitution?.openAlex === institutionKey ? recentInstitution : undefined;
  const selectedInstitution = mapped?.openAlex === institutionKey || mapped?.ror === institutionKey ? mapped : undefined;
  const loadedInstitution = confirmed?.openAlex === institutionKey || confirmed?.ror === institutionKey ? confirmed : undefined;
  const activeInstitution = selectedInstitution ?? loadedInstitution;
  const selectedTopic = filters.scope === 'topic' ? filters.topic : filters.topic?.[filters.scope];
  const { reset: resetResolution, run: runResolution, cancel: cancelResolution } = resolution;

  useEffect(() => {
    if (!institutionKey) { resetResolution(); return; }
    void runResolution(async signal => {
      const source = lastInstitution ?? await institutionById(institutionKey, signal);
      return source ? resolveInstitution(source, signal) : [];
    });
    return cancelResolution;
  }, [institutionKey, lastInstitution, runResolution, resetResolution, cancelResolution]);

  const resolved = activeInstitution ?? (resolution.data?.length === 1 ? resolution.data[0] : undefined);
  const institutionId = resolved?.openAlex;
  const researcherName = mode === 'researcher' ? name : undefined;
  const scope = filters.scope, topicId = selectedTopic?.id, { country, sort } = filters;
  const runAuthors = authors.run, resetAuthors = authors.reset;
  useEffect(() => {
    if (!institutionId && !researcherName && !topicId) { resetAuthors(); return; }
    void runAuthors(signal => searchScholars({ institution: institutionId, name: researcherName,
      topic: topicId ? { scope, id: topicId } : undefined, country, sort }, 1, signal));
  }, [institutionId, researcherName, topicId, scope, country, sort, runAuthors, resetAuthors]);

  useEffect(() => {
    if (!route.author && profileWasOpen.current) restoreTrigger.current?.focus();
    profileWasOpen.current = Boolean(route.author);
  }, [route.author]);

  function selectInstitution(item: Institution) {
    setRecentInstitution(item);
    setMapped(undefined);
    setConfirmed(item.openAlex ? item : undefined);
    navigate({ institution: item.ror ?? item.openAlex });
  }

  function switchMode(next: Mode) {
    setMode(next); setQuery(''); setName(''); setFilters(defaultFilters);
    setConfirmed(undefined); setMapped(undefined); setRecentInstitution(undefined);
    institutions.reset(); topics.reset(); authors.reset();
    if (institutionKey) navigate({});
  }

  function search(event: FormEvent) {
    event.preventDefault();
    const term = query.trim();
    if (term.length < 2) return;
    if (mode === 'institution') {
      setConfirmed(undefined); setMapped(undefined); setRecentInstitution(undefined);
      if (institutionKey) navigate({});
      void institutions.run(signal => findInstitutions(term, signal));
    } else if (mode === 'researcher') {
      if (name === term) void authors.run(signal => searchScholars({ name: term, country, sort, topic: topicId ? { scope, id: topicId } : undefined }, 1, signal));
      else setName(term);
    } else {
      setFilters(current => ({ ...current, topic: undefined }));
      void topics.run(signal => searchScholarTopics(term, signal));
    }
  }

  function nextPage() {
    const previous = authors.data;
    if (!previous || !hasScholarPage(previous)) return;
    void authors.run(async signal => {
      const next = await searchScholars({ institution: institutionId, name: researcherName, country, sort,
        topic: topicId ? { scope, id: topicId } : undefined }, previous.page + 1, signal);
      return { ...next, records: [...new Map([...previous.records, ...next.records].map(item => [item.id, item])).values()] };
    }, true);
  }

  return <section className="scholar-explorer" aria-label="Scholar Explorer">
    {route.author && <ScholarProfile key={route.author} id={route.author} initial={profilePreview?.id === route.author ? profilePreview : undefined}
      onBack={() => navigate({ institution: institutionKey })} {...actions} />}
    <div hidden={Boolean(route.author)}>
      <section className="panel scholar-search" aria-label="Find institutions and researchers">
        <div className="scholar-modes" role="group" aria-label="Find by">
          {modes.map(({ id, title, icon: Icon }) => <button type="button" className="button secondary"
            key={id} aria-pressed={mode === id} onClick={() => switchMode(id)}><Icon size={17} aria-hidden="true" />{title}</button>)}
        </div>
        <form onSubmit={search} className="scholar-search-line">
          <label>{currentMode.label}<input type="search" placeholder={currentMode.placeholder} value={query} required minLength={2} maxLength={150} onChange={event => setQuery(event.target.value)} /></label>
          <button type="submit" className="button"><Search size={17} aria-hidden="true" />Search</button>
        </form>
        <small className="muted">Atlas sends the name or keywords you enter to ROR or OpenAlex.</small>
      </section>
      {(institutions.pending || topics.pending || resolution.pending) && <p role="status">Searching scholarly records…</p>}
      {[institutions.error, topics.error, resolution.error].filter(Boolean).map(error => <p key={error} role="alert">{error}</p>)}
      {!institutionKey && institutions.data && (institutions.data.length ? <section aria-label="Institution matches">
        <h2>Choose an institution</h2><InstitutionOptions institutions={institutions.data} onSelect={selectInstitution} />
      </section> : <p role="status">No institutions found. Try the full name or an alternative spelling.</p>)}
      {institutionKey && resolution.data?.length === 0 && <p role="status">Atlas couldn’t confirm an OpenAlex match for this institution. Search for a researcher by name or try another institution.</p>}
      {!activeInstitution && (resolution.data?.length ?? 0) > 1 && <section aria-label="OpenAlex institution matches">
        <h2>Confirm an OpenAlex match</h2><InstitutionOptions institutions={resolution.data!} onSelect={item => {
          setMapped(item); setRecentInstitution(item); navigate({ institution: item.openAlex });
        }} />
      </section>}
      {topics.data && !filters.topic && (topics.data.length ? <section><h2>Choose a topic</h2><ul className="scholar-results">
        {topics.data.map(topic => <li key={topic.id} className="panel scholar-option"><button type="button" className="text-button"
          onClick={() => setFilters({ ...filters, topic, scope: 'topic' })}>{topic.name}</button><p className="muted">{topic.field?.name}</p></li>)}
      </ul></section> : <p role="status">No OpenAlex topics found. Try related keywords.</p>)}
      {(resolved || researcherName || selectedTopic) && <section aria-label="Researchers" className="scholar-list">
        <div className="scholar-list-heading"><div>
          <h2>{resolved?.name ?? 'Researchers'}</h2>
          {resolved && <p className="muted">{[resolved.country, resolved.types.join(', '), resolved.openAlex].filter(Boolean).join(' · ')}
            {resolved.ror && <> · <a href={resolved.ror} target="_blank" rel="noreferrer">ROR record</a></>}</p>}
          {selectedTopic && <p className="muted">Researcher associations · {selectedTopic.name}</p>}
          {country && <p className="muted">Affiliation country · {new Intl.DisplayNames(['en'], { type: 'region' }).of(country)}</p>}
        </div><button className="button secondary" type="button" aria-haspopup="dialog" onClick={() => setFilterOpen(true)}><Filter size={17} aria-hidden="true" />Filters</button></div>
        <p className="muted">{scholarAffiliationNote}</p>
        {authors.pending && <p role="status">Loading researchers…</p>}
        {authors.error && <p role="alert">{authors.error}{!authors.data && <button type="button" className="text-button" onClick={() => void authors.run(signal =>
          searchScholars({ institution: institutionId, name: researcherName, country, sort, topic: topicId ? { scope, id: topicId } : undefined }, 1, signal))}>Retry researchers</button>}</p>}
        {authors.data && <p role="status">{authors.data.records.length ? format.format(authors.data.records.length) + ' loaded' : 'No matching researchers. Try broadening your search.'}
          {authors.data.skipped > 0 && ' · Some provider records could not be read.'}</p>}
        <ul className="scholar-results">{authors.data?.records.map(scholar => <li className="panel scholar-card" key={scholar.id}>
          <div className="scholar-card-title"><ScholarIdentity scholar={scholar} /><div><h3>{scholar.name}</h3>
            <p className="muted">{scholar.id}{scholar.affiliations.length > 0 && ' · ' + cardAffiliations(scholar, institutionId)}</p>
          </div></div>
          {scholar.topics.length > 0 && <p>{scholar.topics.slice(0, 2).map(topic => topic.name).join(' · ')}</p>}
          <ScholarMetrics scholar={scholar} />
          <button className="button secondary" type="button" aria-label={'View researcher ' + scholar.name + ' ' + scholar.id}
            onClick={event => { restoreTrigger.current = event.currentTarget; setProfilePreview(scholar); navigate({ institution: institutionKey, author: scholar.id }); }}>View researcher</button>
        </li>)}</ul>
        {authors.data && hasScholarPage(authors.data) && <button className="button secondary" type="button" onClick={nextPage} disabled={authors.pending}>Load more researchers</button>}
        {authors.data?.page === scholarPageLimit && <p className="muted">Refine the search to browse more matching researchers.</p>}
      </section>}
      <p className="scholar-attribution muted">Institution identities from <a href="https://ror.org/" target="_blank" rel="noreferrer">ROR</a> · Researcher and publication records from <a href="https://openalex.org/" target="_blank" rel="noreferrer">OpenAlex</a></p>
    </div>
    {filterOpen && <ScholarFilterDialog initial={filters} close={() => setFilterOpen(false)} apply={next => {
      setFilters(next); setFilterOpen(false);
    }} />}
  </section>;
}
