import { useGuided } from '../guided/context';
import { publishingCopy } from './publish-copy';
import { useState, type FormEvent } from 'react';
import { BookOpen, Compass, ListChecks, Plus, Search } from 'lucide-react';
import { ChoiceCards, type AtlasOption } from '@/components/shared/ChoiceCards';
import { External } from '@/components/shared/External';
import { doiWebsiteUrl, sourceLinks } from '@/lib/links';
import { normalizeDoi, safeUrl } from '@/lib/model';
import { checkDoi } from '@/lib/providers';
import { journalOrderLabels, orderJournals } from '@/lib/ranking';
import { JournalFee, OrderSelect, QuartileBadge, useStoredOrder } from '@/components/shared/publication/RankingControls';
import type { Journal, WorkspaceProps } from '@/components/workspace/execution-workspace-types';
import { JournalEditor } from './JournalEditor';
import { OpenAccessLookup } from './OpenAccessLookup';
import { JournalMatch } from './JournalMatch';

type DoiRecord = Awaited<ReturnType<typeof checkDoi>>;
type VenueAction = 'project' | 'topic' | 'compare' | 'manual';
const venueActions: readonly AtlasOption<VenueAction>[] = [
  { value: 'project', label: 'Find journals related to my project', icon: BookOpen },
  { value: 'topic', label: 'Explore journals by subject', icon: Compass },
  { value: 'compare', label: 'Compare shortlisted journals', icon: ListChecks },
  { value: 'manual', label: 'Add a journal manually', icon: Plus },
];

export function PublicationWorkspace({ project, update, onMatch, compare }: WorkspaceProps & { compare?:boolean; onMatch?: (start: 'project' | 'topic') => void }) {
  const {bn} = useGuided();
  const t = publishingCopy(bn);
  const [title, setTitle] = useState('');
  const [doi, setDoi] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [record, setRecord] = useState<DoiRecord>();
  const [action, setAction] = useState<VenueAction|undefined>(compare?'compare':undefined);
  const [journalOrder, setJournalOrder] = useStoredOrder<keyof typeof journalOrderLabels>('atlas-journal-sort-v2', journalOrderLabels, 'quartile');
  const journals = orderJournals(project.journalCandidates, journalOrder);

  function addJournal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || project.journalCandidates.length >= 100) return;
    const candidate: Journal = { id: crypto.randomUUID(), title: title.trim(), url: '', scope: '', cost: '', checks: [], verification: '' };
    update({ journalCandidates: [...project.journalCandidates, candidate] });
    setTitle('');
  }

  async function verifyDoi(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setRecord(undefined);
    setBusy(true);
    try {
      const metadata = await checkDoi(doi);
      normalizeDoi(metadata.DOI);
      setRecord(metadata);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'DOI lookup failed.');
    } finally {
      setBusy(false);
    }
  }

  return <div className="content-grid">
    <div>
      <section className="panel">
        <h2>{t("Build a journal shortlist")}</h2>
        <ChoiceCards label={t("How would you like to start?")} options={venueActions.map(item=>({...item,label:t(item.label)}))} selected={action ? [action] : []} onChoose={value => {
          if (onMatch && (value === 'project' || value === 'topic')) onMatch(value);
          else setAction(value);
        }} />
        {action === 'manual' && <form onSubmit={addJournal}>
          <label className="field"><span>{t("New journal candidate")}</span><input required maxLength={200} value={title} onChange={event => setTitle(event.target.value)} /></label>
          <button className="button" disabled={!title.trim() || project.journalCandidates.length >= 100}><Plus size={16} /> {bn?"যোগ করুন":"Add journal"}</button>
        </form>}
        {project.journalCandidates.length >= 100 && <p>{bn?"১০০টির সীমা পূর্ণ।":"Your shortlist has reached its 100-journal limit."}</p>}
        {journals.length > 0 && <>
          <OrderSelect<keyof typeof journalOrderLabels> label={t("Sort journal shortlist")} labels={bn?{quartile:'POSI · Q1 আগে',citedness:'বেশি উদ্ধৃতি আগে',hIndex:'বেশি h-index আগে',journalFee:'কম ফি আগে',journalFeeHigh:'বেশি ফি আগে',original:'তালিকার ক্রম'}:journalOrderLabels} order={journalOrder} onChange={setJournalOrder} />
          <details><summary>{t("How to compare journals")}</summary><p>{bn?"একই ক্ষেত্রে তুলনা করুন। বিষয়, ফি ও নীতি যাচাই করুন। সূচক না থাকলে শেষে দেখাবে।":"Compare within a field. Check scope, fees and editorial practices separately. Journals missing the selected OpenAlex metric appear last."}</p></details>
        </>}
        {action === 'compare' && !journals.length && <p>{t("Find journals or add one to start comparing.")}</p>}
      </section>
      {(action === 'project' || action === 'topic') && <JournalMatch key={action} project={project} update={update} start={action} />}
      {action === 'compare' && journals.length > 0 && <section className="panel" aria-labelledby="compare-journals">
        <h3 id="compare-journals">{t("Shortlist comparison")}</h3>
        <div className="atlas-choice-grid">{journals.map(journal => {
          const website = safeUrl(journal.url);
          return <article className="panel" key={journal.id}><h4>{journal.title || (bn?"নাম নেই":"Untitled candidate")}</h4>
            <QuartileBadge value={journal.metrics?.journalQuartile} /><JournalFee fee={journal.metrics?.journalFee} />
            <p>{journal.scope || (bn?"বিষয় যাচাই বাকি":"Scope still to check")}</p>
            {journal.matchEvidence && <p>{journal.matchEvidence.articles.length}{bn?"টি লেখা রাখা হয়েছে":" supporting articles saved"}</p>}
            {website && <External href={website}>{t("Journal website")}</External>}
          </article>;
        })}</div>
      </section>}
      {journals.map(journal => <JournalEditor key={journal.id} journal={journal}
        onChange={patch => update({ journalCandidates: project.journalCandidates.map(candidate => candidate.id === journal.id ? { ...candidate, ...patch } : candidate) })}
        onRemove={() => {
          if (window.confirm(bn?`${journal.title||"জার্নাল"} ও যাচাই নোট মুছবেন?`:`Remove ${journal.title || 'this journal'} and its verification notes?`)) {
            update({ journalCandidates: project.journalCandidates.filter(candidate => candidate.id !== journal.id) });
          }
        }}
      />)}
      <details className="panel">
        <summary>{bn?"প্রকাশনা যাচাই":"Check a publication’s identity"}</summary>
        <p>{bn?"Crossref-এ DOI দিয়ে তথ্য যাচাই করুন।":"Look up an article DOI in Crossref to inspect its published metadata."}</p>
        <form onSubmit={verifyDoi}>
          <label className="field"><span>{bn?"লেখার DOI":"Article DOI"}</span><input value={doi} required disabled={busy} maxLength={350} onChange={event => {
            setDoi(event.target.value);
            setError('');
            setRecord(undefined);
          }} placeholder="10.1038/nature12373" /></label>
          <button className="button" disabled={busy}>{busy ? (bn?"যাচাই চলছে…":"Checking…") : (bn?"DOI যাচাই":"Check DOI metadata")} <Search size={16} /></button>
        </form>
        {error && <p className="error" role="alert">{bn?'DOI ও সংযোগ যাচাই করুন।':error}</p>}
        {record && <div className="verification">
          <span className="tag">{bn?"যাচাইকৃত তথ্য · CROSSREF":"VERIFIED METADATA · CROSSREF"}</span>
          <h3>{record.title[0] || (bn?"নাম নেই":"Title not supplied")}</h3>
          <dl>
            <dt>{bn?"জার্নাল বা প্রকাশনা":"Journal / container"}</dt><dd>{record['container-title'].join(', ') || (bn?"তথ্য নেই":"Not supplied")}</dd>
            <dt>{t("Publisher")}</dt><dd>{record.publisher}</dd>
            <dt>ISSN</dt><dd>{record.ISSN.join(', ') || (bn?"তথ্য নেই":"Not supplied")}</dd>
            <dt>DOI</dt><dd>{record.DOI}</dd>
          </dl>
          <External href={doiWebsiteUrl(record.DOI)}>{bn?"প্রকাশকের তথ্য":"Open publisher record"}</External>
          <h4>{bn?"নিজে যাচাই করুন":"Unknown / requires manual verification"}</h4>
          <p>{bn?"নীতি, ফি, সম্পাদক, সংরক্ষণ ও সূচি যাচাই করুন।":"Check the journal’s policies, fees, editorial board, archiving, and any indexing claim independently."}</p>
          {Boolean(record['update-to']?.length) && <p>{bn?"প্রকাশের পরে পরিবর্তন হয়েছে। মূল তথ্য দেখুন।":"Crossref includes post-publication update metadata. Inspect the source record before relying on this article."}</p>}
          <OpenAccessLookup key={record.DOI} doi={record.DOI} />
        </div>}
      </details>
    </div>
    <aside>
      <section className="panel warm">
        <h3>{bn?"যাচাই লিখে রাখুন":"Document your checks"}</h3>
        <p>{bn?"বর্তমান নীতি ও সূচি দেখুন। উৎস ও তারিখ লিখুন।":"Verify claims against the current publisher policies and relevant directories. Save the source and date for every claim you rely on."}</p>
        <External href="https://thinkchecksubmit.org/journals/">Think. Check. Submit.</External>
      </section>
      <details className="panel">
        <summary>{bn?"নিজে যাচাই":"Manual verification"}</summary>
        <div className="standard"><External href="https://doaj.org/search/journals">{bn?"DOAJ জার্নাল তালিকা":"DOAJ journal directory"}</External></div>
        <div className="standard"><External href="https://mjl.clarivate.com/">Web of Science Master Journal List</External></div>
        <div className="standard"><External href={sourceLinks.scopus}>{bn?"Scopus উৎস":"Scopus sources"}</External></div>
        <div className="standard"><External href="https://www.scimagojr.com/journalrank.php">{bn?"বিষয় ও বছর ধরে SCImago কোয়ার্টাইল":"SCImago quartiles by subject and year"}</External></div>
        <div className="standard"><External href="https://help.openalex.org/data/sources/attributes/#summary_stats">{bn?"OpenAlex সূচক":"OpenAlex journal metrics"}</External></div>
        <div className="standard"><External href="https://pubpeer.com/">{bn?"DOI দিয়ে PubPeer আলোচনা":"PubPeer discussion by DOI"}</External></div>
      </details>
    </aside>
  </div>;
}
