import {bnPaperOrder} from '../guided/DiscoverChoices';
import {useStudyLabels} from '@/components/guided/studyLabels';
import { useGuided } from '@/components/guided/context';
import { BatchCorrections } from './BatchCorrections';
import { useMemo, useState } from 'react';
import { BookOpen, Search, Users, Building2 } from 'lucide-react';
import { collectLibrary, filterLibrary } from '@/lib/atlas-library';
import { paperOrderLabels } from '@/lib/ranking';
import { OrderSelect, PaperOrderHelp, usePaperOrder } from '@/components/shared/publication/RankingControls';
import { LibraryCollections } from './LibraryCollections';
import { matchesCollection, type SavedCollection } from '@/lib/library-collections';
import { ReferenceExchange } from './ReferenceExchange';
import './atlas-library.css';
import type { Props } from './atlas-library-props';
import LibraryScholarBookmarks from './LibraryScholarBookmarks';
import { LibraryRecord } from './LibraryRecord';



export function AtlasLibrary(props: Props) {
  const studyLabel=useStudyLabels();
  const { projects, retained, activeProjectId, ready, onChangeProjects, onCreateProject, onFindPapers } = props;
  const {active:guided,bn,help}=useGuided();
  const { category, onCategory, scholarBookmarks, onOpenScholar } = props;
  const categories = [
    ['papers', BookOpen, 'Papers', 'গবেষণাপত্র'],
    ['researchers', Users, 'Researchers', 'গবেষক'],
    ['institutions', Building2, 'Institutions', 'প্রতিষ্ঠান'],
  ] as const;
  const [options,setOptions]=useState(Boolean(props.resumeImport));
  const tools=!guided || options;
  const [libraryImportOpen, setLibraryImportOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [readingFilter, setReadingFilter] = useState<SavedCollection['reading']>('');
  const [kind, setKind] = useState<SavedCollection['kind']>('');
  const [year, setYear] = useState('');
  const [page, setPage] = useState(0);
  const [importProjectId, setImportProjectId] = useState<string|undefined>(props.resumeImport ? activeProjectId : undefined);
  const [order, setOrder] = usePaperOrder();
  const entries = useMemo(() => collectLibrary(projects, retained), [projects, retained]);
  const recent = useMemo(() => new Set(projects.flatMap(project => project.papers.slice(-10))), [projects]);
  const filtered = useMemo(() => filterLibrary(entries, query, projectFilter, readingFilter, order).filter(entry => matchesCollection(entry, { project: projectFilter, reading: readingFilter, kind, year: year.length === 4 ? year : '' }, recent)), [entries, query, projectFilter, readingFilter, order, kind, year, recent]);
  const pageSize = 20;
  const currentPage = Math.min(page, Math.max(0, Math.ceil(filtered.length / pageSize) - 1));
  const shown = filtered.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
  const activeProject = projects.find(project => project.id === activeProjectId);
  const empty = entries.length === 0;
  const importing = activeProject !== undefined && importProjectId === activeProject.id;
  return <div className="atlas-library"><div className="page-heading"><div><span className="eyebrow">{guided?(bn?'লাইব্রেরি':'Atlas Library'):'YOUR SHARED SOURCE VIEW'}</span><h1>{category !== 'papers' ? (bn ? 'অ্যাটলাস লাইব্রেরি' : 'Atlas Library') : guided?(bn?'কোন গবেষণাপত্রগুলো রেখেছেন?':'What papers have I saved?'):'Atlas Library'}</h1>{!guided && category === 'papers' && <p>Find a saved source once and see every project that uses it.</p>}</div><BookOpen size={28} aria-hidden="true" /></div>
    <nav className="library-categories" aria-label={bn ? 'লাইব্রেরির বিভাগ' : 'Library categories'}>
      {categories.map(([id, Icon, en, bangla]) => <button type="button" key={id}
        className="button secondary small" aria-pressed={category === id} onClick={() => onCategory(id)}>
        <Icon size={16} aria-hidden="true" />{bn ? bangla : en}
      </button>)}
    </nav>
    {category !== 'papers' ? (ready && <LibraryScholarBookmarks category={category} actions={scholarBookmarks} navigate={onOpenScholar} />) : <>
    {help && <details lang="bn"><summary>বাংলা সাহায্য</summary><p>গবেষণাপত্রের সারাংশ দেখতে Preview চাপুন। Use in my research থেকে প্রকল্প বেছে নিন। একটি প্রকল্পের নোট বা সিদ্ধান্ত অন্যটিতে কপি হয় না।</p></details>}
    {guided && ready && <button type="button" className="button secondary" aria-expanded={options} onClick={()=>setOptions(!options)}>{bn?'আমদানি, সাজানো ও ফিল্টার':'Import, sort & organize'}</button>}
    {ready && tools && <button type="button" className="button secondary" aria-expanded={libraryImportOpen} onClick={() => setLibraryImportOpen(open => !open)}>{studyLabel("Import into Library")}</button>}
    {libraryImportOpen && <ReferenceExchange project={{ title: 'Atlas Library', papers: entries.map(entry => entry.paper) }} importOnlyOpen library
      onImport={papers => props.onSaveLibraryPapers(papers.slice(entries.length))} />}
    {ready && empty && <section className="panel" aria-labelledby="library-start-title">
      <h2 id="library-start-title">{guided?(bn?'এখনো কোনো গবেষণাপত্র রাখেননি।':"You haven't saved any papers yet."):'Your Library starts with a source'}</h2>
      <p>{guided ? (bn?'চলুন আপনার বিষয় নিয়ে একটি গবেষণাপত্র খুঁজি।':"Let's find one about your topic.") : activeProject ? <>Find papers to save or import a RIS or BibTeX file into <strong>{activeProject.title}</strong>.</> : 'You can search for papers now. Create a project to save papers or import a RIS or BibTeX file.'}</p>
      <div className="button-row">
        <a className={guided?'button':'button secondary'} href="#paper-search" onClick={onFindPapers}>{guided?(bn?'প্রথম গবেষণাপত্র খুঁজুন':'Find my first paper'):'Find papers'}</a>
        {tools && <>
        <button type="button" className="button secondary" aria-expanded={activeProject ? importing : undefined} aria-haspopup={activeProject ? undefined : 'dialog'} onClick={() => {
          if (activeProject) setImportProjectId(importing ? undefined : activeProject.id);
          else onCreateProject(setImportProjectId);
        }}>{studyLabel("Import references")}</button>
        <button type="button" className="button secondary" aria-haspopup="dialog" onClick={() => onCreateProject()}>{studyLabel("Create project")}</button>
        <a className="text-button" href="#guide?topic=evaluate">{studyLabel("Practice evaluating a source")}</a></>}
      </div>
    </section>}
    {!empty && <section className="panel">{guided ? <p>{bn?'গবেষণাপত্রের নাম ও লেখকের তথ্য মূল ভাষায় দেখানো হচ্ছে।':'Paper titles and author names appear in their original language.'}</p> : <><h2>{studyLabel("All your references")}</h2><p role="status">{entries.length} unique reference{entries.length === 1 ? '' : 's'} in your Library.</p></> }
      <label className="field"><span><Search size={15} aria-hidden="true" />{studyLabel("Search your Library")}</span><input value={query} maxLength={300} onChange={event => { setQuery(event.target.value); setPage(0); }} data-tour="library-search" placeholder={bn?'শিরোনাম, লেখক, DOI, জার্নাল বা ট্যাগ':'Title, author, DOI, journal, or tag'} /></label>
      <div hidden={!tools} className="library-tools"><div className="two-col"><label className="field"><span>{studyLabel("Filter by project")}</span><select value={projectFilter} onChange={event => { setProjectFilter(event.target.value); setPage(0); }}><option value="">{studyLabel("All projects")}</option>{projects.map(project => <option key={project.id} value={project.id}>{project.title}</option>)}</select></label><label className="field"><span>{studyLabel("Filter by reading status")}</span><select value={readingFilter} onChange={event => { setReadingFilter(event.target.value as SavedCollection['reading']); setPage(0); }}><option value="">{studyLabel("Any reading status")}</option><option value="unread">{studyLabel("Unread")}</option><option value="reading">{studyLabel("Reading")}</option><option value="read">{studyLabel("Read")}</option></select></label></div>
      <BatchCorrections shown={shown} projects={projects} onChangeProjects={onChangeProjects} notify={props.notify} />
      <LibraryCollections filters={{ query, project: projectFilter, reading: readingFilter, kind, year }} onChange={filters => {
        setQuery(filters.query); setProjectFilter(filters.project); setReadingFilter(filters.reading); setKind(filters.kind); setYear(filters.year); setPage(0);
      }} />
      <OrderSelect label={bn?'লাইব্রেরি সাজান':'Sort Library'} labels={bn?bnPaperOrder:paperOrderLabels} order={order} onChange={value => { setOrder(value); setPage(0); }} /><PaperOrderHelp />
      <details><summary>{studyLabel("How this Library works")}</summary><p>{bn?'একই DOI বা রেকর্ড আইডির লেখাগুলো একসঙ্গে দেখানো হয়। প্রতিটি প্রকল্পের তথ্য আলাদাভাবে রাখা হয়। অনুসন্ধান থেকে বা RIS ও BibTeX ফাইল দিয়ে লেখা যোগ করতে পারেন।':'Atlas groups records with the same normalized DOI, or the same record identifier when a DOI is missing. One project copy supplies the displayed bibliography; the project records retain their original metadata. Near-matching titles are kept separate. Save papers directly from search or import a RIS or BibTeX file here. Atlas also keeps the bibliographic details of papers that lose their last project link when a project is deleted.'}</p><p>{bn?'নোট, প্রমাণ ও সিদ্ধান্ত প্রতিটি প্রকল্পে আলাদা থাকে। প্রকল্প ও লাইব্রেরির তথ্য রাখতে ব্যাকআপ নামিয়ে নিন।':'Notes, evidence, and screening decisions belong to their projects. Download a workspace backup to keep both project and Library records.'}</p></details></div>
    </section>}
    <div className="library-tools" hidden={!tools}>{activeProject && <ReferenceExchange key={activeProject.id} project={activeProject} importOnlyOpen={empty ? importing : undefined} onImport={papers => onChangeProjects(projects.map(project => project.id === activeProject.id ? { ...project, papers } : project))} />}</div>
    {!empty && <>
      <p role="status">{bn?'মিল পাওয়া '+filtered.length+'টি লেখার মধ্যে '+shown.length+'টি দেখানো হচ্ছে।':<>Showing {shown.length ? currentPage * pageSize + 1 : 0}–{Math.min((currentPage + 1) * pageSize, filtered.length)} of {filtered.length} matching references.</>}</p>
      {!filtered.length && <p className="panel">{bn?'এই শর্তে লেখা পাওয়া যায়নি। আরও সাধারণ শব্দ বা অন্য প্রকল্প বেছে নিন।':'No references match these filters. Try a broader phrase or another project.'}</p>}
      {shown.map(entry => <LibraryRecord key={entry.key} {...props} entry={entry} />)}
      {filtered.length > pageSize && <nav className="button-row" aria-label={bn?'লাইব্রেরির পাতা':'Library pages'}><button type="button" className="button secondary" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>{studyLabel("Previous page")}</button><span>{bn?'পাতা '+(currentPage+1)+' / '+Math.ceil(filtered.length/pageSize):<>Page {currentPage + 1} of {Math.ceil(filtered.length / pageSize)}</>}</span><button type="button" className="button secondary" disabled={(currentPage + 1) * pageSize >= filtered.length} onClick={() => setPage(currentPage + 1)}>{studyLabel("Next page")}</button></nav>}
    </>}
  </>}</div>;
}
