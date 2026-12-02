import { useEffect, useState } from 'react';
import { CalendarDays, Plus, ShieldCheck } from 'lucide-react';
import { External } from '@/components/shared/External';
import { ConferenceDiscovery } from './ConferenceDiscovery';
import { conferences, curatedCatalogue, disciplines, localDateKey, savedConferencesSchema, showDate, type Conference } from '@/lib/conferences';
import { catalogueCountries, conferenceFilterError, conferenceFormats, emptyConferenceFilters, filterConferences, updateTrackedConference, type ConferenceFilters } from '@/lib/conference-filters';
import './conference-planner.css';
import { ConferenceEventEditor } from './ConferenceEventEditor';
import { ConferenceCard } from './ConferenceCard';

const storageKey = 'research-atlas-conference-tracker-v1';

type Region = Conference['region'];

type View = Region | 'saved' | 'all';

const views: { value: View; label: string }[] = [
  { value: 'all', label: 'All events' }, { value: 'bangladesh', label: 'Bangladesh' },
  { value: 'international', label: 'International' }, { value: 'saved', label: 'My tracker' },
];
const pageSize = 6;
const catalogueById = new Map(conferences.map(event => [event.id, event]));

function readTracker() {
  try {
    const original = localStorage.getItem(storageKey);
    const items = savedConferencesSchema.parse(JSON.parse(original ?? '[]'));
    return { items, original, readable: true };
  } catch { return { items: [], original: null, readable: false }; }
}

export function ConferencePlanner() {
  const [workspace, setWorkspace] = useState<'curated' | 'discover'>('curated');
  const [discoveryRegion, setDiscoveryRegion] = useState<Region>('bangladesh');
  const [view, setView] = useState<View>('all');
  const [today, setToday] = useState(localDateKey);
  const [tracker, setTracker] = useState(readTracker);
  const saved = tracker.items;
  const [filters, setFilters] = useState(emptyConferenceFilters);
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
    conferences.filter(event => view === 'all' || event.region === view);
  const filtered = filterConferences(records, filters, today);
  const filterError = conferenceFilterError(filters);
  const latestCheck = conferences.reduce((latest, event) => (event.checked ?? '') > latest ? event.checked! : latest, '');
  function changeFilters(patch: Partial<ConferenceFilters>) {
    setFilters(previous => ({ ...previous, ...patch }));
    setLimit(pageSize);
  }
  function resetFilters() { setFilters(emptyConferenceFilters); setLimit(pageSize); }
  function openDirectories() { if (view === 'bangladesh' || view === 'international') setDiscoveryRegion(view); setWorkspace('discover'); }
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
      <div><h1>Conference discovery</h1><p>Search organizer listings and track event dates and deadlines.</p></div>
    </div>
    <div className="conference-tabs" role="group" aria-label="Conference workspace"><button type="button" aria-pressed={workspace === 'curated'} onClick={() => setWorkspace('curated')}>Curated events and tracker</button><button type="button" aria-pressed={workspace === 'discover'} onClick={openDirectories}>Discover directories</button></div>
    <div className="conference-workspace-panel" hidden={workspace !== 'curated'}>
    <div className="conference-toolbar">
      <div className="conference-tabs" role="group" aria-label="Conference region or tracker">{views.map(item => <button key={item.value} type="button" aria-pressed={view === item.value} onClick={() => { setView(item.value); resetFilters(); setEditor(null); }}>{item.label}{item.value === 'saved' ? ` (${saved.length})` : ''}</button>)}</div>
      {view === 'saved' && <button type="button" className="button" onClick={() => setEditor('new')}><Plus size={17} aria-hidden="true" /> Add my event</button>}
    </div>
    {message && <p role="status" className="conference-status">{message}</p>}
    {view === 'saved' && !tracker.readable && <p role="alert">This browser could not read your saved tracker. Saving is disabled to protect its contents.</p>}
    {view === 'saved' && editor && <ConferenceEventEditor key={editor === 'new' ? 'new' : editor.id} event={editor === 'new' ? undefined : editor} today={today}
      onCancel={() => setEditor(null)} onRemove={() => { if (editor !== 'new' && saveTracker(saved.filter(item => item.id !== editor.id), 'Event removed from your tracker.')) setEditor(null); }}
      onSave={entry => { if (saveTracker([...saved.filter(item => item.id !== entry.id), entry], 'Event saved on this device.')) setEditor(null); }} />}
    <label className="conference-query">{view === 'saved' ? 'Search my tracked events' : 'Search curated conferences'}<input type="search" maxLength={200} value={filters.query} onChange={event => changeFilters({ query: event.target.value })} placeholder="Name, topic, organizer or city" /></label>
    <div className="conference-filters conference-filters-grid">
      <label>Country<select aria-label="Country" value={filters.country} onChange={event => changeFilters({ country: event.target.value })}><option value="">All countries</option>{catalogueCountries(records).map(([code, name]) => <option value={code} key={code}>{name}</option>)}</select></label>
      <label>Discipline<select aria-label="Discipline" value={filters.discipline} onChange={event => changeFilters({ discipline: event.target.value })}><option value="">All disciplines</option>{disciplines.map(name => <option key={name}>{name}</option>)}</select></label>
      <label>Event format<select aria-label="Event format" value={filters.format} onChange={event => changeFilters({ format: event.target.value })}><option value="">All formats</option>{Object.entries(conferenceFormats).map(([value, name]) => <option value={value} key={value}>{name}</option>)}</select></label>
      <label>Sort by<select aria-label="Sort by" value={filters.sort} onChange={event => changeFilters({ sort: event.target.value })}><option value="event">Conference date</option><option value="relevance">Search relevance</option><option value="deadline">Nearest submission deadline</option></select></label>
    </div>
    <details className="conference-date-filters"><summary>Dates and deadlines</summary><div className="conference-filters conference-filters-grid">
      <label>From date<input type="date" value={filters.from} onChange={event => changeFilters({ from: event.target.value })} /></label>
      <label>Through date<input type="date" value={filters.through} onChange={event => changeFilters({ through: event.target.value })} /></label>
      <label className="conference-checkbox"><input type="checkbox" checked={filters.open} onChange={event => changeFilters({ open: event.target.checked })} /> Submission open</label>
      <label className="conference-checkbox"><input type="checkbox" checked={filters.showPast} onChange={event => changeFilters({ showPast: event.target.checked })} /> Show past events</label>
    </div></details>
    {filterError && <p role="alert">{filterError}</p>}
    {!curatedCatalogue.accepted && view !== 'saved' && <p className="error" role="alert">The curated catalogue could not be loaded. Try the organizer directories.</p>}
    <div className="conference-toolbar">
      <p className="conference-curated-count" role="status">{filtered.length} matching · {Math.min(limit, filtered.length)} shown</p>
      <button type="button" className="text-button" onClick={resetFilters}>Reset filters</button>
    </div>
    <p className="conference-muted conference-freshness">
      {view === 'saved' ? 'Saved on this device. Calendar exports are separate copies.' : <>{records.length} curated {view === 'all' ? '' : view === 'bangladesh' ? 'Bangladesh ' : 'international '}events in this release{latestCheck && ` · Latest source check ${showDate(latestCheck)}`}. Updated with releases.</>}
    </p>
    {filtered.length > 0 ? <div className="conference-grid">{filtered.slice(0, limit).map(event => <ConferenceCard event={event} today={today} key={event.id}
      isSaved={saved.some(item => item.id === event.id)} inTracker={view === 'saved'}
      onEdit={() => setEditor(event)} onSave={() => { if (!saved.some(item => item.id === event.id)) saveTracker([...saved, event], 'Conference saved to My tracker.'); }} />)}</div>
      : <p className="conference-empty">{view === 'saved' ? saved.length ? 'No matching events in your tracker. Clear your filters or show past events.' : 'Save a listing or add your own event to start your tracker.' : 'No matches in our curated list with these filters. This does not mean no conferences exist. Clear the filters or discover more sources below.'}</p>}
    {filtered.length > limit && <button type="button" className="button secondary" onClick={() => setLimit(limit + pageSize)}>Load more conferences</button>}
    {view !== 'saved' && <section className="conference-broader-next"><h2>Looking for more events?</h2><button type="button" className="button secondary" onClick={openDirectories}>Discover beyond this list</button></section>}
    </div>
    <div className="conference-workspace-panel" hidden={workspace !== 'discover'}><ConferenceDiscovery region={discoveryRegion} onRegionChange={setDiscoveryRegion} onAddLead={addDiscoveredLead} /></div>
    <aside className="conference-safety">
      <ShieldCheck size={24} aria-hidden="true" /><div><h2>Check before you pay or submit</h2>
        <ol><li>Find the event on the organizer’s own site and match the name, venue and dates.</li><li>Confirm the committee, fees, review process and publication terms.</li><li>For indexing claims, check the relevant proceedings or database. An event listing alone does not establish indexing.</li></ol>
        <External href="https://thinkcheckattend.org/conference-checker/">Open the Think. Check. Attend. checker</External>
      </div>
    </aside>
  </section>;
}
