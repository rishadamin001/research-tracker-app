import { institutionBookmark, researcherBookmark} from '@/lib/scholar-bookmarks';
import { ScholarBookmarkButton, type ScholarBookmarkActions } from './ScholarBookmarkButton';
import {useStudyLabels} from '@/components/guided/studyLabels';
import { Building2, Filter, Tags, Users } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import type { Paper } from '@/lib/model';
import {
  disciplineTopics, findInstitutions, hasScholarPage, institutionById, resolveInstitution, scholarPageLimit, searchScholars, searchScholarTopics,
  type Institution, type Scholar, type ScholarFilters, type ScholarPage, type ScholarTopic, type TopicScope, type ScholarSuggestion,
} from '@/lib/scholars';
import type { ScholarRoute } from '@/components/workspace/useAtlasNavigation';
import { ScholarMetrics, ScholarProfile, scholarAffiliationNote } from './ScholarProfile';
import { ScholarPortrait } from './ScholarPortrait';
import { ScholarSearchBox } from './ScholarSearchBox';
import { InstitutionRank, BatchSize } from './InstitutionRank';
import { InstitutionArtwork, ScholarDisciplines, ScholarLanding } from './ScholarLanding';
import { analyzeScholarSample, cachedSummary, ScholarQuickPortfolio } from './ScholarQuickPortfolio';
import { useScholarTask } from './useScholarTask';
import './scholars.css';
import { useGuided } from '@/components/guided/context';
import '@/components/guided/ScholarChoices.css';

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
type Props = ScholarPaperActions & ScholarBookmarkActions & { projectTopic?: string; onResolveInstitution: (item: Institution) => void; route: ScholarRoute; navigate: (route: ScholarRoute) => void };
type Refinements = { country: string; sort: ScholarFilters['sort']; topic?: ScholarTopic; scope: TopicScope };
const defaultFilters: Refinements = { country: '', sort: 'default', scope: 'topic' };

function InstitutionOptions({ institutions, onSelect, bookmark }: { institutions: Institution[]; onSelect: (item: Institution) => void; bookmark: (item: Institution) => React.ReactNode }) {
  const studyLabel=useStudyLabels();
  return <ul className="scholar-results">{institutions.map(item => <li key={item.openAlex ?? item.ror} className="panel scholar-option">
    <button type="button" className="text-button" onClick={() => onSelect(item)}>{item.name}</button><InstitutionRank item={item}/>{bookmark(item)}
    <p className="muted">{[item.country, item.types.join(', '), item.openAlex, item.source].filter(Boolean).join(' · ')}</p>
    {item.aliases.length > 0 && <small>Also known as {item.aliases.slice(0, 3).join(', ')}</small>}
    {item.relationships.length > 0 && <details><summary>{studyLabel("Parent and child organizations")}</summary>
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
  const studyLabel=useStudyLabels();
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
      <label>{studyLabel("Affiliation country")}<select data-initial-focus value={draft.country} onChange={event => setDraft({ ...draft, country: event.target.value })}>
        <option value="">{studyLabel("Any country")}</option>{countryCodes.map(code => <option key={code} value={code}>{countryNames.of(code)}</option>)}
        {draft.country && !countryCodes.includes(draft.country) && <option value={draft.country}>{countryNames.of(draft.country)}</option>}
      </select></label>
      <small className="muted">Country applies to an OpenAlex last-known affiliation, which can differ from the institution you selected.</small>
      <label>{studyLabel("Sort researchers")}<select value={draft.sort} onChange={event => setDraft({ ...draft, sort: event.target.value as ScholarFilters['sort'] })}>
        <option value="default">{studyLabel("OpenAlex default")}</option><option value="citations">{studyLabel("Lifetime citations")}</option><option value="publications">{studyLabel("Lifetime publications")}</option>
      </select></label>
      <form className="scholar-search-line" onSubmit={findTopics}><label>Find an OpenAlex topic
        <input value={query} minLength={2} maxLength={150} required onChange={event => setQuery(event.target.value)} />
      </label><button className="button secondary" type="submit" disabled={topics.pending}>{studyLabel("Find topics")}</button></form>
      {topics.pending && <p role="status">Finding topics…</p>}
      {topics.error && <p role="alert">{topics.error}</p>}
      {topics.data && <label>{studyLabel("Topic matches")}<select value={topics.data.some(topic => topic.id === draft.topic?.id) ? draft.topic?.id : ''} onChange={event => {
        setDraft({ ...draft, topic: topics.data?.find(topic => topic.id === event.target.value), scope: 'topic' });
      }}><option value="">{topics.data.length ? 'Choose a topic' : 'No topics found'}</option>
        {topics.data.map(topic => <option key={topic.id} value={topic.id}>{topic.name}</option>)}</select></label>}
      {draft.topic && <label>{studyLabel("Topic or discipline")}<select value={draft.scope} onChange={event => {
        const scope = event.target.value;
        setDraft(scope === 'any' ? { ...draft, topic: undefined, scope: 'topic' } : { ...draft, scope: scope as TopicScope });
      }}><option value="any">{studyLabel("Any topic")}</option>{scopes.map(scope => {
        const selected = scope === 'topic' ? draft.topic : draft.topic?.[scope];
        return selected && <option key={scope} value={scope}>{scope[0].toUpperCase() + scope.slice(1)} · {selected.name}</option>;
      })}</select></label>}
      <small className="muted">Topic filters use researcher-level associations from OpenAlex.</small>
      <button type="button" className="button" onClick={() => apply(draft)}>{studyLabel("Apply filters")}</button>
    </div>
  </AtlasDialog>;
}

export default function ScholarExplorer({ route, navigate, onResolveInstitution, projectTopic, ...actions }: Props) {
  const studyLabel=useStudyLabels();
  const {active:guided,bn,help,prefs}=useGuided();
  const topicTask = guided && route.task === 'topic' && !route.author;
  const [chosen,choose]=useState(topicTask);
  const [mode, setMode] = useState<Mode>(topicTask ? 'topic' : 'institution');
  const suggested = (projectTopic?.trim() || prefs.department || '').slice(0,150);
  const [query, setQuery] = useState(topicTask ? suggested : '');
  const [name, setName] = useState('');
  const [filters, setFilters] = useState(defaultFilters);
  const [filterOpen, setFilterOpen] = useState(false);
  const [confirmed, setConfirmed] = useState<Institution>();
  const [recentInstitution, setRecentInstitution] = useState<Institution>();
  const [profilePreview, setProfilePreview] = useState<Scholar>();
  const [mapped, setMapped] = useState<Institution>();
  const [cohortSort, setCohortSort] = useState(false);
  const [analysisRun, setAnalysisRun] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>(() => {
    try { const value: unknown = JSON.parse(localStorage.getItem('atlas-scholar-recent') ?? '[]');
      return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string' && item.length <= 150).slice(0, 5) : [];
    } catch { return []; }
  });
  const analyses = useScholarTask<string[]>();
  const institutions = useScholarTask<Institution[]>();
  const resolution = useScholarTask<Institution[]>();
  const topics = useScholarTask<ScholarTopic[]>();
  const disciplineSuggestions = useScholarTask<ScholarTopic[]>();
  const [size,setSize] = useState(()=>window.innerWidth >= 900 ? 50 : 20);
  const scroll = useRef(0);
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
      if (source?.source === 'OpenAlex' && source.ror && source.openAlex) {
        try {
          const canonical = await institutionById(source.ror, signal);
          if (canonical) return [{ ...canonical, openAlex: source.openAlex }];
        } catch { signal.throwIfAborted(); }
      }
      return source ? resolveInstitution(source, signal) : [];
    });
    return cancelResolution;
  }, [institutionKey, lastInstitution, runResolution, resetResolution, cancelResolution]);

  const currentMatches = resolution.data?.filter(item => item.openAlex === institutionKey || item.ror === institutionKey);
  const resolved = currentMatches?.length === 1 ? currentMatches[0] : activeInstitution;
  const institutionId = resolved?.openAlex;
  useEffect(() => {
    if (resolved?.ror && resolved.openAlex) onResolveInstitution(resolved);
  }, [resolved, onResolveInstitution]);
  const savedInstitution = actions.bookmarks.find(item => item.kind === 'institution' && (institutionKey === item.ror || institutionKey === item.openAlex) && institutionKey);
  const institutionProfile = resolved ?? (savedInstitution?.kind === 'institution' ? {
    ...savedInstitution, types: [], aliases: [], relationships: [], source: savedInstitution.ror ? 'ROR' as const : 'OpenAlex' as const,
  } : undefined);
  const researcherName = mode === 'researcher' ? name : undefined;
  const scope = filters.scope, topicId = selectedTopic?.id, { country, sort } = filters;
  const runAuthors = authors.run, resetAuthors = authors.reset;
  useEffect(() => {
    if ((topicTask && institutionKey && (!institutionId || !topicId)) || (!institutionId && !researcherName && !topicId)) { resetAuthors(); return; }
    void runAuthors(signal => searchScholars({ institution: institutionId, name: researcherName,
      topic: topicId ? { scope, id: topicId } : undefined, country, sort }, 1, signal, size));
  }, [topicTask, institutionKey, institutionId, researcherName, topicId, scope, country, sort, size, runAuthors, resetAuthors]);

  useEffect(() => {
    if (!route.author && profileWasOpen.current) { restoreTrigger.current?.focus({preventScroll:true}); window.scrollTo(0,scroll.current); }
    profileWasOpen.current = Boolean(route.author);
  }, [route.author]);

  function remember(term: string) {
    const next = [term, ...recent.filter(item => item !== term)].slice(0, 5);
    setRecent(next);
    try { localStorage.setItem('atlas-scholar-recent', JSON.stringify(next)); } catch { /* History is optional. */ }
  }

  function chooseSuggestion(item: ScholarSuggestion) {
    setQuery(item.name);
    remember(item.name);
    if (item.institution) selectInstitution(item.institution);
    else if (mode === 'researcher') navigate({ institution: institutionKey, author: item.id });
    else setFilters(current => ({ ...current, topic: item, scope: 'topic' }));
  }

  function pickDiscipline(field: { id: string; name: string }) {
    setFilters(current => ({ ...current, topic: { ...field, field }, scope: 'field' }));
    void disciplineSuggestions.run(signal => disciplineTopics(field.id, signal));
  }

  function selectInstitution(item: Institution) {
    setRecentInstitution(item);
    setMapped(undefined);
    setConfirmed(item.openAlex ? item : undefined);
    navigate({ institution: item.ror ?? item.openAlex });
  }

  function switchMode(next: Mode) {
    setMode(next); setQuery(''); setName(''); setFilters(defaultFilters);
    setConfirmed(undefined); setMapped(undefined); setRecentInstitution(undefined);
    institutions.reset(); topics.reset(); authors.reset(); disciplineSuggestions.reset();
    analyses.reset(); setAnalysisRun([]); setCohortSort(false);
    if (institutionKey) navigate({});
  }

  function search(event: FormEvent) {
    event.preventDefault();
    const term = query.trim();
    if (term.length < 2) return;
    remember(term);
    if (mode === 'institution') {
      setConfirmed(undefined); setMapped(undefined); setRecentInstitution(undefined);
      if (institutionKey) navigate({});
      void institutions.run(signal => findInstitutions(term, signal));
    } else if (mode === 'researcher') {
      if (name === term) void authors.run(signal => searchScholars({ name: term, country, sort, topic: topicId ? { scope, id: topicId } : undefined }, 1, signal, size));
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
        topic: topicId ? { scope, id: topicId } : undefined }, previous.page + 1, signal, size);
      return { ...next, skipped: previous.skipped + next.skipped, records: [...new Map([...previous.records, ...next.records].map(item => [item.id, item])).values()] };
    }, true);
  }

  function analyze(ids: string[]) {
    setAnalysisRun(ids);
    void analyses.run(async signal => {
      for (const id of ids) {
        await analyzeScholarSample(id, signal);
        signal.throwIfAborted();
        setAnalysisRun(remaining => remaining.filter(item => item !== id));
      }
      return ids;
    }, true);
  }

  const records = authors.data?.records ?? [];
  const batch = records.filter(item => !cachedSummary(item.id)).slice(0, 5).map(item => item.id);
  const comparable = records.filter(item => {
    const summary = cachedSummary(item.id);
    return summary?.kind === 'sample' && Boolean(summary.stats.dataset) && !summary.stats.unavailable && summary.stats.eligible > 0;
  });
  const editions = new Set(comparable.map(item => JSON.stringify(cachedSummary(item.id)?.stats.dataset)));
  const showSorted = cohortSort && editions.size === 1 && comparable.length > 1;
  const display = showSorted ? [...comparable].sort((a, b) =>
    (cachedSummary(b.id)?.stats.quartileCounts.Q1.official ?? 0) - (cachedSummary(a.id)?.stats.quartileCounts.Q1.official ?? 0)) : records;
  const landing = !institutionKey && !researcherName && !selectedTopic && !institutions.data && !topics.data;

  const institutionAction = (item: Institution) => <ScholarBookmarkButton item={institutionBookmark(item)} actions={actions} />;
  const savedProfile = actions.bookmarks.find(item => item.kind === 'researcher' && item.id === route.author);
  const fallback = savedProfile?.kind === 'researcher' ? {
    id: savedProfile.id, name: savedProfile.name, orcid: savedProfile.orcid,
    topics: [], affiliations: [],
  } : undefined;
  const starting = guided && !chosen && landing;
  return <section className="scholar-explorer" aria-label={bn?'গবেষক ও প্রতিষ্ঠান খুঁজুন':'Scholar Explorer'}>
    {route.author && <ScholarProfile key={route.author + (route.task ?? '')} id={route.author} task={guided ? route.task : undefined} suggested={suggested} initial={profilePreview?.id === route.author ? profilePreview : fallback}
      onBack={() => navigate({ institution: institutionKey })} {...actions} />}
    <div hidden={Boolean(route.author)} className="scholar-discovery">
      {institutionProfile && <section className="panel scholar-institution-hero">
        <InstitutionArtwork />
        <div><p className="eyebrow">{bn?'অনুসন্ধান / প্রতিষ্ঠান':'Discover / Institutions'}</p><h2>{institutionProfile.name}</h2><InstitutionRank item={institutionProfile}/>{institutionAction(institutionProfile)}
          <p>{[institutionProfile.city, institutionProfile.country, institutionProfile.types[0]].filter(Boolean).join(' · ')}</p>
          {institutionProfile.website && <a href={institutionProfile.website} target="_blank" rel="noreferrer">{studyLabel("Official website")}</a>}
          <details><summary>{studyLabel("Institution sources")}</summary><p>{bn?'প্রকাশনায় পাওয়া তথ্য দিয়ে গবেষকের সঙ্গে প্রতিষ্ঠানের সম্পর্ক দেখানো হয়েছে। এটি প্রতিষ্ঠানের কর্মীদের তালিকা নয়।':scholarAffiliationNote}</p>
            <p className="scholar-external">{institutionProfile.ror && <a href={institutionProfile.ror} target="_blank" rel="noreferrer">{bn?'ROR রেকর্ড':'ROR record'}</a>}
              {institutionProfile.openAlex && <a href={'https://openalex.org/' + institutionProfile.openAlex} target="_blank" rel="noreferrer">OpenAlex · {institutionProfile.openAlex}</a>}</p>
          </details>
        </div>
      </section>}
      {starting && <section className="gs-choices">
        <h2>{bn?'কাকে খুঁজতে চান?':'Who would you like to find?'}</h2>
        <div>{([['researcher',Users,'Find a researcher','নাম দিয়ে গবেষক খুঁজুন'],
          ['institution',Building2,'Find researchers at a university','বিশ্ববিদ্যালয় দিয়ে গবেষক খুঁজুন'],
          ['topic',Tags,'Find researchers on a topic','বিষয় দিয়ে গবেষক খুঁজুন']] as const).map(([id,Icon,en,local])=>
          <button key={id} type="button" onClick={()=>{switchMode(id);choose(true);}}><Icon size={26} aria-hidden="true"/>{bn?local:en}</button>)}</div>
      </section>}
      {guided && <details className="gs-help"><summary>{bn?'গবেষকের তথ্য কীভাবে বুঝবেন?':help?'বাংলা সাহায্য':'What do the numbers mean?'}</summary>
        <p lang={bn||help?'bn':'en'}>{bn||help?'উদ্ধৃতি (citation) দেখায় অন্য কাজে কতবার একটি প্রকাশনার উল্লেখ আছে। এইচ-সূচক (h-index) ৫ হলে অন্তত ৫টি কাজে প্রতিটিতে ৫ বার বা তার বেশি উদ্ধৃতি আছে। জার্নালের তালিকা থেকে কোথায় লেখা প্রকাশিত হয়েছে বোঝা যায়। এগুলো দিয়ে একা গবেষণার মান বিচার করা যায় না।':'Citations count how often other works mention a publication. An h-index of 5 means at least 5 works each have at least 5 citations. The journal portfolio shows where articles appeared. These numbers alone cannot tell you how good the research is.'}</p>
      </details>}
      {!starting && <section className="panel scholar-search" aria-label={bn?'প্রতিষ্ঠান ও গবেষক খুঁজুন':'Find institutions and researchers'}>
        <div className="scholar-modes" role="group" aria-label={bn?'যা দিয়ে খুঁজবেন':'Find by'}>
          {modes.map(({ id, title, icon: Icon }) => <button type="button" className="button secondary"
            key={id} aria-pressed={mode === id} onClick={() => switchMode(id)}><Icon size={17} aria-hidden="true" />{bn?{institution:'প্রতিষ্ঠান',researcher:'গবেষক',topic:'বিষয়'}[id]:title}</button>)}
        </div>
        {guided && mode==='institution' && prefs.university && <button className="text-button" type="button" onClick={()=>setQuery(prefs.university)}>{bn?'আমার বিশ্ববিদ্যালয়ের নাম বসান':'Use my university name'}</button>}
        {topicTask && mode==='topic' && <p>{bn?'শব্দগুলো বদলে খুঁজুন। OpenAlex-এর একটি বিষয় বেছে নিলে সেই বিষয়ের গবেষক দেখা যাবে।':'Edit the keywords and search. Choose a matching OpenAlex topic to see researchers.'}</p>}
        <ScholarSearchBox autoFocus={guided && chosen} key={mode} mode={mode} label={bn ? {institution:'প্রতিষ্ঠানের নাম', researcher:'গবেষকের নাম', topic:'বিষয়ের শব্দ'}[mode] : currentMode.label} placeholder={bn ? {institution:'যেমন University of Dhaka', researcher:'যেমন Edward F. Gilman', topic:'যেমন Urban forestry'}[mode] : currentMode.placeholder}
          query={query} change={setQuery} submit={search} choose={chooseSuggestion} />
      </section>}
      {landing && (!guided || chosen && mode==='institution') && <ScholarLanding explore={selectInstitution} bookmark={institutionAction} />}
      {((landing && (!guided || chosen && mode==='topic')) || (!resolved && selectedTopic)) && <ScholarDisciplines selected={filters.scope === 'field' ? selectedTopic?.id : undefined} choose={pickDiscipline} />}
      {resolved && <details className="scholar-discipline-disclosure"><summary>{studyLabel("Browse this institution by discipline")}</summary>
        <ScholarDisciplines selected={filters.scope === 'field' ? selectedTopic?.id : undefined} choose={pickDiscipline} />
      </details>}
      {filters.scope === 'field' && selectedTopic && <div className="button-row" role="group" aria-label="Topics in this discipline">
        {disciplineSuggestions.pending && <p role="status">{bn?'সম্পর্কিত বিষয় খোঁজা হচ্ছে…':'Finding related topics…'}</p>}
        {disciplineSuggestions.error && <p role="status">{disciplineSuggestions.error}</p>}
        {disciplineSuggestions.data?.map(topic => <button type="button" key={topic.id} className="button secondary small"
          onClick={() => setFilters({ ...filters, topic, scope: 'topic' })}>{topic.name}</button>)}
      </div>}
      {!starting && landing && recent.length > 0 && <section className="scholar-browse"><div className="scholar-list-heading"><h2>{studyLabel("Recent searches")}</h2>
        <button className="text-button" type="button" onClick={() => { setRecent([]); try { localStorage.removeItem('atlas-scholar-recent'); } catch { /* Optional history. */ } }}>{studyLabel("Clear history")}</button></div>
        <div className="button-row">{recent.map(term => <button type="button" className="button secondary" key={term} onClick={() => setQuery(term)}>{term}</button>)}</div></section>}
      {(institutions.pending || topics.pending || resolution.pending) && <p role="status">{bn?'তথ্য খোঁজা হচ্ছে…':'Searching scholarly records…'}</p>}
      {[institutions.error, topics.error, resolution.error].filter(Boolean).map(error => <p key={error} role="alert">{error}</p>)}
      {!institutionKey && institutions.data && (institutions.data.length ? <section aria-label="Institution matches">
        <h2>{studyLabel("Choose an institution")}</h2><InstitutionOptions bookmark={institutionAction} institutions={institutions.data} onSelect={selectInstitution} />
      </section> : <p role="status">{bn?'প্রতিষ্ঠান পাওয়া যায়নি। পুরো নাম বা অন্য বানান দিয়ে চেষ্টা করুন।':'No institutions found. Try the full name or an alternative spelling.'}</p>)}
      {institutionKey && resolution.data?.length === 0 && <p role="status">{bn?'OpenAlex-এ এই প্রতিষ্ঠানটি শনাক্ত করা যায়নি। অন্য প্রতিষ্ঠান বা গবেষকের নাম দিয়ে খুঁজুন।':'Atlas couldn’t confirm an OpenAlex match for this institution. Search for a researcher by name or try another institution.'}</p>}
      {!activeInstitution && (resolution.data?.length ?? 0) > 1 && <section aria-label="OpenAlex institution matches">
        <h2>{studyLabel("Confirm an OpenAlex match")}</h2><InstitutionOptions bookmark={institutionAction} institutions={resolution.data!} onSelect={item => {
          setMapped(item); setRecentInstitution(item); navigate({ institution: item.openAlex });
        }} />
      </section>}
      {topics.data && !filters.topic && (topics.data.length ? <section><h2>{studyLabel("Choose a topic")}</h2><ul className="scholar-results">
        {topics.data.map(topic => <li key={topic.id} className="panel scholar-option"><button type="button" className="text-button"
          onClick={() => setFilters({ ...filters, topic, scope: 'topic' })}>{topic.name}</button><p className="muted">{topic.field?.name}</p></li>)}
      </ul></section> : <p role="status">{studyLabel("No OpenAlex topics found. Try related keywords.")}</p>)}
      {(!topicTask || !institutionKey || (institutionId && topicId)) && (resolved || researcherName || selectedTopic) && <section aria-label={studyLabel("Researchers")} className="scholar-list">
        <div className="scholar-list-heading"><div>
          <h2>{studyLabel("Researchers")}</h2><BatchSize label="Researchers" value={size} change={setSize}/>
          {selectedTopic && <p className="muted">{bn?'গবেষকের বিষয়':'Researcher associations'} · {selectedTopic.name}</p>}
          {country && <p className="muted">{bn?'প্রতিষ্ঠানের দেশ':'Affiliation country'} · {new Intl.DisplayNames(['en'], { type: 'region' }).of(country)}</p>}
        </div><div className="scholar-actions">
          <label className="scholar-inline-sort">{bn?'সাজান':'Sort'} <select value={sort} onChange={event => { setCohortSort(false); setFilters({ ...filters, sort: event.target.value as ScholarFilters['sort'] }); }}>
            <option value="default">{studyLabel("OpenAlex default")}</option><option value="citations">{studyLabel("Lifetime citations")}</option><option value="publications">{studyLabel("Lifetime publications")}</option>
          </select></label>
          <button className="button secondary" type="button" aria-haspopup="dialog" onClick={() => setFilterOpen(true)}><Filter size={17} aria-hidden="true" />{studyLabel("Filters")}</button>
        </div></div>
        {(selectedTopic || country || sort !== 'default') && <div className="button-row">
          {selectedTopic && <button className="button secondary small" type="button" onClick={() => setFilters({ ...filters, topic: undefined })}>{studyLabel("Remove")} {selectedTopic.name}</button>}
          {country && <button className="button secondary small" type="button" onClick={() => setFilters({ ...filters, country: '' })}>{studyLabel("Remove country")}</button>}
          <button className="text-button" type="button" onClick={() => { setFilters(defaultFilters); setCohortSort(false); }}>{studyLabel("Clear filters")}</button>
        </div>}
        {records.length > 0 && <div className="button-row">
          {batch.length > 0 && !analyses.pending && <button type="button" className="button secondary" onClick={() => analyze(batch)}>{bn?'দৃশ্যমান গবেষকদের কাজ বিশ্লেষণ করুন':'Analyze visible researchers'} ({batch.length})</button>}
          {analyses.pending && <button type="button" className="button secondary" onClick={() => { analyses.reset(); setAnalysisRun([]); }}>{studyLabel("Cancel analysis")}</button>}
          {comparable.length > 1 && editions.size === 1 && <button type="button" className="button secondary" aria-pressed={showSorted}
            onClick={() => setCohortSort(!cohortSort)}>Sort analyzed samples by official C-Q1</button>}
        </div>}
        {analyses.error && <p role="alert">{analyses.error}</p>}
        {showSorted && <p className="muted">{display.length} comparable samples from loaded results · remaining researchers are hidden in this view.</p>}
        {authors.pending && <p role="status">{bn?'গবেষকের তথ্য আসছে…':'Loading researchers…'}</p>}
        {authors.error && <p role="alert">{authors.error}{!authors.data && <button type="button" className="text-button" onClick={() => void authors.run(signal =>
          searchScholars({ institution: institutionId, name: researcherName, country, sort, topic: topicId ? { scope, id: topicId } : undefined }, 1, signal, size))}>{studyLabel("Retry researchers")}</button>}</p>}
        {authors.data && <p role="status">{bn ? (authors.data.records.length ? authors.data.records.length + ' জন গবেষক দেখানো হচ্ছে' : 'মিল পাওয়া যায়নি। আরও সাধারণ শব্দ দিয়ে খুঁজুন।') : authors.data.records.length ? format.format(authors.data.records.length) + ' loaded' + (authors.data.total == null ? '' : ' of ' + format.format(authors.data.total)) : 'No matching researchers. Try broadening your search.'}
          {authors.data.skipped > 0 && (bn?' · উৎসের কিছু তথ্য পড়া যায়নি।':' · Some provider records could not be read.')}</p>}
        <ul className="scholar-results">{display.map(scholar => <li className="panel scholar-card" key={scholar.id}>
          <div className="scholar-card-title"><ScholarPortrait key={scholar.id} scholar={scholar} /><div><h3>{scholar.name}</h3>
            <p className="muted">{cardAffiliations(scholar, institutionId) || (bn?'প্রতিষ্ঠানের তথ্য নেই':'Affiliation unavailable')}</p>
            {scholar.topics.length > 0 && <p className="scholar-card-topics">{scholar.topics.slice(0, 2).map(topic => topic.name).join(' · ')}</p>}
            {records.some(item => item.id !== scholar.id && item.name === scholar.name) && <small>OpenAlex · {scholar.id}</small>}
          </div></div>
          <ScholarMetrics scholar={scholar} />
          <ScholarQuickPortfolio summary={cachedSummary(scholar.id)} analyze={() => analyze([scholar.id])}
            pending={analyses.pending && analysisRun.includes(scholar.id)} disabled={analyses.pending} name={scholar.name} />
          <div className="button-row"><ScholarBookmarkButton item={researcherBookmark(scholar)} actions={actions} />
          <button className="button secondary" type="button" aria-label={(bn?'গবেষক দেখুন ':'View researcher ') + scholar.name + ' ' + scholar.id}
            onClick={event => { scroll.current = window.scrollY; restoreTrigger.current = event.currentTarget; setProfilePreview(scholar); navigate({ institution: institutionKey, author: scholar.id }); }}>{studyLabel("View researcher")}</button></div>
        </li>)}</ul>
        {authors.data && hasScholarPage(authors.data) && <button className="button secondary" type="button" onClick={nextPage} disabled={authors.pending}>{studyLabel("Load more researchers")}</button>}
        {authors.data?.page === scholarPageLimit && <p className="muted">Atlas displays up to {size * scholarPageLimit} provider records. Refine your search for more.</p>}
      </section>}
      <p className="scholar-attribution muted">{studyLabel("Institution identities from")} <a href="https://ror.org/" target="_blank" rel="noreferrer">ROR</a>{bn?' · গবেষক ও প্রকাশনার তথ্য ':' · Researcher and publication records from '}<a href="https://openalex.org/" target="_blank" rel="noreferrer">OpenAlex</a></p>
    </div>
    {filterOpen && <ScholarFilterDialog initial={filters} close={() => setFilterOpen(false)} apply={next => {
      setFilters(next); setFilterOpen(false);
    }} />}
  </section>;
}
