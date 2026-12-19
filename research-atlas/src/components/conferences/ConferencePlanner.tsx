import {useStudyLabels,useStudyText} from '@/components/guided/studyLabels';
import { useGuided } from '../guided/context';
import { ConferencePrep } from './ConferencePrep';
import { useEffect, useRef, useState } from 'react';
import { CalendarDays, CircleHelp, Clock, Globe, List, Plus, ShieldCheck, SlidersHorizontal, Sparkles } from 'lucide-react';
import { External } from '@/components/shared/External';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import type { Project } from '@/lib/model';
import { useConferenceFeed } from './useConferenceFeed';
import { ConferenceSchedule } from './ConferenceSchedule';
import { ConferenceDiscovery } from './ConferenceDiscovery';
import { conferences, curatedCatalogue, shiftDate, shiftMonths, disciplines, localDateKey, savedConferencesSchema, showDate, conferenceTrackerKey as storageKey, type Conference } from '@/lib/conferences';
import { catalogueCountries, conferenceFilterError, conferenceFormats, conferenceScheduleChanged, eventKind, emptyConferenceFilters, filterConferences, filterPendingConferences, submissionLabels, updateTrackedConference, type ConferenceFilters } from '@/lib/conference-filters';
import './conference-planner.css';
import { ConferenceEventEditor } from './ConferenceEventEditor';
import { ConferenceCard } from './ConferenceCard';
import { ConferenceComparison } from './ConferenceComparison';
import { databaseKey, publicationOutlets, publicationRoles, publisherName } from '@/lib/conference-publications';

const indexingStatuses = ['exact edition', 'series only', 'previous edition', 'organizer intention', 'submitted', 'unverified', 'discontinued', 'conflicting'];
const sortOptions = {
  event: 'Conference date', relevance: 'Search relevance', deadline: 'Nearest submission deadline',
  publication: 'Publication evidence strength', 'current-publication': 'Current-edition publication first',
  remote: 'Remote presentation first',
};

function sortedChoices(values: string[]) {
  return [...new Set(values)].sort((a,b) => a.localeCompare(b));
}

type Region = Conference['region'];

type View = Region | 'saved' | 'all';

const views: { value: View; label: string }[] = [
  { value: 'all', label: 'All events' }, { value: 'bangladesh', label: 'Bangladesh' },
  { value: 'international', label: 'International' }, { value: 'saved', label: 'My tracker' },
];
const pageSize = 12;
const defaultViewKey = 'atlas-conference-start-v1';
type StartView = Exclude<View, 'saved'>;

function readStartView(): StartView {
  try {
    const saved = localStorage.getItem(defaultViewKey);
    if (saved === 'international' || saved === 'all') return saved;
  } catch { /* Bangladesh is the default without persistent preferences. */ }
  return 'bangladesh';
}


function readTracker() {
  try {
    const original = localStorage.getItem(storageKey);
    const items = savedConferencesSchema.parse(JSON.parse(original ?? '[]'));
    return { items, original, readable: true };
  } catch { return { items: [], original: null, readable: false }; }
}

export function ConferencePlanner({project,initialQuery = ''}: {project?: Project; initialQuery?: string; focus?: boolean}) {
  const studyLabel=useStudyLabels();
  const ui=useStudyText();
  const {bn} = useGuided();
  const {feed, warning} = useConferenceFeed();
  const catalogue = feed?.events ?? conferences;
  const catalogueById = new Map(catalogue.map(event => [event.id,event]));
  const [layout,setLayout] = useState('List');
  const [tool, setTool] = useState<'filters' | 'project' | 'sources' | 'tips' | null>(null);
  const [comparison,setComparison] = useState(false);
  const [selected,setSelected] = useState<Conference>();
  const [personal,setPersonal] = useState(false);
  const [terms,setTerms] = useState([project?.discipline,project?.topic || project?.title].filter(Boolean).join(' '));
  const [workspace, setWorkspace] = useState<'curated' | 'discover'>('curated');
  const directoriesButton = useRef<HTMLButtonElement>(null);
  const [discoveryRegion, setDiscoveryRegion] = useState<Region>('bangladesh');
  const [startView, setStartView] = useState(readStartView);
  const [view, setView] = useState<View>(() => initialQuery ? 'all' : readStartView());
  const [today, setToday] = useState(localDateKey);
  const [tracker, setTracker] = useState(readTracker);
  const saved = tracker.items;
  const [filters, setFilters] = useState({...emptyConferenceFilters,query:initialQuery});
  const [limit, setLimit] = useState(pageSize);
  const [editor, setEditor] = useState<Conference | 'new' | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const update = () => setToday(localDateKey());
    const timer = window.setInterval(update, 60_000);
    window.addEventListener('focus', update);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', update); };
  }, []);

  function saveTracker(items: Conference[], status: string) {
    if (items.length > 100) { setMessage('The tracker can hold up to 100 conferences. Remove an entry first.'); return false; }
    try {
      if (!tracker.readable || localStorage.getItem(storageKey) !== tracker.original) {
        setMessage('The tracker could not be read or changed in another tab. Copy your edits and reload before saving.');
        return false;
      }
      const original = JSON.stringify(items);
      localStorage.setItem(storageKey, original);
      setTracker({ items, original, readable: true });
      setMessage(status);
      return true;
    } catch { setMessage('This browser could not save the tracker. You can still download calendar entries.'); return false; }
  }

  const records = view === 'saved' ? saved.map(item => updateTrackedConference(item, catalogueById.get(item.id))) :
    catalogue.filter(event => view === 'all' || event.region === view);
  const filtered = filterConferences(records, filters, today);
  const words = terms.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? [];
  const matches = personal ? filtered.flatMap(event => {
    const searchable = [event.title, event.field, event.organizer, ...(event.disciplines ?? []), ...(event.topics ?? [])]
      .join(' ').toLowerCase();
    const word = words.find(term => searchable.includes(term));
    return word ? [{event, word}] : [];
  }).slice(0,3) : [];
  const upcoming = catalogue.filter(e=>e.end>=today && e.status !== 'cancelled' && e.status !== 'postponed');
  const leads = upcoming.filter(e=>e.provenance==='discovery lead').length;
  const society = upcoming.filter(e=>e.provenance==='society calendar').length;
  const pending = feed?.sources.flatMap(source => source.pending) ?? [];
  const pendingEditions = filterPendingConferences(pending, filters, view);
  const countryChoices = catalogueCountries(records);
  const publicationRoutes = tool === 'filters' ? catalogue.flatMap(event => event.publications ?? []) : [];
  const databases = new Map(tool === 'filters' ? catalogue.flatMap(event => (event.indexing ?? []).map(evidence =>
    [databaseKey(evidence.database), evidence.database] as const)) : []);
  for (const event of pending) {
    if (view !== 'saved' && (view === 'all' || view === event.region) && event.countryCode && event.country &&
        !countryChoices.some(([code]) => code === event.countryCode)) countryChoices.push([event.countryCode, event.country]);
  }
  countryChoices.sort((a, b) => a[1].localeCompare(b[1]));
  const filterError = conferenceFilterError(filters);
  const activeFilterCount = Object.entries(filters).filter(([key, value]) => key !== 'query' && value !== emptyConferenceFilters[key as keyof ConferenceFilters]).length;
  const latestCheck = catalogue.reduce((latest, event) => (event.checked ?? '') > latest ? event.checked! : latest, '');
  const updated = view === 'saved' ? new Set(records.filter((event, index) => conferenceScheduleChanged(saved[index], event)).map(event => event.id)) : new Set<string>();
  function setDiscoveryStart(value: StartView) {
    setStartView(value);
    try { localStorage.setItem(defaultViewKey, value); }
    catch { setMessage('This browser could not save the discovery preference.'); }
  }
  function changeFilters(patch: Partial<ConferenceFilters>) {
    setFilters(previous => ({ ...previous, ...patch }));
    setLimit(pageSize);
  }
  function resetFilters() { setFilters(emptyConferenceFilters); setLimit(pageSize); }
  function openDirectories() {
    if (view === 'bangladesh' || view === 'international') setDiscoveryRegion(view);
    setWorkspace('discover');
    requestAnimationFrame(() => directoriesButton.current?.focus());
  }
  function addDiscoveredLead() {
    setWorkspace('curated'); setView('saved');
    resetFilters();
    if (editor) { setMessage('Finish or cancel the current tracker edit before adding another event.'); return; }
    setEditor('new');
    setMessage('Enter the source and dates you checked. This personal entry will not be marked as verified by Atlas.');
  }

  return <section className="conference-planner" aria-label="Conference planner">
    <div className="conference-intro">
      <CalendarDays size={28} aria-hidden="true" />
      <div><h1>{bn?"সম্মেলন খুঁজুন":"Conference discovery"}</h1><p>{bn?"আয়োজক, সমিতি ও অন্যদের দেওয়া তথ্য তুলনা করুন।":"Compare organizer announcements, society listings and community leads."}</p></div>
    </div>
    <div className="conference-tabs conference-workspace-switch" role="group" aria-label="Conference workspace"><button type="button" aria-pressed={workspace === 'curated'} onClick={() => setWorkspace('curated')}>{bn?"তালিকা ও ট্র্যাকার":"Curated events and tracker"}</button><button type="button" aria-pressed={workspace === 'discover'} ref={directoriesButton} onClick={openDirectories}>{bn?"অন্যান্য উৎস":"Discover directories"}</button></div>
    <div className="conference-workspace-panel" hidden={workspace !== 'curated'}>
    <div className="conference-toolbar">
      <div className="conference-tabs conference-region-switch" role="group" aria-label="Conference region or tracker">{views.map(item => <button key={item.value} type="button" aria-pressed={view === item.value} onClick={() => { setView(item.value); resetFilters(); setEditor(null); }}>{bn?({all:'সব',bangladesh:'বাংলাদেশ',international:'আন্তর্জাতিক',saved:'আমার তালিকা'})[item.value]:item.label}{item.value === 'saved' ? ` (${saved.length})` : ''}</button>)}</div>
      {view === 'saved' && <button type="button" className="button" onClick={() => setEditor('new')}><Plus size={17} aria-hidden="true" /> {bn?"সম্মেলন যোগ করুন":"Add my event"}</button>}
    </div>
    {view !== 'saved' && <div className="conference-tabs conference-shortcuts" role="group" aria-label="Conference shortcuts">
      <button type="button" aria-pressed={filters.remote} onClick={() => { if (!filters.remote) setView('all'); changeFilters({ remote: !filters.remote, country: '' }); }}>{bn?"অনলাইনে উপস্থাপনা":"Present online"}</button>
      <button type="button" aria-pressed={filters.submission === 'accepting'} onClick={() => changeFilters({ open: false, submission: filters.submission === 'accepting' ? '' : 'accepting' })}>{bn?"লেখা নিচ্ছে":"Open calls for papers"}</button>
      <button type="button" aria-pressed={Boolean(filters.students)} onClick={() => changeFilters({ students: filters.students ? '' : 'any' })}>{bn?"শিক্ষার্থীদের সুযোগ":"Student opportunities"}</button>
    </div>}
    {view === 'saved' && saved.length > 1 && <button type="button" className="button secondary conference-compare-button" onClick={() => setComparison(true)} aria-haspopup="dialog">{bn?"রাখা সম্মেলন তুলনা করুন":"Compare saved conferences"}</button>}
    {comparison && <ConferenceComparison events={records} today={today} close={() => setComparison(false)} />}
    {saved.length > 0 && <ConferencePrep events={saved.map(e => updateTrackedConference(e, catalogueById.get(e.id)))} today={today} />}
    {message && <p role="status" className="conference-status">{message}</p>}
    {view === 'saved' && !tracker.readable && <p role="alert">This browser could not read your saved tracker. Saving is disabled to protect its contents.</p>}
    {view === 'saved' && editor && <ConferenceEventEditor key={editor === 'new' ? 'new' : editor.id} event={editor === 'new' ? undefined : editor} today={today}
      onCancel={() => setEditor(null)} onRemove={() => { if (editor !== 'new' && saveTracker(saved.filter(item => item.id !== editor.id), 'Event removed from your tracker.')) setEditor(null); }}
      onSave={entry => { if (saveTracker([...saved.filter(item => item.id !== entry.id), entry], 'Event saved on this device.')) setEditor(null); }} />}
    <label className="conference-query">{view === 'saved' ? (bn?"রাখা সম্মেলন খুঁজুন":"Search my tracked events") : (bn?"সম্মেলন খুঁজুন":"Search conferences")}<input type="search" maxLength={200} value={filters.query} onChange={event => changeFilters({ query: event.target.value })} placeholder={bn?"নাম, বিষয়, আয়োজক, প্রকাশক বা শহর":"Title, topic, organizer, publisher or city"} /></label>
    <div className="conference-tool-buttons" role="group" aria-label="Conference tools">
      <button type="button" className="button secondary small" aria-haspopup="dialog" onClick={() => setTool('filters')}><SlidersHorizontal size={16} aria-hidden="true" />{bn?"ফিল্টার":"Filters"}<span className="filter-count">{activeFilterCount}</span></button>
      {project && <button type="button" className="button secondary small" aria-haspopup="dialog" onClick={() => setTool('project')}><Sparkles size={16} aria-hidden="true" />{bn?"আমার প্রকল্প":"For my project"}</button>}
      <button type="button" className="button secondary small" aria-haspopup="dialog" onClick={() => setTool('sources')}><Globe size={16} aria-hidden="true" />{bn?"উৎস":"Sources"}</button>
      <button type="button" className="button secondary small" aria-haspopup="dialog" onClick={() => setTool('tips')}><CircleHelp size={16} aria-hidden="true" />{bn?"সহায়তা":"Search tips"}</button>
    </div>
    <div className="conference-filters conference-filters-grid">
      <label>{bn?"দেশ":"Country"}<select aria-label={bn?"দেশ":"Country"} value={filters.country} onChange={event => changeFilters({ country: event.target.value })}>
        <option value="">{bn?"সব":"Any"}</option>{countryChoices.map(([code, name]) => <option value={code} key={code}>{name}</option>)}
        {records.some(event => !event.countryCode) && <option value="unknown">{bn?"স্থান অজানা":"Location not recorded"}</option>}
      </select></label>
      <label>{bn?"বিষয়":"Discipline"}<select aria-label={bn?"বিষয়":"Discipline"} value={filters.discipline} onChange={event => changeFilters({ discipline: event.target.value })}>
        <option value="">{bn?"সব":"Any"}</option>{disciplines.map(name => <option key={name} value={name}>{ui(name)}</option>)}
      </select></label>
      <label>{bn?"জমার অবস্থা":"Submission status"}<select aria-label={bn?"জমার অবস্থা":"Submission status"} value={filters.open ? 'open' : filters.submission} onChange={event => changeFilters({ open: false, submission: event.target.value })}>
        <option value="">{bn?"সব":"Any"}</option>{Object.entries(submissionLabels).map(([value, name]) => <option key={value} value={value}>{ui(name)}</option>)}
      </select></label>
    </div>
    <div className="conference-results-bar">
      <p className="conference-curated-count" role="status">{bn?filtered.length.toLocaleString('bn-BD'):filtered.length} {bn?'সম্মেলন':filtered.length === 1 ? 'conference' : 'conferences'}</p>
      <button type="button" className="text-button" onClick={resetFilters}>{bn?"ফিল্টার মুছুন":"Reset filters"}</button>
      <div className="conference-tabs conference-layout-switch" role="group" aria-label={ui("Conference layout")}>{([{ name: 'List', Icon: List }, { name: 'Calendar', Icon: CalendarDays }, { name: 'Timeline', Icon: Clock }]).map(({name,Icon})=><button type="button" key={name} aria-pressed={layout===name} onClick={()=>setLayout(name)}><Icon size={16} aria-hidden="true" />{bn?(name==='List'?'তালিকা':name==='Calendar'?'ক্যালেন্ডার':'সময়রেখা'):name}</button>)}</div>
    </div>
    {tool === 'filters' && <AtlasDialog sheet title={bn?"সম্মেলনের ফিল্টার":"Conference filters"} onClose={() => setTool(null)}><div className="conference-tool-panel">
      <section><h3>{bn?"বিস্তারিত ফিল্টার":"Advanced filters"}</h3><div className="conference-filters conference-filters-grid">
      <label>{studyLabel("Default discovery view")}<select value={startView} onChange={e => setDiscoveryStart(e.target.value as StartView)}>{views.filter(item => item.value !== 'saved').map(item => <option key={item.value} value={item.value}>{bn?({all:'সব',bangladesh:'বাংলাদেশ',international:'আন্তর্জাতিক',saved:'আমার তালিকা'})[item.value]:item.label}</option>)}</select></label>
      <label>{studyLabel("Student eligibility")}<select value={filters.students} onChange={e => changeFilters({ students: e.target.value })}><option value="">{studyLabel("All eligibility")}</option><option value="any">{studyLabel("Students welcome")}</option><option value="undergraduates">{studyLabel("Undergraduates explicitly welcome")}</option></select></label>
      <label>{studyLabel("Submission type")}<select value={filters.submissionType} onChange={e => changeFilters({ submissionType: e.target.value })}><option value="">{studyLabel("All submission types")}</option><option value="abstract">{studyLabel("Abstract")}</option><option value="paper">{studyLabel("Full paper")}</option><option value="poster">{studyLabel("Poster")}</option></select></label>
      <label>{studyLabel("Registration fees")}<select value={filters.fee} onChange={e => changeFilters({ fee: e.target.value })}><option value="">{studyLabel("All fee statuses")}</option><option value="published">{studyLabel("Published fees")}</option><option value="free">A free rate is listed</option></select></label>
      <label className="conference-checkbox"><input type="checkbox" checked={filters.onlineSubmission} onChange={e => changeFilters({ onlineSubmission: e.target.checked })} /> Online submission</label>
      <label>{studyLabel("Evidence source")}<select value={filters.provenance} onChange={e=>changeFilters({provenance:e.target.value})}>
        <option value="">{studyLabel("All sources")}</option><option value="organizer">{studyLabel("Organizer confirmed")}</option>
        <option value="society calendar">{studyLabel("Society listed")}</option><option value="discovery lead">{studyLabel("Community leads")}</option>
        {view==='saved' && <option value="personal">{studyLabel("Personal entries")}</option>}
      </select></label>
      <label>{studyLabel("Event type")}<select value={filters.eventType} onChange={e=>changeFilters({eventType:e.target.value})}>
        <option value="">{studyLabel("All academic events")}</option>
        {[...new Set(records.map(eventKind))].sort().map(kind=><option key={kind}>{kind}</option>)}
      </select></label>
      <label>{bn?"ধরন":"Event format"}<select aria-label={bn?"ধরন":"Event format"} value={filters.format} onChange={event => changeFilters({ format: event.target.value })}><option value="">{bn?"সব ধরন":"All formats"}</option>{Object.entries(conferenceFormats).map(([value, name]) => <option value={value} key={value}>{name}</option>)}</select></label>
      <label>{studyLabel("Sort by")}<select value={filters.sort} onChange={event => changeFilters({ sort: event.target.value })}>{Object.entries(sortOptions).map(([key,label]) => <option key={key} value={key}>{label}</option>)}</select></label>
    </div></section>
      <section><h3>{bn?"প্রকাশ ও সূচি":"Publication and indexing"}</h3><div className="conference-filters conference-filters-grid">
      <label>{studyLabel("Publisher or platform")}<select value={filters.publisher} onChange={e => changeFilters({publisher:e.target.value})}><option value="">{studyLabel("All organizations")}</option>{sortedChoices(publicationRoutes.map(p => publisherName(p.organization))).map(name => <option key={name}>{name}</option>)}</select></label>
      <label>{studyLabel("Journal or proceedings")}<select value={filters.outlet} onChange={e => changeFilters({outlet:e.target.value})}><option value="">{studyLabel("All outlets and series")}</option>{sortedChoices(publicationRoutes.flatMap(publicationOutlets)).map(name => <option key={name}>{name}</option>)}</select></label>
      <label>{studyLabel("Publication relationship")}<select value={filters.publicationRole} onChange={e => changeFilters({publicationRole:e.target.value})}><option value="">{studyLabel("All relationships")}</option>{Object.entries(publicationRoles).map(([role,label]) => <option key={role} value={role}>{label}</option>)}</select></label>
      <label>{studyLabel("Publication availability")}<select value={filters.publicationScope} onChange={e => changeFilters({publicationScope:e.target.value})}><option value="">{studyLabel("Any availability")}</option><option value="current">{studyLabel("Current edition announced")}</option><option value="historical">{studyLabel("Previous edition evidence")}</option><option value="unavailable">{studyLabel("Publication details unavailable")}</option></select></label>
      <label>{studyLabel("Indexing database")}<select value={filters.database} onChange={e => changeFilters({database:e.target.value})}><option value="">{studyLabel("All databases")}</option>{[...databases].sort((a,b) => a[1].localeCompare(b[1])).map(([key,name]) => <option key={key} value={key}>{name}</option>)}</select></label>
      <label>{studyLabel("Indexing evidence")}<select value={filters.indexing} onChange={e => changeFilters({indexing:e.target.value})}><option value="">{studyLabel("All evidence statuses")}</option>{indexingStatuses.map(name => <option key={name}>{name}</option>)}</select></label>
    </div></section>
      <section><h3>{bn?"তারিখ ও সময়সীমা":"Dates and deadlines"}</h3><div className="conference-filters conference-filters-grid">
      <label>{studyLabel("From date")}<input type="date" value={filters.from} onChange={event => changeFilters({ from: event.target.value })} /></label>
      <label>{studyLabel("Through date")}<input type="date" value={filters.through} onChange={event => changeFilters({ through: event.target.value })} /></label>
      <label className="conference-checkbox"><input type="checkbox" checked={filters.open} onChange={event => changeFilters({ open: event.target.checked, submission: '' })} /> Upcoming submission deadline</label>
      <label className="conference-checkbox"><input type="checkbox" checked={filters.showPast} onChange={event => changeFilters({ showPast: event.target.checked })} /> Show past events</label>
    </div></section>
      <section><h3>{bn?"পরিকল্পনা":"Planning"}</h3><div className="conference-filters conference-filters-grid">
      <label>{studyLabel("Planning window")}<select value="" onChange={e=>{const period=e.target.value;changeFilters({from:period==='0'?'':today,through:period==='0'?'':period.endsWith('m')?shiftMonths(today,parseInt(period)):shiftDate(today,Number(period))});}}><option value="">{filters.through?'Through '+filters.through:'Select a window'}</option><option value="0">{studyLabel("All announced dates")}</option>{[[30,'30 days'],[90,'90 days'],['6m','6 months'],['12m','12 months'],['24m','24 months'],['36m','36 months']].map(([n,label])=><option key={n} value={n}>{studyLabel("Next")} {label}</option>)}</select></label>
      <label>{studyLabel("Submission deadline through")}<input type="date" value={filters.deadlineThrough} onChange={e=>changeFilters({deadlineThrough:e.target.value})}/></label>
    </div></section>
      {filterError && <p role="alert">{filterError}</p>}
      <div className="conference-actions"><button type="button" className="button secondary" onClick={resetFilters}>{bn?"সব মুছুন":"Clear all"}</button><button type="button" className="button" disabled={Boolean(filterError)} onClick={() => setTool(null)}>{bn?"দেখুন":"Show"} {bn?filtered.length.toLocaleString('bn-BD'):filtered.length} {bn?'সম্মেলন':filtered.length === 1 ? 'conference' : 'conferences'}</button></div>
    </div></AtlasDialog>}
    {tool === 'project' && project && <AtlasDialog sheet title={bn?"আমার প্রকল্প":"For my project"} onClose={() => setTool(null)}><div className="conference-tool-panel"><p className="conference-muted">{project.title}</p><label><input type="checkbox" checked={personal} onChange={e=>setPersonal(e.target.checked)}/> {bn?"এখানেই প্রকল্পের সঙ্গে মিল দেখুন":"Match my project locally"}</label>{personal && <><label>{bn?"শব্দ":"Matching terms"}<input value={terms} onChange={e=>setTerms(e.target.value)}/></label>{matches.length ? matches.map(({event,word})=><p key={event.id}><button className="text-button" onClick={()=>{setTool(null);setSelected(event);}}>{event.title}</button> · Matches “{word}”</p>):<p>{bn?"এই শব্দে মিল নেই।":"No matching terms in these events."}</p>}</>}</div></AtlasDialog>}
    {filterError && tool !== 'filters' && <p role="alert">{filterError}</p>}
    {!curatedCatalogue.accepted && view !== 'saved' && <p className="error" role="alert">The curated catalogue could not be loaded. Try the organizer directories.</p>}
    {view === 'saved' && <p className="conference-muted conference-freshness">Saved on this device. Calendar exports are separate copies.</p>}
    {warning && <p role="status">{warning}</p>}
    {tool === 'sources' && <AtlasDialog sheet title={bn?"সম্মেলনের উৎস":"Conference sources"} onClose={() => setTool(null)}><div className="conference-tool-panel">
      <p className="conference-muted">{catalogue.length} events in the catalogue{latestCheck && ` · Latest source check ${showDate(latestCheck)}`}.</p>
      <p className="conference-muted">Coverage is incomplete. Check organizer details before submitting or paying.</p>
      {pendingEditions.length>0 && <details open><summary>Announced editions awaiting confirmed dates ({pendingEditions.length})</summary>{pendingEditions.map(e=><p key={e.id}><External href={e.url}>{e.title} · {e.edition}</External><br/>{e.reason}</p>)}</details>}
      {feed && <details><summary>Catalogue sources · {feed.sources.filter(s => s.frequency !== 'manual review').length} monitored · {feed.sources.filter(s => s.frequency === 'manual review').length} reviewed</summary><p>Upcoming · {upcoming.length-leads-society} organizer-confirmed · {society} society-listed · {leads} community leads. Verify community dates and submission tracks before planning.</p>
      <p>Scheduled checks retain earlier records during outages. Reviewed editions are checked individually. Community data from <a href="https://github.com/ccfddl/ccf-deadlines">CCFDDL</a> · <a href="./data/ccfddl-LICENSE.txt">MIT license</a></p><p>Refresh attempted <time dateTime={feed.attempted}>{new Date(feed.attempted).toUTCString()}</time> · {feed.sources.filter(s=>['ok','unchanged'].includes(s.status)).length} successful · {feed.sources.filter(s=>!['ok','unchanged'].includes(s.status)).length} failing · {feed.sources.reduce((n,s)=>n+s.pending.length,0)} undated · {catalogueCountries(catalogue).length} identified countries · {new Set(catalogue.flatMap(e=>e.disciplines??[])).size} disciplines · {catalogue.filter(e=>e.end>=today).length} upcoming or ongoing · years {[...new Set(catalogue.map(e=>e.start.slice(0,4)))].sort().join(', ')}</p>{feed.sources.map(s=><p key={s.url}><External href={s.url}>{s.organization}</External> · {s.broad ? "Discovery" : "Edition"} · {s.method} · {s.events.length} dated · {s.pending.length} pending · {s.frequency ?? 'daily'} · {s.status} · last successful check {s.success?.slice(0,10)??'unknown'}</p>)}</details>}
      {!feed && <p className="conference-muted">The packaged catalogue is available; live source diagnostics are unavailable.</p>}
      <button type="button" className="button secondary" onClick={() => {setTool(null);openDirectories();}}>{bn?"আরও উৎস":"Explore additional sources"}</button>
    </div></AtlasDialog>}
    {selected && <AtlasDialog sheet title={bn?"নির্বাচিত সম্মেলন":"Selected conference"} onClose={()=>setSelected(undefined)}><ConferenceCard event={selected} today={today} inTracker={false} isSaved={saved.some(e=>e.id===selected.id)} onEdit={()=>setEditor(selected)} onSave={()=>saveTracker([...saved,selected],'Conference saved to My tracker.')} /></AtlasDialog>}
    {layout!=='List' ? <ConferenceSchedule events={filtered} today={today} timeline={layout==='Timeline'} open={setSelected}/> : filtered.length > 0 ? <div className="conference-grid">{filtered.slice(0, limit).map(event => <ConferenceCard event={event} today={today} key={event.id}
      isSaved={saved.some(item => item.id === event.id)} inTracker={view === 'saved'} scheduleChanged={updated.has(event.id)}
      onEdit={() => setEditor(event)} onSave={() => { if (!saved.some(item => item.id === event.id)) saveTracker([...saved, event], 'Conference saved to My tracker.'); }} />)}</div>
      : <p className="conference-empty">{view === 'saved' ? saved.length ? 'No matching events in your tracker. Clear your filters or show past events.' : 'Save a listing or add your own event to start your tracker.' : pendingEditions.length && layout==='List' ? 'No dated matches. Open Sources to see pending announcements.' : 'No matches in the catalogue with these filters. This does not mean no conferences exist. Clear the filters or discover more sources below.'}</p>}
    {layout==='List' && filtered.length > limit && <button type="button" className="button secondary" onClick={() => setLimit(limit + pageSize)}>{bn?"আরও দেখুন":"Load more conferences"}</button>}
    {view !== 'saved' && <div className="conference-more-sources"><button type="button" className="text-button" onClick={openDirectories}>{bn?"অন্যত্র খুঁজুন":"Discover beyond this list"}</button></div>}
    </div>
    <div className="conference-workspace-panel" hidden={workspace !== 'discover'}><ConferenceDiscovery region={discoveryRegion} onRegionChange={setDiscoveryRegion} onAddLead={addDiscoveredLead} /></div>
    {tool === 'tips' && <AtlasDialog sheet title={bn?"সহায়তা":"Search tips"} onClose={() => setTool(null)}><div className="conference-tool-panel">
    <details><summary>{studyLabel("Conference terms")}</summary><dl>{Object.entries({
      'Call for papers':'An invitation to submit work for review.', Proceedings:'A collection of papers published for a conference.', Indexing:'A database lists a publication or edition.',
      Abstract:'A short summary of your study.', 'Full paper':'The complete manuscript for review.', 'Camera-ready':'The final version prepared for publication.',
      'Special issue':'A journal issue on a theme, usually with its own review.', 'Peer review':'Researchers assess a submission.', 'Author registration':'A registration step required of presenting or publishing authors.',
    }).map(([term,meaning])=><div key={term}><dt>{term}</dt><dd>{meaning}</dd></div>)}</dl></details>
    <aside className="conference-safety">
      <ShieldCheck size={24} aria-hidden="true" /><div><h2>{studyLabel("Check before you pay or submit")}</h2>
        <ol><li>Find the event on the organizer’s own site and match the name, venue and dates.</li><li>Confirm the committee, fees, review process and publication terms.</li><li>For indexing claims, check the relevant proceedings or database. An event listing alone does not establish indexing.</li></ol>
        <External href="https://thinkcheckattend.org/conference-checker/">Open the Think. Check. Attend. checker</External>
      </div>
    </aside>
    </div></AtlasDialog>}
  </section>;
}
