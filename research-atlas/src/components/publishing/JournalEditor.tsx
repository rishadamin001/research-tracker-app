import { useGuided } from '../guided/context';
import { External } from '@/components/shared/External';
import { safeUrl } from '@/lib/model';
import { metricNumber } from '@/lib/ranking';
import { JournalMetrics } from './JournalMetrics';
import type { Journal } from '@/components/workspace/execution-workspace-types';
import { VenueAssessment } from './VenueAssessment';
import { WorkspaceNotesField } from '@/components/planning/WorkspaceNotesField';
import { journalChecks } from './VenueAssessment';

export function JournalEditor({ journal, onChange, onRemove }: {
  journal: Journal;
  onChange: (patch: Partial<Journal>) => void;
  onRemove: () => void;
}) {
  const {bn} = useGuided();
  const website = safeUrl(journal.url);
  return <details className="panel matrix-paper">
    <summary style={{ overflowWrap: 'anywhere' }}>
      <span><strong>{journal.title || (bn?"নাম নেই":"Untitled candidate")}</strong>
        <small>{journal.metrics
          ? `${bn?"লেখাপ্রতি সাম্প্রতিক উদ্ধৃতি":"Recent citations per paper"} ${journal.metrics.citedness == null ? (bn?"নেই":"unavailable") : metricNumber(journal.metrics.citedness)} · h-index ${journal.metrics.hIndex == null ? (bn?"নেই":"unavailable") : metricNumber(journal.metrics.hIndex)} · OpenAlex`
          : (bn?"সূচক নেই":"Journal metrics unavailable")}</small>
        <small>{journal.metrics?.journalFee ? `${bn?"ফি":"Listed fee"} · ${journal.metrics.journalFee.currency} ${metricNumber(journal.metrics.journalFee.amount)}` : (bn?"ফি অজানা":"Listed fee unknown")} · {journal.checks.length}{bn?"টি যাচাই সম্পন্ন":" venue checks recorded"}</small>
      </span>
    </summary>
    <div className="lesson-body">
      <label className="field"><span>{bn?"জার্নালের নাম":"Journal title"}</span><input maxLength={200} value={journal.title} onChange={event => onChange({ title: event.target.value })} /></label>
      <label className="field"><span>{bn?"জার্নালের নিজস্ব সাইট":"Official journal website"}</span><input type="url" maxLength={2000} value={journal.url} onChange={event => onChange({ url: event.target.value })} /></label>
      {website && <External href={website}>{bn?"সাইট খুলুন":"Open journal website"}</External>}
      {journal.url && !website && <p className="muted">{bn?"https:// বা http:// দিয়ে পুরো ঠিকানা লিখুন।":"Enter a complete website address beginning with https:// or http://."}</p>}
      <JournalMetrics value={journal.metrics} onChange={metrics => onChange({ metrics })} />
      <VenueAssessment journal={journal} />
      {journal.matchEvidence && <details><summary>{bn?"কেন এই জার্নাল?":"Why this journal was suggested"}</summary><p>{bn?"OpenAlex অনুসন্ধান “":"OpenAlex query: “"}{journal.matchEvidence.query}” · {bn?"সংগ্রহ":"Retrieved"} {new Date(journal.matchEvidence.retrievedAt).toLocaleString()} · {bn?<>মিলের ভিত্তি {journal.matchEvidence.identityBasis==="ISSN"?"ISSN":"নাম ও প্রকাশক"}। বিষয়ের মিল গুণমান বা গ্রহণের নিশ্চয়তা দেয় না।</>:<>Identity grouping: {journal.matchEvidence.identityBasis}. This is a related-publication suggestion, not an independent quality or acceptance assessment.</>}</p><ol>{journal.matchEvidence.articles.map(article => <li key={article.id}><External href={article.url}>{article.title}</External> · {article.year ?? (bn?"বছর অজানা":"Year unknown")} · {bn?"ক্রম":"Search position"} {article.position}</li>)}</ol></details>}
      <WorkspaceNotesField label={bn?"বিষয়ের সঙ্গে মিল":"Scope and article fit"} value={journal.scope} onChange={scope => onChange({ scope })} rows={3} />
      <WorkspaceNotesField label={bn?"ফি ও ছাড়":"Fees and waivers"} value={journal.cost} onChange={cost => onChange({ cost })} placeholder={bn?"খরচ ও মুদ্রা লিখুন। জানা না থাকলে তা উল্লেখ করুন।":"Record the official cost, currency, or whether the fees are still unknown."} rows={3} />
      <fieldset>
        <legend>{bn?"যাচাইয়ের তালিকা":"My verification checklist"}</legend>
        {journalChecks.map(check => <div key={check.id}>
          <label className="checkbox">
            <input type="checkbox" checked={journal.checks.includes(check.id)} onChange={event => onChange({
              checks: event.target.checked ? [...journal.checks, check.id] : journal.checks.filter(id => id !== check.id),
            })} />{' '}{bn?check.note:check.label}
          </label>
        </div>)}
      </fieldset>
      <WorkspaceNotesField label={bn?"যাচাইয়ের উৎস ও নোট":"Verification sources and notes"} value={journal.verification} onChange={verification => onChange({ verification })} placeholder={bn?"উৎস, তারিখ ও অনিশ্চয়তা লিখুন।":"Record which official sources you checked, the dates, and what remains uncertain."} rows={4} />
      <button className="text-button danger" onClick={onRemove}>{bn?"তালিকা থেকে সরান":"Remove journal from shortlist"}</button>
    </div>
  </details>;
}
